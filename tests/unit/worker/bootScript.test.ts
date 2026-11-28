import { describe, expect, test } from "vite-plus/test";
import { composerAdapter } from "#/lib/registries/composer.ts";
import { parseSlug } from "#/lib/url/slug.ts";
import { buildDiffBootScript, type DiffBoot } from "#/lib/worker/bootScript.ts";
import { createDiffClient } from "#/lib/worker/diffWorkerClient.ts";

const WORKER_URL = "/assets/diff.worker-test.js";

interface BootOptions {
	stored?: Record<string, string>;
	store?: unknown;
}

function boot(
	pathname: string,
	{
		stored = {},
		store = { getItem: (key: string) => stored[key] ?? null },
	}: BootOptions = {},
) {
	const posted: unknown[] = [];
	const spawned: Array<{ url: string; options: unknown }> = [];

	class FakeWorker {
		onmessage: ((event: { data: unknown }) => void) | null = null;

		constructor(url: string, options: unknown) {
			spawned.push({ url, options });
		}

		postMessage(request: unknown) {
			posted.push(request);
		}
	}

	const window: Record<string, unknown> = {};

	// fallow-ignore-next-line added-suppression -- evaluating the generated script source is what this test checks
	// oxlint-disable-next-line typescript/no-implied-eval -- runs the generated boot script, as the browser does
	new Function(
		"window",
		"location",
		"localStorage",
		"Worker",
		buildDiffBootScript(WORKER_URL),
	)(window, { pathname }, store, FakeWorker);

	return { posted, spawned, window };
}

interface NamedArchives {
	registry: string;
	pkg: string;
	from: string;
	to: string;
}

function expectBuildTreeFor(pathname: string, comparison: NamedArchives): void {
	const { posted } = boot(pathname);

	expect(posted).toEqual([
		{ id: 0, type: "build-tree", ...comparison, ignoreWhitespace: false },
	]);
}

describe("the diff boot script, reading the URL", () => {
	test("posts the build-tree request a crates deep link names", () =>
		expectBuildTreeFor("/crates/linux-raw-sys/0.6.5/0.12.1/Cargo.toml", {
			registry: "crates",
			pkg: "linux-raw-sys",
			from: "0.6.5",
			to: "0.12.1",
		}));

	test("reads a scoped npm name as the two segments it spans", () =>
		expectBuildTreeFor("/npm/@types/node/26.0.0/26.7.0/index.d.ts", {
			registry: "npm",
			pkg: "@types/node",
			from: "26.0.0",
			to: "26.7.0",
		}));

	test("reads a go module name as everything up to the first version", () =>
		expectBuildTreeFor("/go/github.com/go-chi/chi/v5/v5.0.0/v5.3.1", {
			registry: "go",
			pkg: "github.com/go-chi/chi/v5",
			from: "v5.0.0",
			to: "v5.3.1",
		}));

	test("reads a composer name as its vendor and package, lowercased", () =>
		expectBuildTreeFor(
			"/composer/Monolog/Monolog/3.12.0/3.12.1/src/Monolog/Logger.php",
			{
				registry: "composer",
				pkg: "monolog/monolog",
				from: "3.12.0",
				to: "3.12.1",
			},
		));

	test("agrees with parseSlug on every composer URL", () => {
		for (const pathname of [
			"/composer/monolog/monolog/3.12.0/3.12.1/src/Monolog/Logger.php",
			"/composer/symfony/console/v7.3.0/v7.3.1",
			"/composer/Symfony/Console/v7.3.0/v7.3.1/Application.php",
			"/composer/doctrine/dbal/4.0.0-RC1/4.0.0",
		]) {
			const slug = parseSlug(
				composerAdapter,
				pathname.replace("/composer/", ""),
			);
			const { posted } = boot(pathname);

			expect(posted).toMatchObject([
				{ pkg: slug.package, from: slug.from, to: slug.to },
			]);
		}
	});
});

describe("the diff boot script, where the URL names no comparison", () => {
	test("starts nothing where the URL names no comparison", () => {
		for (const pathname of [
			"/",
			"/crates",
			"/crates/linux-raw-sys",
			"/crates/linux-raw-sys/0.6.5",
		]) {
			const { spawned, posted, window } = boot(pathname);

			expect(spawned).toEqual([]);
			expect(posted).toEqual([]);
			expect(window).toEqual({});
		}
	});

	test("starts nothing where the first segment names no registry", () => {
		const { spawned, window } = boot("/about/express/4.18.2/5.1.0");

		expect(spawned).toEqual([]);
		expect(window).toEqual({});
	});
});

describe("the diff boot script, handing over to the client", () => {
	test("leaves behind a request the client adopts as the same comparison", () => {
		const { posted, window } = boot("/npm/@types/node/26.0.0/26.7.0");
		const booted = window.__diffpackDiffBoot as DiffBoot;
		const client = createDiffClient(
			() => {
				throw new Error("spawned a second worker");
			},
			() => booted,
		);

		void client.buildTree({
			registry: "npm",
			pkg: "@types/node",
			from: "26.0.0",
			to: "26.7.0",
			ignoreWhitespace: false,
		});

		expect(posted).toEqual([
			{ id: booted.id, type: "build-tree", ...booted.comparison },
		]);
	});
});

describe("the diff boot script, and the stored whitespace answer", () => {
	test("builds the tree with the stored whitespace answer", () => {
		const { posted } = boot("/crates/serde/1.0.0/1.0.1", {
			stored: { "ignore-whitespace-preference": "true" },
		});

		expect(posted).toMatchObject([{ ignoreWhitespace: true }]);
	});

	test("is whitespace-exact unless the stored answer says otherwise", () => {
		const stores: Record<string, string>[] = [
			{},
			{ "ignore-whitespace-preference": "false" },
		];

		for (const stored of stores) {
			const { posted } = boot("/crates/serde/1.0.0/1.0.1", { stored });

			expect(posted).toMatchObject([{ ignoreWhitespace: false }]);
		}
	});

	test("still boots, whitespace-exact, when the store refuses to be read", () => {
		// A private-mode store can throw on read.
		const refusing = {
			getItem() {
				throw new Error("SecurityError");
			},
		};

		const { posted } = boot("/crates/serde/1.0.0/1.0.1", {
			store: refusing,
		});

		expect(posted).toMatchObject([{ ignoreWhitespace: false }]);
	});
});
