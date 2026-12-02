import { expect, type Page, test } from "@playwright/test";
import { READ_AHEAD_LIMIT } from "#/lib/review/readWindow.ts";

const RUSTIX = "/crates/rustix/1.1.5/1.1.6";
const RUSTIX_CHANGED_FILES = 30;
const RAMDA = "/npm/ramda/0.27.0/0.28.0";
const RAMDA_CHANGED_FILES = 438;

const READ_DELAY_MS = 300;
const WHEEL_STEP_PX = 800;
const TALL_WINDOW = { width: 1280, height: 1600 };
const ROW_TOLERANCE_PX = 2;
const CODE_LINE_PX = 23;
const NARROW_COLUMNS = 16;
const NARROW_WIDTHS = { unified: [620, 560], split: [800, 700] };

const ENGINE = { timeout: 90_000 };

interface StartedRead {
	path: string;
	ignoreWhitespace: boolean;
}

interface ReadBehaviour {
	held?: boolean;
	delayMs?: number;
	failsFirst?: boolean;
	wideLines?: boolean;
}

interface ReadControl {
	started: StartedRead[];
	releaseOne: () => void;
	releaseAll: () => void;
}

declare global {
	interface Window {
		streamReads: ReadControl;
	}
}

const stream = (page: Page) => page.getByTestId("file-stream");
const cards = (page: Page) => page.getByTestId("stream-file");
const card = (page: Page, path: string) =>
	cards(page).and(page.locator(`[data-path="${path}"]`));
const loadingCards = (page: Page) =>
	stream(page).locator("[data-state='loading']");
const spinners = (page: Page) => stream(page).getByRole("status");

async function interceptReads(page: Page, behaviour: ReadBehaviour) {
	await page.addInitScript((asked) => {
		type WorkerReply = { id: number; ok: boolean; data: { data: string } };
		type Listener = (this: Worker, event: MessageEvent<unknown>) => void;

		const readIds = new Set<number>();
		const waiting: (() => void)[] = [];
		let held = asked.held ?? false;
		let failsNext = asked.failsFirst ?? false;

		window.streamReads = {
			started: [],
			releaseOne: () => waiting.shift()?.(),
			releaseAll: () => {
				held = false;
				for (const send of waiting.splice(0)) send();
			},
		};

		// fallow-ignore-next-line added-suppression -- type-aware linting flags the prototype method this patch re-applies
		// oxlint-disable-next-line typescript/unbound-method -- applied below with the patched worker as `this`
		const post = Worker.prototype.postMessage;
		Worker.prototype.postMessage = function patched(
			this: Worker,
			...args: [message: unknown, ...rest: unknown[]]
		) {
			const send = () =>
				(post as (...args: unknown[]) => void).apply(this, args);
			const request = args[0] as StartedRead & { id: number; type: string };
			if (request.type !== "get-file") return send();

			const { path, ignoreWhitespace } = request;
			readIds.add(request.id);
			window.streamReads.started.push({ path, ignoreWhitespace });
			if (held) waiting.push(send);
			else if (asked.delayMs) setTimeout(send, asked.delayMs);
			else send();
		};

		const onmessage = Object.getOwnPropertyDescriptor(
			Worker.prototype,
			"onmessage",
		);
		Object.defineProperty(Worker.prototype, "onmessage", {
			...onmessage,
			set(this: Worker, listener: Listener) {
				onmessage?.set?.call(this, (event: MessageEvent<WorkerReply>) =>
					listener.call(
						this,
						new MessageEvent("message", { data: altered(event.data) }),
					),
				);
			},
		});

		function altered(reply: WorkerReply): unknown {
			if (!readIds.has(reply.id) || !reply.ok) return reply;
			if (failsNext) {
				failsNext = false;
				return { id: reply.id, ok: false, error: "the read failed" };
			}
			if (!asked.wideLines) return reply;

			return {
				...reply,
				data: { ...reply.data, data: withWideLines(reply.data.data) },
			};
		}

		function withWideLines(text: string): string {
			const wide = "漢字".repeat(60);

			return text
				.split("\n")
				.map((line, at) => (at % 5 === 0 && line ? line + wide : line))
				.join("\n");
		}
	}, behaviour);
}

async function openStream(page: Page, url: string, fileCount: number) {
	await page.goto(url);
	await expect(page.getByTestId("workspace")).toHaveAttribute(
		"data-state",
		"ready",
		ENGINE,
	);
	await page.getByTestId("layout-all").click();
	await expect(cards(page)).toHaveCount(fileCount);
}

async function pathsOf(page: Page): Promise<string[]> {
	return cards(page).evaluateAll((nodes) =>
		nodes.map((node) => node.getAttribute("data-path") ?? ""),
	);
}

async function readPaths(page: Page): Promise<string[]> {
	return page.evaluate(() => window.streamReads.started.map((it) => it.path));
}

async function releaseRead(page: Page): Promise<string> {
	const read = await readPaths(page);
	await page.evaluate(() => window.streamReads.releaseOne());
	await expect
		.poll(async () => (await readPaths(page)).length)
		.toBe(read.length + 1);
	await expect(card(page, read.at(-1) ?? "")).not.toHaveAttribute(
		"data-state",
		"loading",
	);

	return (await readPaths(page)).at(-1) ?? "";
}

async function releaseEveryRead(page: Page) {
	await page.evaluate(() => window.streamReads.releaseAll());
	await expect(loadingCards(page)).toHaveCount(0, ENGINE);
}

async function spinningPaths(page: Page): Promise<string[]> {
	return cards(page)
		.filter({ has: page.getByRole("status") })
		.evaluateAll((nodes) =>
			nodes.map((node) => node.getAttribute("data-path") ?? ""),
		);
}

async function jumpTo(page: Page, path: string) {
	await card(page, path).evaluate((element) =>
		element.scrollIntoView({ behavior: "instant" }),
	);
	await expect(stream(page)).toHaveAttribute("data-current", path);
}

async function heldRustixStream(page: Page, behaviour: ReadBehaviour = {}) {
	await interceptReads(page, { held: true, ...behaviour });
	await openStream(page, RUSTIX, RUSTIX_CHANGED_FILES);
	await expect(spinners(page).first()).toBeVisible();

	return pathsOf(page);
}

async function readEverythingNear(page: Page) {
	while ((await loadingNearTheScreen(page)).length > 0) {
		await releaseRead(page);
	}
	expect(await loadingCards(page).count()).toBeGreaterThan(0);
}

test("scrolling works at once, and loads every file the reader reaches, while the reads are slow", async ({
	page,
}) => {
	await interceptReads(page, { delayMs: READ_DELAY_MS });
	await openStream(page, RUSTIX, RUSTIX_CHANGED_FILES);
	const paths = await pathsOf(page);

	await wheelTo(page, paths.at(-1) ?? "");

	await expect(card(page, paths.at(-1) ?? "")).toHaveAttribute(
		"data-state",
		"ready",
		ENGINE,
	);
	await expect(loadingCards(page)).toHaveCount(0, ENGINE);
	expect(sorted(await readPaths(page))).toEqual(sorted(paths));
});

test("the files the reader jumps to are read before the ones jumped over", async ({
	page,
}) => {
	const paths = await heldRustixStream(page);
	const [inFlight = ""] = await readPaths(page);

	await stream(page).evaluate((element) =>
		element.scrollTo(0, element.scrollHeight),
	);
	await expect(
		card(page, paths.at(-1) ?? "").getByRole("status"),
	).toBeVisible();
	const nearTheEnd = await loadingNearTheScreen(page);
	await releaseEveryRead(page);

	const read = await readPaths(page);
	const jumpedOver = paths.filter(
		(path) => path !== inFlight && !nearTheEnd.includes(path),
	);
	const firstJumpedOver = read.findIndex((path) => jumpedOver.includes(path));
	expect(read.indexOf(paths.at(-1) ?? "")).toBeLessThan(firstJumpedOver);
});

test("after a jump the files near the screen are read from the top down", async ({
	page,
}) => {
	await page.setViewportSize(TALL_WINDOW);
	const paths = await heldRustixStream(page);

	await jumpTo(page, paths[8] ?? "");
	await expect(card(page, paths[8] ?? "").getByRole("status")).toBeVisible();
	await expect(spinners(page).nth(3)).toBeAttached();
	const expected = (await spinningPaths(page)).slice(0, 4);

	const read: string[] = [];
	while (read.length < expected.length) read.push(await releaseRead(page));
	expect(read).toEqual(expected);
});

test("a viewed file opened again while others are read is read next", async ({
	page,
}) => {
	const [, second = ""] = await heldRustixStream(page);
	const viewed = card(page, second).getByTestId("viewed-toggle");
	await viewed.check();
	await readEverythingNear(page);
	expect(await readPaths(page)).not.toContain(second);

	await viewed.uncheck();
	await expect(card(page, second).getByRole("status")).toBeVisible();

	expect(await releaseRead(page)).toBe(second);
});

test("a failed file asked for again while others are read is read next", async ({
	page,
}) => {
	const [first = ""] = await heldRustixStream(page, { failsFirst: true });
	await readEverythingNear(page);

	await card(page, first).getByRole("button", { name: "Retry" }).click();
	await expect(card(page, first).getByRole("status")).toBeVisible();

	expect(await releaseRead(page)).toBe(first);
	await releaseEveryRead(page);
	await expect(card(page, first)).toHaveAttribute("data-state", "ready");
});

test("a file folded and opened again while it is read is read once", async ({
	page,
}) => {
	const [first = ""] = await heldRustixStream(page);
	expect(await readPaths(page)).toEqual([first]);
	const fold = card(page, first).getByTestId("collapse-file");

	await fold.click();
	await expect(card(page, first)).toHaveAttribute("data-collapsed");
	await fold.click();
	await expect(card(page, first)).not.toHaveAttribute("data-collapsed");
	await releaseEveryRead(page);

	await expect(card(page, first)).toHaveAttribute("data-state", "ready");
	const read = await readPaths(page);
	expect(read.filter((path) => path === first)).toEqual([first]);
});

test("a file folded before its turn is not read", async ({ page }) => {
	const [, second = ""] = await heldRustixStream(page);

	await card(page, second).getByTestId("collapse-file").click();
	await releaseEveryRead(page);

	const read = await readPaths(page);
	expect(read).not.toContain(second);
	expect(read).toHaveLength(RUSTIX_CHANGED_FILES - 1);
});

test("only the files near the screen show that they are loading", async ({
	page,
}) => {
	const paths = await heldRustixStream(page);

	for (const at of [0, 12, 24]) {
		await jumpTo(page, paths[at] ?? "");
		await expect
			.poll(async () => (await spinningPaths(page)).join("\n"))
			.toBe((await loadingNearTheScreen(page)).join("\n"));
		expect(await spinningPaths(page)).toContain(paths[at]);
		expect(await loadingCards(page).count()).toBe(RUSTIX_CHANGED_FILES);
	}
});

for (const layout of ["unified", "split"] as const) {
	test(`rows of wide characters touch without overlapping (${layout})`, async ({
		page,
	}) => {
		const other = layout === "split" ? "unified" : "split";
		const paths = await wideRustixStream(page, layout);
		const target = card(page, paths[10] ?? "");
		await jumpTo(page, paths[10] ?? "");
		await expectTouchingRows(page);

		await page.setViewportSize({ width: 1270, height: 720 });
		await expectTouchingRows(page);

		await page.setViewportSize({ width: 1440, height: 720 });
		await expectTouchingRows(page);

		await target.getByTestId("fold").getByRole("button").first().click();
		await expectTouchingRows(page);

		await target
			.getByRole("button", { name: "Expand all lines" })
			.last()
			.click();
		await expectTouchingRows(page);

		await switchTo(page, other);
		await expectTouchingRows(page);

		await switchTo(page, layout);
		await expectTouchingRows(page);
	});
}

for (const layout of ["unified", "split"] as const) {
	test(`rows of a code column under ${NARROW_COLUMNS} characters touch and stay within the window (${layout})`, async ({
		page,
	}) => {
		const paths = await wideRustixStream(page, layout);
		await jumpTo(page, paths[10] ?? "");

		for (const width of NARROW_WIDTHS[layout]) {
			await page.setViewportSize({ width, height: 720 });
			await expectTouchingRows(page);
			await expect.poll(() => codeColumns(page)).toBeLessThan(NARROW_COLUMNS);
			expect(await sidewaysOverflow(page)).toBe(0);
		}
	});
}

test("the row at the top keeps its place while the window is resized (unified)", async ({
	page,
}) => {
	await expectTopRowToKeepItsPlace(page, "unified");
});

test("the row at the top keeps its place while the window is resized (split)", async ({
	page,
}) => {
	test.fail(
		true,
		"the rows drawn in the cards above wrap anew and push the top row away",
	);

	await expectTopRowToKeepItsPlace(page, "split");
});

test("a large comparison reads a bounded number of files around the reader", async ({
	page,
}) => {
	await interceptReads(page, { held: true });
	await openStream(page, RAMDA, RAMDA_CHANGED_FILES);
	const paths = await pathsOf(page);
	await expect(loadingCards(page)).toHaveCount(READ_AHEAD_LIMIT);

	await jumpTo(page, paths[300] ?? "");
	await expect(card(page, paths[340] ?? "")).toHaveAttribute(
		"data-state",
		"loading",
	);
	await expect(card(page, paths[90] ?? "")).toHaveAttribute(
		"data-state",
		"idle",
	);
	await releaseEveryRead(page);

	const [inFlight, ...read] = await readPaths(page);
	expect(inFlight).toBe(paths[0]);
	expect(read).toEqual(expect.arrayContaining(paths.slice(300, 341)));
	expect(read.length).toBeLessThanOrEqual(READ_AHEAD_LIMIT);
	const leftBehind = paths.slice(0, READ_AHEAD_LIMIT);
	expect(read.filter((path) => leftBehind.includes(path))).toEqual([]);
});

test("ignoring whitespace while files are read reads every file again", async ({
	page,
}) => {
	await heldRustixStream(page);
	await readEverythingNear(page);

	await page.getByRole("button", { name: "Settings" }).click();
	await page.getByRole("button", { name: "Ignore whitespaces" }).click();
	await page.evaluate(() => window.streamReads.releaseAll());

	await expect
		.poll(() => pathsReadIgnoringWhitespace(page), ENGINE)
		.toHaveLength(RUSTIX_CHANGED_FILES);
	await expect(
		stream(page).locator("[data-testid='stream-file'][data-state='ready']"),
	).toHaveCount(RUSTIX_CHANGED_FILES, ENGINE);
	expect(sorted(await pathsReadIgnoringWhitespace(page))).toEqual(
		sorted(await pathsOf(page)),
	);
});

async function pathsReadIgnoringWhitespace(page: Page): Promise<string[]> {
	return page.evaluate(() =>
		window.streamReads.started
			.filter((it) => it.ignoreWhitespace)
			.map((it) => it.path),
	);
}

async function expectTopRowToKeepItsPlace(
	page: Page,
	layout: "unified" | "split",
) {
	await openStream(page, RUSTIX, RUSTIX_CHANGED_FILES);
	await switchTo(page, layout);
	await expect(loadingCards(page)).toHaveCount(0, ENGINE);
	await jumpTo(page, (await pathsOf(page))[10] ?? "");
	await stream(page).evaluate((element) => element.scrollBy(0, 300));
	await nextFrames(page);
	const held = await rowAtTop(page);
	const moved = async () =>
		Math.abs(((await topOf(page, held)) ?? Number.NaN) - held.top);

	for (const width of [1180, 1280]) {
		const before = await codeColumns(page);
		await page.setViewportSize({ width, height: 720 });
		await expect.poll(() => codeColumns(page)).not.toBe(before);
		await nextFrames(page);
		await expect.poll(moved).toBeLessThanOrEqual(CODE_LINE_PX);
	}
}

interface PlacedRow {
	path: string;
	index: string;
	top: number;
}

async function rowAtTop(page: Page): Promise<PlacedRow> {
	return stream(page).evaluate((element) => {
		const { top } = element.getBoundingClientRect();
		const row = Array.from(element.querySelectorAll("tr")).find((it) => {
			const box = it.getBoundingClientRect();
			return box.top <= top && box.bottom > top;
		});

		return {
			path: row?.closest("article")?.dataset.path ?? "",
			index: row?.dataset.index ?? "",
			top: row?.getBoundingClientRect().top ?? Number.NaN,
		};
	});
}

async function topOf(page: Page, { path, index }: PlacedRow) {
	return card(page, path)
		.locator(`tr[data-index="${index}"]`)
		.evaluateAll(([row]) => row?.getBoundingClientRect().top);
}

async function codeColumns(page: Page): Promise<number> {
	return stream(page).evaluate((element) => {
		const content = element.querySelector<HTMLElement>(
			"[data-testid='left-content'], td[data-change]",
		);
		if (!content) return Number.NaN;

		const { font, paddingLeft, paddingRight } = getComputedStyle(content);
		const canvas = document.createElement("canvas").getContext("2d");
		if (!canvas) return Number.NaN;
		canvas.font = font;
		const padding =
			Number.parseFloat(paddingLeft) + Number.parseFloat(paddingRight);

		return (content.clientWidth - padding) / canvas.measureText("0").width;
	});
}

async function sidewaysOverflow(page: Page): Promise<number> {
	return stream(page).evaluate((element) => {
		const bodies = element.querySelectorAll("[data-layout]");

		return Math.max(
			...[element, ...bodies].map((it) => it.scrollWidth - it.clientWidth),
		);
	});
}

function sorted(paths: readonly string[]): string[] {
	return [...paths].sort();
}

async function wheelTo(page: Page, path: string) {
	await stream(page).hover();
	await expect(async () => {
		await page.mouse.wheel(0, WHEEL_STEP_PX);
		await expect(card(page, path)).toBeInViewport({ timeout: 100 });
	}).toPass({ ...ENGINE, intervals: [0] });
}

async function loadingNearTheScreen(page: Page): Promise<string[]> {
	return stream(page).evaluate((element) => {
		const screen = element.getBoundingClientRect();
		const reach = element.clientHeight;

		return Array.from(element.querySelectorAll("[data-state='loading']"))
			.filter((it) => {
				const { top, bottom } = it.getBoundingClientRect();
				return bottom >= screen.top - reach && top <= screen.bottom + reach;
			})
			.map((it) => it.getAttribute("data-path") ?? "");
	});
}

async function wideRustixStream(page: Page, layout: "unified" | "split") {
	await interceptReads(page, { wideLines: true });
	await openStream(page, RUSTIX, RUSTIX_CHANGED_FILES);
	await switchTo(page, layout);
	await expect(loadingCards(page)).toHaveCount(0, ENGINE);

	return pathsOf(page);
}

async function switchTo(page: Page, layout: "unified" | "split") {
	await page.getByRole("button", { name: `Switch to ${layout} view` }).click();
	await expect(
		stream(page).locator(`[data-layout="${layout}"]`).first(),
	).toBeAttached();
}

async function expectTouchingRows(page: Page) {
	await expect
		.poll(() => stream(page).locator("tr").count())
		.toBeGreaterThan(8);
	await nextFrames(page);
	await expect.poll(() => rowFaults(page)).toEqual([]);
}

async function nextFrames(page: Page) {
	await page.evaluate(
		() =>
			new Promise<void>((resolve) => {
				requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
			}),
	);
}

async function rowFaults(page: Page): Promise<string[]> {
	return stream(page).evaluate((element, tolerance) => {
		const tables = element.querySelectorAll("[data-testid='stream-rows']");

		return Array.from(tables).flatMap((table) => {
			const rows = Array.from(table.querySelectorAll("tr"), (row) => ({
				index: Number(row.dataset.index),
				box: row.getBoundingClientRect(),
			}));
			rows.sort((one, other) => one.index - other.index);

			return rows.flatMap((row, at) => {
				const below = rows[at + 1];
				const touched = below?.box.top ?? table.getBoundingClientRect().bottom;
				const gap = touched - row.box.bottom;
				const faulty = below
					? below.index === row.index + 1 && Math.abs(gap) > tolerance
					: gap < -tolerance;

				return faulty
					? [`${table.ariaLabel} row ${row.index}: ${gap} px to the next`]
					: [];
			});
		});
	}, ROW_TOLERANCE_PX);
}
