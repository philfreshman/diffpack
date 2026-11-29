import { describe, expect, test } from "vite-plus/test";
import {
	MAX_ARCHIVE_MEGABYTES,
	oversizeMessage,
} from "#/lib/upload/archiveSize.ts";

const MEGABYTE = 1024 * 1024;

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
