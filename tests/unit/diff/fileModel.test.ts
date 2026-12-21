import { describe, expect, test } from "vite-plus/test";
import { rowChange } from "#/lib/diff/changes.ts";
import { type FileModel, fileModel, parseFile } from "#/lib/diff/fileModel.ts";
import type { RowSpan } from "#/lib/diff/scrollbar.ts";
import {
	emptyMemory,
	type FileView,
	fileView,
	withExpandAll,
	withRevealed,
} from "#/lib/diff/viewMemory.ts";

const PATH = "index.js";

function untouched(n: number, from: number): string[] {
	return Array.from({ length: n }, (_, i) => `  line ${from + i}`);
}

// Three differences with folds between them: a replacement (lines 10–13), an addition (34–35) and a removal (56).
const FILE = parseFile(
	{ path: PATH },
	{
		isDiff: true,
		data: [
			"--- from/index.js",
			"+++ to/index.js",
			...untouched(10, 1),
			"- one",
			"+ ONE",
			"- two",
			"+ TWO",
			...untouched(20, 11),
			"+ added",
			"+ added again",
			...untouched(20, 31),
			"- gone",
			...untouched(10, 51),
		].join("\n"),
	},
);

const DIFFERENCES = [10, 34, 56];
const [REPLACED = 0] = DIFFERENCES;

const FOLDED = fileView(emptyMemory(), PATH);
const EXPANDED = fileView(withExpandAll(emptyMemory(), PATH, true), PATH);

const UNIFIED = { split: false, hideTests: false };
const SPLIT = { split: true, hideTests: false };

const VIEWS: [string, FileView, boolean][] = [
	["folded", FOLDED, false],
	["folded and split", FOLDED, true],
	["expanded", EXPANDED, false],
	["expanded and split", EXPANDED, true],
];

function stops(model: FileModel): number[] {
	const visited: number[] = [];
	let at = model.nextDifference(-1, 1);
	while (at !== undefined) {
		visited.push(at);
		at = model.nextDifference(at, 1);
	}
	return visited;
}

function firstLine(model: FileModel, index: number): number {
	const row = model.rows[index];
	const shown = row?.kind === "pair" ? (row.left ?? row.right) : row;
	if (!shown || !("line" in shown)) throw new Error(`row ${index} is a fold`);

	return shown.index;
}

function evenSpans(model: FileModel): RowSpan[] {
	return model.rows.map((_, index) => ({ start: index, end: index + 1 }));
}

describe.each(VIEWS)("%s", (_, view, split) => {
	const model = fileModel(FILE, view, { split, hideTests: false });

	test("counts exactly the differences the arrows stop at", () => {
		expect(model.differences).toBe(stops(model).length);
		expect(model.differences).toBe(DIFFERENCES.length);
	});

	test("stops at the first line of each difference", () => {
		expect(stops(model).map((stop) => firstLine(model, stop))).toEqual(
			DIFFERENCES,
		);
	});

	test("the minimap has a band at every stop", () => {
		const starts = model.markers(evenSpans(model)).map((it) => it.start);

		for (const stop of stops(model)) {
			expect(starts).toContain(stop / model.rows.length);
		}
	});
});

describe("stepping through the differences", () => {
	const model = fileModel(FILE, FOLDED, UNIFIED);
	const [first = 0, second = 0, last = 0] = stops(model);

	test("goes to the next difference below the row the reader is on", () => {
		expect(model.nextDifference(0, 1)).toBe(first);
		expect(model.nextDifference(first, 1)).toBe(second);
		expect(model.nextDifference(first + 1, 1)).toBe(second);
	});

	test("goes to the difference above, not back to the one it is in", () => {
		expect(model.nextDifference(second, -1)).toBe(first);
		expect(model.nextDifference(second + 1, -1)).toBe(second);
	});

	test("stops at the ends of the file rather than wrapping round", () => {
		expect(model.nextDifference(last, 1)).toBeUndefined();
		expect(model.nextDifference(first, -1)).toBeUndefined();
	});

	test("a file nothing happened to has nothing to count or step to", () => {
		const unchanged = fileModel(
			parseFile({ path: "README.md" }, { isDiff: false, data: "one\ntwo" }),
			FOLDED,
			UNIFIED,
		);

		expect(unchanged.differences).toBe(0);
		expect(unchanged.nextDifference(-1, 1)).toBeUndefined();
	});
});

describe("expanding and folding the whole file", () => {
	test("moves the stops to where the differences now are", () => {
		const folded = fileModel(FILE, FOLDED, UNIFIED);
		const expanded = fileModel(FILE, EXPANDED, UNIFIED);

		expect(stops(expanded)).toEqual(DIFFERENCES);
		expect(stops(folded)).not.toEqual(stops(expanded));
		expect(expanded.expandAll).toBe(true);
	});

	test("folding it back puts every stop back where it was", () => {
		const opened = withExpandAll(emptyMemory(), PATH, true);
		const refolded = withExpandAll(opened, PATH, false);

		expect(stops(fileModel(FILE, fileView(refolded, PATH), UNIFIED))).toEqual(
			stops(fileModel(FILE, FOLDED, UNIFIED)),
		);
	});
});

describe("opening a fold", () => {
	test("moves the stops below it down, and leaves the ones above", () => {
		const folded = fileModel(FILE, FOLDED, UNIFIED);
		const fold = folded.rows.find(
			(row) => row.kind === "collapsed" && row.start > REPLACED,
		);
		if (fold?.kind !== "collapsed") throw new Error("no fold to open");

		const memory = withRevealed(emptyMemory(), PATH, {
			start: fold.start,
			end: fold.end,
		});
		const opened = fileModel(FILE, fileView(memory, PATH), UNIFIED);

		// One fold row became one row per line it held.
		const [above = 0, ...below] = stops(folded);
		expect(stops(opened)).toEqual([
			above,
			...below.map((stop) => stop + fold.count - 1),
		]);
		expect(opened.differences).toBe(folded.differences);
	});
});

describe("switching to split view", () => {
	test("sets a replacement's two sides opposite each other, as one stop", () => {
		const unified = fileModel(FILE, FOLDED, UNIFIED);
		const split = fileModel(FILE, FOLDED, SPLIT);
		const changes = (model: FileModel) =>
			model.rows.map(rowChange).filter((change) => change !== null);

		expect(changes(unified).slice(0, 4)).toEqual([
			"removed",
			"added",
			"removed",
			"added",
		]);
		expect(changes(split).slice(0, 2)).toEqual(["modified", "modified"]);
		expect(split.differences).toBe(unified.differences);
	});
});

describe("parseFile, telling test files apart", () => {
	const UNCHANGED = { isDiff: false, data: "one" };

	test("marks a test file once, for every view of it", () => {
		const model = fileModel(
			parseFile({ path: "test/parse.js" }, UNCHANGED),
			FOLDED,
			SPLIT,
		);

		expect(model.isTest).toBe(true);
	});

	test("leaves product code unmarked", () => {
		expect(parseFile({ path: "lib/parse.js" }, UNCHANGED).isTest).toBe(false);
	});
});

describe("fileModel, hiding test code inside a file", () => {
	const DIFF = {
		isDiff: true,
		data: [
			"--- from/src/lib.rs",
			"+++ to/src/lib.rs",
			"+ fn product() {}",
			...untouched(20, 1),
			"+ #[test]",
			"+ fn checks() {}",
		].join("\n"),
		testLines: [21, 22],
	};
	const HIDING = { split: false, hideTests: true };

	test("the arrows step past the tests it folds away", () => {
		const file = parseFile({ path: "src/lib.rs" }, DIFF);

		expect(fileModel(file, FOLDED, UNIFIED).differences).toBe(2);
		expect(fileModel(file, FOLDED, HIDING).differences).toBe(1);
	});

	test("a test file opened on purpose is shown in full", () => {
		const file = parseFile({ path: "src/checks.rs", testOnly: true }, DIFF);

		expect(file.isTest).toBe(true);
		expect(fileModel(file, FOLDED, HIDING).differences).toBe(2);
	});
});
