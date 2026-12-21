import { describe, expect, test } from "vite-plus/test";
import type { DiffRow } from "#/lib/diff/computeVisibility.ts";
import type { SplitRow } from "#/lib/diff/pairSplitRows.ts";
import type { DiffLine } from "#/lib/diff/parseUnifiedDiff.ts";
import { rowLines, wrappedLineCount } from "#/lib/diff/wrappedLines.ts";

function line(content: string): DiffLine {
	return { type: "unchanged", content, oldNumber: 1, newNumber: 1 };
}

function lineRow(content: string): DiffRow {
	return { kind: "line", index: 0, line: line(content) };
}

describe("wrappedLineCount", () => {
	test("an empty line and a line that fits take one line", () => {
		expect(wrappedLineCount("", 10)).toBe(1);
		expect(wrappedLineCount("0123456789", 10)).toBe(1);
	});

	test("a word that no longer fits moves to the next line", () => {
		expect(wrappedLineCount("aaaa bbbb cccc", 10)).toBe(2);
	});

	test("a word may also wrap after a hyphen or a question mark inside it", () => {
		expect(wrappedLineCount(`aaaaaa bb-${"c".repeat(10)}`, 10)).toBe(2);
		expect(wrappedLineCount(`aaaaaa bb?${"c".repeat(10)}`, 10)).toBe(2);
		expect(wrappedLineCount(`aaaaaa bb/${"c".repeat(10)}`, 10)).toBe(3);
	});

	test("a hyphen that starts a word stays with it", () => {
		expect(wrappedLineCount(`aaaaaaaa -${"b".repeat(8)}`, 10)).toBe(2);
	});

	test("a word longer than a line is broken wherever it reaches the edge", () => {
		expect(wrappedLineCount("a".repeat(25), 10)).toBe(3);
		expect(wrappedLineCount(`ab ${"c".repeat(25)}`, 10)).toBe(4);
	});

	test("spaces at the end of a line hang past the edge instead of wrapping", () => {
		expect(wrappedLineCount(`${"a".repeat(10)}     `, 10)).toBe(1);
		expect(wrappedLineCount(`${"a".repeat(10)}     b`, 10)).toBe(2);
	});

	test("a tab reaches the next stop eight columns on", () => {
		expect(wrappedLineCount("\t\tab", 20)).toBe(1);
		expect(wrappedLineCount("\t\tabcde", 20)).toBe(2);
	});

	test("a run of wide characters fills every line, two columns each", () => {
		expect(wrappedLineCount("日".repeat(5), 10)).toBe(1);
		expect(wrappedLineCount("日".repeat(6), 10)).toBe(2);
		expect(wrappedLineCount(`aaaaaa ${"日".repeat(6)}`, 10)).toBe(2);
	});

	test("a wide character that meets the last single column moves to the next line", () => {
		expect(wrappedLineCount("日".repeat(5), 11)).toBe(1);
		expect(wrappedLineCount("日".repeat(10), 11)).toBe(2);
		expect(wrappedLineCount("日".repeat(11), 11)).toBe(3);
		expect(wrappedLineCount("aaaaaaaaa日", 10)).toBe(2);
	});

	test("emoji sequences and combining marks count by what they draw", () => {
		expect(wrappedLineCount("👨\u200d👩\u200d👧".repeat(5), 10)).toBe(1);
		expect(wrappedLineCount("👨\u200d👩\u200d👧".repeat(6), 10)).toBe(2);
		expect(wrappedLineCount("e\u0301".repeat(10), 10)).toBe(1);
		expect(wrappedLineCount("e\u0301".repeat(11), 10)).toBe(2);
	});

	test("counts lines of a million characters", () => {
		const million = 1_000_000;

		expect(wrappedLineCount("a".repeat(million), 100)).toBe(10_000);
		expect(wrappedLineCount("-".repeat(million), 100)).toBe(10_000);
		expect(wrappedLineCount(" ".repeat(million), 100)).toBe(1);
		expect(wrappedLineCount("日".repeat(million), 100)).toBe(20_000);
		expect(wrappedLineCount("é".repeat(million), 100)).toBe(10_000);
		expect(wrappedLineCount(`${"a".repeat(million)}日`, 100)).toBe(10_001);
		expect(wrappedLineCount(`日${"\u0301".repeat(million)}`, 100)).toBe(1);
	});

	test("counts one line when no column width is known", () => {
		expect(wrappedLineCount("a".repeat(500), 0)).toBe(1);
	});
});

describe("rowLines", () => {
	test("counts a unified row by its line's text", () => {
		const lines = rowLines([lineRow("short"), lineRow("a".repeat(30))], 10);

		expect(lines.at(0)).toBe(1);
		expect(lines.at(1)).toBe(3);
	});

	test("counts a split row by its taller side, and an empty side as one line", () => {
		const rows: SplitRow[] = [
			{
				kind: "pair",
				left: { index: 0, line: line("a".repeat(15)) },
				right: { index: 1, line: line("b".repeat(35)) },
			},
			{ kind: "pair", left: null, right: { index: 2, line: line("c") } },
		];
		const lines = rowLines(rows, 10);

		expect(lines.at(0)).toBe(4);
		expect(lines.at(1)).toBe(1);
	});

	test("counts a fold and an index past the end as one line", () => {
		const fold: DiffRow = {
			kind: "collapsed",
			start: 0,
			end: 40,
			count: 40,
			hiddenTestLines: 0,
			expanders: [],
		};
		const lines = rowLines([fold], 10);

		expect(lines.at(0)).toBe(1);
		expect(lines.at(5)).toBe(1);
	});
});
