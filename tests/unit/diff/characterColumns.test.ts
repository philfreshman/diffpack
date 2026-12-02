import { describe, expect, test } from "vite-plus/test";
import { isAscii, unbreakableColumns } from "#/lib/diff/characterColumns.ts";

function columnsOf(word: string): number[] {
	return [...unbreakableColumns(word)];
}

describe("isAscii", () => {
	test("is false as soon as one character is outside ASCII", () => {
		expect(isAscii("")).toBe(true);
		expect(isAscii("const a = 1;")).toBe(true);
		expect(isAscii("const é = 1;")).toBe(false);
		expect(isAscii("🎉")).toBe(false);
	});
});

describe("unbreakableColumns", () => {
	test("keeps a run of narrow characters together, one column each", () => {
		expect(columnsOf("café")).toEqual([4]);
		expect(columnsOf("привет")).toEqual([6]);
	});

	test("counts each East Asian wide or fullwidth character on its own, two columns each", () => {
		expect(columnsOf("日本")).toEqual([2, 2]);
		expect(columnsOf("かカ한")).toEqual([2, 2, 2]);
		expect(columnsOf("Ａ！")).toEqual([2, 2]);
		expect(columnsOf("\u{20000}")).toEqual([2]);
	});

	test("splits a word where it turns from narrow to wide and back", () => {
		expect(columnsOf("ab日cd")).toEqual([2, 2, 2]);
	});

	test("counts an emoji as two columns, however many code points draw it", () => {
		expect(columnsOf("🎉")).toEqual([2]);
		expect(columnsOf("👍🏽")).toEqual([2]);
		expect(columnsOf("❤️")).toEqual([2]);
		expect(columnsOf("🇩🇪🇫🇷")).toEqual([2, 2]);
		expect(columnsOf("👨‍👩‍👧")).toEqual([2]);
	});

	test("counts combining marks, variation selectors and joiners as nothing", () => {
		expect(columnsOf("éé")).toEqual([2]);
		expect(columnsOf("が")).toEqual([2]);
		expect(columnsOf("a︎b‍c​")).toEqual([3]);
	});

	test("counts a surrogate pair of a narrow character as one column", () => {
		expect(columnsOf("𝐚𝐛")).toEqual([2]);
	});
});
