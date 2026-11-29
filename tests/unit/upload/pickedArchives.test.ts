import { describe, expect, test } from "vite-plus/test";
import {
	comparableArchives,
	NOTHING_PICKED,
} from "#/lib/upload/pickedArchives.ts";

const FROM = new File(["from"], "app-1.0.0.tgz");
const TO = new File(["to"], "app-1.1.0.tgz");

function oversized(name: string): File {
	const file = new File(["x"], name);
	Object.defineProperty(file, "size", { value: 101 * 1024 * 1024 });
	return file;
}

describe("comparableArchives", () => {
	test("is nothing until both sides are picked", () => {
		expect(comparableArchives(NOTHING_PICKED)).toBeNull();
		expect(comparableArchives({ from: FROM, to: null })).toBeNull();
		expect(comparableArchives({ from: null, to: TO })).toBeNull();
	});

	test("is both files once both are picked", () => {
		expect(comparableArchives({ from: FROM, to: TO })).toEqual({
			from: FROM,
			to: TO,
		});
	});

	test("is nothing while either file is over the size limit", () => {
		expect(
			comparableArchives({ from: oversized("big.tgz"), to: TO }),
		).toBeNull();
		expect(
			comparableArchives({ from: FROM, to: oversized("big.zip") }),
		).toBeNull();
	});
});
