import { describe, expect, test } from "vite-plus/test";
import { addsTestCode, rowChange } from "#/lib/diff/changes.ts";
import type { DiffRow } from "#/lib/diff/computeVisibility.ts";
import type { SplitRow } from "#/lib/diff/pairSplitRows.ts";
import type { DiffLine } from "#/lib/diff/parseUnifiedDiff.ts";

function line(type: DiffLine["type"]): DiffLine {
	return { type, content: "", oldNumber: null, newNumber: null };
}

function unified(types: DiffLine["type"][]): DiffRow[] {
	return types.map((type, index) => ({
		kind: "line",
		index,
		line: line(type),
	}));
}

const fold: DiffRow = {
	kind: "collapsed",
	start: 0,
	end: 9,
	count: 10,
	hiddenTestLines: 0,
	expanders: [],
};

describe("rowChange", () => {
	const side = (type: DiffLine["type"]) => ({ index: 0, line: line(type) });

	test("a line is what happened to it, and an untouched one is nothing", () => {
		expect(unified(["added", "removed", "unchanged"]).map(rowChange)).toEqual([
			"added",
			"removed",
			null,
		]);
	});

	test("a fold is never a change, even when it hides changed test lines", () => {
		expect(rowChange(fold)).toBeNull();
	});

	test("a split pair is a change when either side is one", () => {
		const pairs: SplitRow[] = [
			{ kind: "pair", left: side("removed"), right: side("added") },
			{ kind: "pair", left: side("removed"), right: null },
			{ kind: "pair", left: null, right: side("added") },
			{ kind: "pair", left: side("unchanged"), right: side("unchanged") },
		];

		expect(pairs.map(rowChange)).toEqual([
			"modified",
			"removed",
			"added",
			null,
		]);
	});
});

describe("addsTestCode", () => {
	const testLine = (type: DiffLine["type"]): DiffLine => ({
		...line(type),
		isTest: true,
	});
	const row = (changed: DiffLine): DiffRow => ({
		kind: "line",
		index: 0,
		line: changed,
	});

	test("is true only of an added line that is test code", () => {
		expect(addsTestCode(row(testLine("added")))).toBe(true);
		expect(addsTestCode(row(testLine("removed")))).toBe(false);
		expect(addsTestCode(row(line("added")))).toBe(false);
		expect(addsTestCode(fold)).toBe(false);
	});

	test("reads the new side of a split row", () => {
		const pair = (left: DiffLine, right: DiffLine): SplitRow => ({
			kind: "pair",
			left: { index: 0, line: left },
			right: { index: 1, line: right },
		});

		expect(addsTestCode(pair(line("removed"), testLine("added")))).toBe(true);
		expect(addsTestCode(pair(testLine("removed"), line("added")))).toBe(false);
	});
});
