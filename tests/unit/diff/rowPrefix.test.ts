import { describe, expect, test } from "vite-plus/test";
import type { DiffRow } from "#/lib/diff/computeVisibility.ts";
import { pairSplitRows } from "#/lib/diff/pairSplitRows.ts";
import { keepsRowsAbove } from "#/lib/diff/rowPrefix.ts";

function lineRow(index: number): DiffRow {
	return {
		kind: "line",
		index,
		line: {
			type: "unchanged",
			content: "",
			oldNumber: index + 1,
			newNumber: index + 1,
		},
	};
}

function fold(start: number, end: number): DiffRow {
	return {
		kind: "collapsed",
		start,
		end,
		count: end - start + 1,
		hiddenTestLines: 0,
		expanders: [],
	};
}

function lineRows(from: number, to: number): DiffRow[] {
	return Array.from({ length: to - from }, (_, step) => lineRow(from + step));
}

const FOLDED = [...lineRows(0, 3), fold(3, 22), ...lineRows(23, 26)];
const OPENED = lineRows(0, 26);

describe("keepsRowsAbove", () => {
	test("holds everywhere when the rows did not change", () => {
		expect(keepsRowsAbove(FOLDED, FOLDED, 6)).toBe(true);
	});

	test("holds up to and including a fold that was opened", () => {
		expect(keepsRowsAbove(FOLDED, OPENED, 0)).toBe(true);
		expect(keepsRowsAbove(FOLDED, OPENED, 2)).toBe(true);
		expect(keepsRowsAbove(FOLDED, OPENED, 3)).toBe(true);
	});

	test("does not hold below a fold that was opened", () => {
		expect(keepsRowsAbove(FOLDED, OPENED, 4)).toBe(false);
		expect(keepsRowsAbove(FOLDED, OPENED, 6)).toBe(false);
	});

	test("holds above a fold that only lost its first lines", () => {
		const stepped = [...lineRows(0, 13), fold(13, 22), ...lineRows(23, 26)];

		expect(keepsRowsAbove(FOLDED, stepped, 3)).toBe(true);
		expect(keepsRowsAbove(FOLDED, stepped, 5)).toBe(false);
	});

	test("compares split rows by the line they start at", () => {
		const before = pairSplitRows(FOLDED);
		const after = pairSplitRows(OPENED);

		expect(keepsRowsAbove(before, after, 2)).toBe(true);
		expect(keepsRowsAbove(before, after, 5)).toBe(false);
	});

	test("does not hold between the unified and the split layout", () => {
		expect(keepsRowsAbove(FOLDED, pairSplitRows(FOLDED), 2)).toBe(false);
	});

	test("does not hold past the end of either list", () => {
		expect(keepsRowsAbove(FOLDED, lineRows(0, 2), 5)).toBe(false);
		expect(keepsRowsAbove([], OPENED, 1)).toBe(false);
	});
});
