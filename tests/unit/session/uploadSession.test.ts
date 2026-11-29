import { describe, expect, test } from "vite-plus/test";
import { CodedError } from "#/lib/failure/failure.ts";
import {
	createUploadSession,
	uploadSession,
} from "#/lib/session/uploadSession.ts";
import type {
	AnyComparison,
	ArchivePair,
	DiffFileEntry,
	FileDiff,
	UploadComparison,
} from "#/lib/worker/protocol.ts";

const ARCHIVES: ArchivePair<File> = {
	from: new File(["from"], "app-1.0.0.tgz"),
	to: new File(["to"], "app-1.1.0.tgz"),
};

const TREE: DiffFileEntry = {
	path: "",
	type: "directory",
	status: "modified",
	children: [{ path: "index.js", type: "file", status: "modified" }],
};

const DIFF: FileDiff = { data: "+added", isDiff: true };

function deferred<T>() {
	let resolve!: (value: T) => void;
	let reject!: (reason: Error) => void;
	const promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});

	return { promise, resolve, reject };
}

function stubClient() {
	const built: UploadComparison[] = [];
	const trees: Array<ReturnType<typeof deferred<DiffFileEntry>>> = [];
	const filesAsked: Array<[AnyComparison, string]> = [];

	return {
		built,
		trees,
		filesAsked,
		client: {
			buildTreeFromArchives(comparison: UploadComparison) {
				built.push(comparison);
				const next = deferred<DiffFileEntry>();
				trees.push(next);
				return next.promise;
			},
			holds: () => true,
			getFile(comparison: AnyComparison, path: string) {
				filesAsked.push([comparison, path]);
				return Promise.resolve(DIFF);
			},
		},
	};
}

function take<T>(list: T[], index: number): T {
	const pending = list[index];
	if (!pending) throw new Error(`no request in flight at ${index}`);

	return pending;
}

const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

function comparing(ignoreWhitespace = false) {
	const stub = stubClient();
	const session = createUploadSession(stub.client);
	session.answerWhitespace(ignoreWhitespace);
	session.compare(ARCHIVES);

	return { stub, session };
}

async function readySession() {
	const told = comparing();
	take(told.stub.trees, 0).resolve(TREE);
	await settled();

	return told;
}

describe("an upload comparison", () => {
	test("builds nothing until the whitespace answer is known", () => {
		const stub = stubClient();
		const session = createUploadSession(stub.client);

		session.compare(ARCHIVES);
		expect(stub.built).toEqual([]);

		session.answerWhitespace(false);
		expect(stub.built).toEqual([
			{ upload: 1, ...ARCHIVES, ignoreWhitespace: false },
		]);
	});

	test("goes loading, then ready with the tree", async () => {
		const { stub, session } = comparing();
		expect(session.store.state.status).toBe("loading");

		take(stub.trees, 0).resolve(TREE);
		await settled();

		expect(session.store.state.status).toBe("ready");
		expect(session.store.state.tree).toBe(TREE);
		expect(session.store.state.file).toBeNull();
	});

	test("that the engine cannot read fails with its message and code", async () => {
		const { stub, session } = comparing();
		const message = `Couldn't read the "to" archive: not an archive`;

		take(stub.trees, 0).reject(
			new CodedError({ message, code: "unreadable_archive" }),
		);
		await settled();

		expect(session.store.state).toMatchObject({
			status: "error",
			error: message,
			errorCode: "unreadable_archive",
			progress: null,
		});
	});

	test("is rebuilt from the same files when the whitespace answer changes", async () => {
		const { stub, session } = await readySession();

		session.answerWhitespace(true);

		expect(stub.built).toEqual([
			{ upload: 1, ...ARCHIVES, ignoreWhitespace: false },
			{ upload: 1, ...ARCHIVES, ignoreWhitespace: true },
		]);
		expect(session.store.state.status).toBe("loading");
	});

	test("asked again counts as a new upload, and the first one's late tree is dropped", async () => {
		const { stub, session } = comparing();

		session.compare(ARCHIVES);
		take(stub.trees, 0).resolve({ ...TREE, path: "stale" });
		await settled();

		expect(take(stub.built, 1).upload).toBe(2);
		expect(session.store.state.status).toBe("loading");

		take(stub.trees, 1).resolve(TREE);
		await settled();
		expect(session.store.state.tree).toBe(TREE);
	});

	test("cleared goes back to idle", async () => {
		const { session } = await readySession();

		session.clear();

		expect(session.store.state).toMatchObject({
			key: null,
			status: "idle",
			tree: null,
		});
	});
});

describe("a file in an upload comparison", () => {
	test("opens from the upload's active diff, and closes again", async () => {
		const { stub, session } = await readySession();

		session.openFile("index.js");
		await settled();

		expect(stub.filesAsked).toEqual([[take(stub.built, 0), "index.js"]]);
		expect(session.store.state.file).toMatchObject({
			path: "index.js",
			status: "ready",
			diff: DIFF,
		});

		session.closeFile();
		expect(session.store.state.file).toBeNull();
	});

	test("is not carried over to the next upload", async () => {
		const { stub, session } = await readySession();
		session.openFile("index.js");
		await settled();

		session.compare(ARCHIVES);
		take(stub.trees, 1).resolve(TREE);
		await settled();

		expect(session.store.state.file).toBeNull();
		expect(stub.filesAsked).toHaveLength(1);
	});

	test("is refused for the stream until the tree is ready", async () => {
		const { session } = comparing();

		await expect(
			session.readFile({ path: "index.js", type: "file", status: "modified" }),
		).rejects.toThrow("not in this comparison");
	});

	test("is read for the stream once the tree is ready", async () => {
		const { session } = await readySession();

		expect(
			await session.readFile({
				path: "index.js",
				type: "file",
				status: "modified",
			}),
		).toBe(DIFF);
	});
});

describe("the app's upload session", () => {
	test("starts idle, holding no files until the page is given some", () => {
		expect(uploadSession.store.state).toMatchObject({
			key: null,
			status: "idle",
			tree: null,
			file: null,
		});
	});
});
