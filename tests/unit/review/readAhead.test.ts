import { describe, expect, test } from "vite-plus/test";
import { createReadAhead } from "#/lib/review/readAhead.ts";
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

const A = file("a.rs");
const B = file("b.rs");
const C = file("c.rs");

describe("createReadAhead", () => {
	test("reads every requested file, one at a time, in the order asked", async () => {
		const reader = stubReader();
		const readAhead = createReadAhead(reader.readFile);

		const reads = [A, B, C].map((entry) => readAhead.read(entry));
		expect(reader.started).toEqual(["a.rs"]);

		await reader.finish("a.rs");
		expect(reader.started).toEqual(["a.rs", "b.rs"]);
		await reader.finish("b.rs");
		await reader.finish("c.rs");

		expect(await Promise.all(reads)).toEqual([
			diffOf("a.rs"),
			diffOf("b.rs"),
			diffOf("c.rs"),
		]);
	});

	test("reads a hurried file next, ahead of the ones asked for before it", async () => {
		const reader = stubReader();
		const readAhead = createReadAhead(reader.readFile);
		for (const entry of [A, B, C]) void readAhead.read(entry);

		readAhead.hurry(C);
		await reader.finish("a.rs");

		expect(reader.started).toEqual(["a.rs", "c.rs"]);
	});

	test("reads a file asked for twice only once", async () => {
		const reader = stubReader();
		const readAhead = createReadAhead(reader.readFile);

		const first = readAhead.read(A);
		const second = readAhead.read(A);
		await reader.finish("a.rs");

		expect(reader.started).toEqual(["a.rs"]);
		expect(await second).toEqual(await first);
	});

	test("passes a failed read on, and reads the file again when asked again", async () => {
		const reader = stubReader();
		const readAhead = createReadAhead(reader.readFile);

		const failure = expect(readAhead.read(A)).rejects.toThrow("worker gone");
		await reader.finish("a.rs", new Error("worker gone"));
		await failure;

		const retried = readAhead.read(A);
		await reader.finish("a.rs");

		expect(await retried).toEqual(diffOf("a.rs"));
		expect(reader.started).toEqual(["a.rs", "a.rs"]);
	});

	test("drops the files still waiting when cleared, and keeps reading new requests", async () => {
		const reader = stubReader();
		const readAhead = createReadAhead(reader.readFile);
		for (const entry of [A, B]) void readAhead.read(entry);

		readAhead.clear();
		void readAhead.read(C);
		await reader.finish("a.rs");

		expect(reader.started).toEqual(["a.rs", "c.rs"]);
	});
});
