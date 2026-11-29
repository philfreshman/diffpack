import { describe, expect, test } from "vite-plus/test";
import {
	formatFileSize,
	MAX_ARCHIVE_MEGABYTES,
	oversizeMessage,
} from "#/lib/upload/archiveSize.ts";

const MEGABYTE = 1024 * 1024;

describe("formatFileSize", () => {
	test("counts small files in bytes", () => {
		expect(formatFileSize(0)).toBe("0 B");
		expect(formatFileSize(512)).toBe("512 B");
	});

	test("moves to kilobytes and megabytes, to a tenth", () => {
		expect(formatFileSize(1536)).toBe("1.5 kB");
		expect(formatFileSize(12.34 * MEGABYTE)).toBe("12.3 MB");
	});

	test("stays in megabytes past a thousand of them", () => {
		expect(formatFileSize(2048 * MEGABYTE)).toBe("2,048 MB");
	});
});

describe("oversizeMessage", () => {
	test("says nothing about a file at the limit or under it", () => {
		expect(
			oversizeMessage({
				name: "app.tgz",
				size: MAX_ARCHIVE_MEGABYTES * MEGABYTE,
			}),
		).toBeNull();
		expect(oversizeMessage({ name: "app.tgz", size: 0 })).toBeNull();
	});

	test("names a file one byte over the limit, and the limit", () => {
		expect(
			oversizeMessage({
				name: "app.tgz",
				size: MAX_ARCHIVE_MEGABYTES * MEGABYTE + 1,
			}),
		).toBe("app.tgz is 100.1 MB. diffpack compares archives of up to 100 MB.");
	});

	test("rounds a large file's size up to a tenth of a megabyte", () => {
		expect(oversizeMessage({ name: "big.zip", size: 250 * MEGABYTE })).toBe(
			"big.zip is 250 MB. diffpack compares archives of up to 100 MB.",
		);
	});
});
