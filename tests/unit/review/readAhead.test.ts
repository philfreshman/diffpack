import { describe, expect, test } from "vite-plus/test";
import { createReadAhead, type FileRead } from "#/lib/review/readAhead.ts";
import type { DiffFileEntry, FileDiff } from "#/lib/worker/protocol.ts";

function file(path: string): DiffFileEntry {
	return { path, type: "file", status: "modified", added: 1, removed: 0 };
}

function diffOf(path: string): FileDiff {
	return { data: `+${path}`, isDiff: true };
}

function stubReader() {
	const started: string[] = [];
	const finishers = new Map<string, (outcome: FileDiff | Error) => void>();

	async function readFile(entry: DiffFileEntry): Promise<FileDiff> {
		started.push(entry.path);
		const outcome = await new Promise<FileDiff | Error>((settle) =>
			finishers.set(entry.path, settle),
		);
		if (outcome instanceof Error) throw outcome;
		return outcome;
	}

	async function finish(
		path: string,
		outcome: FileDiff | Error = diffOf(path),
	) {
		finishers.get(path)?.(outcome);
		await new Promise((settle) => setTimeout(settle));
	}

	return { started, readFile, finish };
}

function stubStream() {
	const reader = stubReader();
	const readAhead = createReadAhead(reader.readFile);
	const begun: string[] = [];
	const received: [label: string, read: FileRead][] = [];

	function ask(
		entry: DiffFileEntry,
		{ urgent = false, label = entry.path } = {},
	): () => void {
		return readAhead.request({
			entry,
			urgent,
			onStart: () => begun.push(label),
			onRead: (read) => received.push([label, read]),
		});
	}

	async function finishAll() {
		for (let index = 0; index < reader.started.length; index++) {
			await reader.finish(reader.started[index] ?? "");
		}
	}

	return { ...reader, begun, received, ask, finishAll };
}

const A = file("a.rs");
const B = file("b.rs");
const C = file("c.rs");
const D = file("d.rs");
const E = file("e.rs");

function success(path: string): FileRead {
	return { status: "fulfilled", value: diffOf(path) };
}

describe("createReadAhead", () => {
	test("reads every requested file, one at a time, in the order asked", async () => {
		const stream = stubStream();

		for (const entry of [A, B, C]) stream.ask(entry);
		expect(stream.started).toEqual(["a.rs"]);

		await stream.finish("a.rs");
		expect(stream.started).toEqual(["a.rs", "b.rs"]);
		await stream.finishAll();

		expect(stream.received).toEqual([
			["a.rs", success("a.rs")],
			["b.rs", success("b.rs")],
			["c.rs", success("c.rs")],
		]);
	});

	test("says when a file's read starts, not when it is asked for", async () => {
		const stream = stubStream();
		for (const entry of [A, B]) stream.ask(entry);

		expect(stream.begun).toEqual(["a.rs"]);
		await stream.finish("a.rs");

		expect(stream.begun).toEqual(["a.rs", "b.rs"]);
	});

	test("reads an urgent file before every file read ahead, though it was asked for last", async () => {
		const stream = stubStream();
		for (const entry of [A, B, C]) stream.ask(entry);

		stream.ask(D, { urgent: true });
		await stream.finishAll();

		expect(stream.started).toEqual(["a.rs", "d.rs", "b.rs", "c.rs"]);
	});

	test("reads urgent files in the order asked", async () => {
		const stream = stubStream();
		for (const entry of [A, B]) stream.ask(entry);

		for (const entry of [C, D, E]) stream.ask(entry, { urgent: true });
		await stream.finishAll();

		expect(stream.started).toEqual(["a.rs", "c.rs", "d.rs", "e.rs", "b.rs"]);
	});

	test("moves a file that becomes urgent ahead of the ones that are not", async () => {
		const stream = stubStream();
		for (const entry of [A, B, C]) stream.ask(entry);

		stream.ask(C, { urgent: true });
		await stream.finishAll();

		expect(stream.started).toEqual(["a.rs", "c.rs", "b.rs"]);
	});

	test("lets newer urgent files pass one that stopped being urgent", async () => {
		const stream = stubStream();
		stream.ask(A);
		stream.ask(B, { urgent: true });

		stream.ask(B, { urgent: false });
		stream.ask(C, { urgent: true });
		await stream.finishAll();

		expect(stream.started).toEqual(["a.rs", "c.rs", "b.rs"]);
	});

	test("never reads a waiting file that was withdrawn", async () => {
		const stream = stubStream();
		stream.ask(A);
		const withdraw = stream.ask(B);
		stream.ask(C);

		withdraw();
		await stream.finishAll();

		expect(stream.started).toEqual(["a.rs", "c.rs"]);
	});

	test("delivers a read already started, though it was withdrawn", async () => {
		const stream = stubStream();
		const withdraw = stream.ask(A);

		withdraw();
		await stream.finish("a.rs");

		expect(stream.received).toEqual([["a.rs", success("a.rs")]]);
	});

	test("reads a file once when it is asked for again during its read, for the last to ask", async () => {
		const stream = stubStream();
		const withdraw = stream.ask(A, { label: "first" });

		withdraw();
		stream.ask(A, { label: "second", urgent: true });
		await stream.finishAll();

		expect(stream.started).toEqual(["a.rs"]);
		expect(stream.received).toEqual([["second", success("a.rs")]]);
	});

	test("keeps a newer request when the one it replaced is withdrawn late", async () => {
		const stream = stubStream();
		stream.ask(A);
		const withdrawFirst = stream.ask(B, { label: "first" });

		stream.ask(B, { label: "second", urgent: true });
		withdrawFirst();
		await stream.finishAll();

		expect(stream.started).toEqual(["a.rs", "b.rs"]);
		expect(stream.received.at(-1)).toEqual(["second", success("b.rs")]);
	});

	test("passes a failed read on, reads the next file, and reads the failed one again when asked", async () => {
		const stream = stubStream();
		const gone = new Error("worker gone");
		for (const entry of [A, B]) stream.ask(entry);

		await stream.finish("a.rs", gone);
		expect(stream.received).toEqual([
			["a.rs", { status: "rejected", reason: gone }],
		]);

		stream.ask(A);
		await stream.finish("b.rs");
		await stream.finish("a.rs");

		expect(stream.started).toEqual(["a.rs", "b.rs", "a.rs"]);
		expect(stream.received.at(-1)).toEqual(["a.rs", success("a.rs")]);
	});
});
