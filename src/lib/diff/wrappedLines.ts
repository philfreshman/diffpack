import { isAscii, unbreakableColumns } from "#/lib/diff/characterColumns.ts";
import type { DiffRow } from "#/lib/diff/computeVisibility.ts";
import type { SplitRow, SplitSide } from "#/lib/diff/pairSplitRows.ts";

const TAB_STOP_COLUMNS = 8;
const SEGMENTS = /[ \t]+|[?-]*[^ \t?-]+[?-]*|[?-]+/g;
const WHITESPACE = /^[ \t]/;
const TAB_OR_NON_ASCII = /[\t\u0080-\uffff]/;

interface Cursor {
	lines: number;
	column: number;
}

export function wrappedLineCount(text: string, columns: number): number {
	if (columns < 1 || surelyFits(text, columns)) return 1;

	const cursor: Cursor = { lines: 1, column: 0 };
	for (const [segment] of text.matchAll(SEGMENTS)) {
		if (WHITESPACE.test(segment)) hangWhitespace(cursor, segment);
		else if (isAscii(segment)) placeWord(cursor, segment.length, columns);
		else placeNonAsciiWord(cursor, segment, columns);
	}

	return cursor.lines;
}

export interface RowLines {
	at(index: number): number;
}

export function rowLines(
	rows: readonly (DiffRow | SplitRow)[],
	columns: number,
): RowLines {
	const counts: number[] = [];

	return {
		at(index) {
			const known = counts[index];
			if (known !== undefined) return known;

			const row = rows[index];
			const count = row ? rowLineCount(row, columns) : 1;
			counts[index] = count;

			return count;
		},
	};
}

function rowLineCount(row: DiffRow | SplitRow, columns: number): number {
	if (row.kind === "line") return wrappedLineCount(row.line.content, columns);
	if (row.kind === "pair") {
		return Math.max(
			sideLineCount(row.left, columns),
			sideLineCount(row.right, columns),
		);
	}

	return 1;
}

function sideLineCount(side: SplitSide, columns: number): number {
	return side ? wrappedLineCount(side.line.content, columns) : 1;
}

function surelyFits(text: string, columns: number): boolean {
	return text.length <= columns && !TAB_OR_NON_ASCII.test(text);
}

function hangWhitespace(cursor: Cursor, segment: string): void {
	if (!segment.includes("\t")) {
		cursor.column += segment.length;
		return;
	}

	for (const character of segment) {
		cursor.column =
			character === "\t" ? nextTabStop(cursor.column) : cursor.column + 1;
	}
}

function nextTabStop(column: number): number {
	return (Math.floor(column / TAB_STOP_COLUMNS) + 1) * TAB_STOP_COLUMNS;
}

function placeNonAsciiWord(
	cursor: Cursor,
	word: string,
	columns: number,
): void {
	for (const width of unbreakableColumns(word)) {
		placeWord(cursor, width, columns);
	}
}

function placeWord(cursor: Cursor, length: number, columns: number): void {
	if (cursor.column + length <= columns) {
		cursor.column += length;
		return;
	}

	if (cursor.column > 0) cursor.lines += 1;
	const brokenLines = Math.ceil(length / columns) - 1;
	cursor.lines += brokenLines;
	cursor.column = length - brokenLines * columns;
}
