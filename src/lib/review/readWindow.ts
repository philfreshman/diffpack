export const READ_AHEAD_LIMIT = 100;
const FILES_BEHIND = 20;

interface FileRange {
	start: number;
	end: number;
}

export interface ReadWindow {
	includes: (index: number) => boolean;
	watch: (index: number, onChange: () => void) => () => void;
	moveTo: (currentIndex: number) => void;
}

export function readAheadRange(
	fileCount: number,
	currentIndex: number,
): FileRange {
	const latestStart = Math.max(0, fileCount - READ_AHEAD_LIMIT);
	const wantedStart = Math.max(0, currentIndex - FILES_BEHIND);
	const start = Math.min(wantedStart, latestStart);

	return { start, end: Math.min(fileCount, start + READ_AHEAD_LIMIT) };
}

export function createReadWindow(fileCount: number): ReadWindow {
	const watchers = new Map<number, () => void>();
	let range = readAheadRange(fileCount, 0);

	function moveTo(currentIndex: number): void {
		const before = range;
		range = readAheadRange(fileCount, currentIndex);
		const changed = [...onlyIn(before, range), ...onlyIn(range, before)];
		for (const index of changed) watchers.get(index)?.();
	}

	function watch(index: number, onChange: () => void): () => void {
		watchers.set(index, onChange);

		return () => {
			watchers.delete(index);
		};
	}

	return { includes: (index) => holds(range, index), watch, moveTo };
}

function holds({ start, end }: FileRange, index: number): boolean {
	return index >= start && index < end;
}

function onlyIn(range: FileRange, other: FileRange): number[] {
	const length = range.end - range.start;
	const indexes = Array.from({ length }, (_, offset) => range.start + offset);

	return indexes.filter((index) => !holds(other, index));
}
