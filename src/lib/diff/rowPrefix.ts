import type { DiffRow } from "#/lib/diff/computeVisibility.ts";
import type { SplitRow } from "#/lib/diff/pairSplitRows.ts";

type Row = DiffRow | SplitRow;

export function keepsRowsAbove(
	before: readonly Row[],
	after: readonly Row[],
	index: number,
): boolean {
	if (before === after || index === 0) return true;

	const rowBefore = before[index - 1];
	const rowAfter = after[index - 1];

	return (
		rowBefore !== undefined &&
		rowAfter !== undefined &&
		rowBefore.kind === rowAfter.kind &&
		firstLine(rowBefore) === firstLine(rowAfter)
	);
}

function firstLine(row: Row): number | undefined {
	if (row.kind === "line") return row.index;
	if (row.kind === "pair") return (row.left ?? row.right)?.index;

	return row.start;
}
