import { describe, expect, test } from "vite-plus/test";
import {
	createReadWindow,
	READ_AHEAD_LIMIT,
	readAheadRange,
} from "#/lib/review/readWindow.ts";

const RUSTIX_FILES = 30;
const DATE_FNS_FILES = 10_446;
const BEFORE_THE_FIRST_FILE = -1;

function indexes(fileCount: number): number[] {
	return Array.from({ length: fileCount }, (_, index) => index);
}

describe("readAheadRange", () => {
	test("is every file of a small comparison, wherever the reader is", () => {
		for (const fileCount of [RUSTIX_FILES, READ_AHEAD_LIMIT]) {
			for (const current of [BEFORE_THE_FIRST_FILE, 0, fileCount - 1]) {
				expect(readAheadRange(fileCount, current)).toEqual({
					start: 0,
					end: fileCount,
				});
			}
		}
	});

	test("is never more than the limit in a large comparison, and holds the current file", () => {
		for (const current of [0, 5, 5000, DATE_FNS_FILES - 1]) {
			const { start, end } = readAheadRange(DATE_FNS_FILES, current);

			expect(end - start).toBe(READ_AHEAD_LIMIT);
			expect(start).toBeLessThanOrEqual(current);
			expect(end).toBeGreaterThan(current);
		}
	});

	test("reaches further below the reader than above", () => {
		const { start, end } = readAheadRange(DATE_FNS_FILES, 5000);

		expect(end - 5000).toBeGreaterThan(5000 - start);
		expect(start).toBeLessThan(5000);
	});

	test("starts with the first files before the reader reaches one", () => {
		expect(readAheadRange(DATE_FNS_FILES, BEFORE_THE_FIRST_FILE).start).toBe(0);
	});

	test("is empty without files", () => {
		expect(readAheadRange(0, BEFORE_THE_FIRST_FILE)).toEqual({
			start: 0,
			end: 0,
		});
	});
});

describe("createReadWindow", () => {
	function watchedWindow(fileCount: number) {
		const readWindow = createReadWindow(fileCount);
		const changed: number[] = [];
		const unwatch = indexes(fileCount).map((index) =>
			readWindow.watch(index, () => changed.push(index)),
		);
		const included = () =>
			indexes(fileCount).filter((index) => readWindow.includes(index));

		return { readWindow, changed, unwatch, included };
	}

	test("opens on the first files", () => {
		const { included } = watchedWindow(500);

		expect(included()).toEqual(indexes(READ_AHEAD_LIMIT));
	});

	test("follows the reader, dropping the files left behind", () => {
		const { readWindow, included } = watchedWindow(500);

		readWindow.moveTo(300);

		const { start, end } = readAheadRange(500, 300);
		expect(included()).toEqual(
			indexes(500).filter((index) => index >= start && index < end),
		);
	});

	test("tells only the files that come in or drop out", () => {
		const { readWindow, changed } = watchedWindow(500);
		readWindow.moveTo(200);
		const { start, end } = readAheadRange(500, 200);
		changed.length = 0;

		readWindow.moveTo(201);

		expect(changed.sort((a, b) => a - b)).toEqual([start, end]);
	});

	test("tells no one of a move within a small comparison", () => {
		const { readWindow, changed } = watchedWindow(RUSTIX_FILES);

		readWindow.moveTo(RUSTIX_FILES - 1);

		expect(changed).toEqual([]);
	});

	test("has moved by the time it tells", () => {
		const readWindow = createReadWindow(500);
		const seen: boolean[] = [];
		readWindow.watch(0, () => seen.push(readWindow.includes(0)));

		readWindow.moveTo(400);

		expect(seen).toEqual([false]);
	});

	test("tells no one who stopped watching", () => {
		const { readWindow, changed, unwatch } = watchedWindow(500);

		for (const stop of unwatch) stop();
		readWindow.moveTo(400);

		expect(changed).toEqual([]);
	});
});
