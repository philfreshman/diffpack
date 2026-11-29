import { describe, expect, test } from "vite-plus/test";
import { uploadHead } from "#/lib/url/uploadHead.ts";

describe("uploadHead", () => {
	test("titles the page and links its canonical address", () => {
		const head = uploadHead();

		expect(head.meta).toContainEqual({
			title: "Compare two archives | diffpack",
		});
		expect(head.links).toEqual([
			{ rel: "canonical", href: "https://diffpack.io/upload" },
		]);
	});

	test("says the files never leave the browser", () => {
		const description = uploadHead().meta.find(
			(entry) => "name" in entry && entry.name === "description",
		);

		expect(description).toMatchObject({
			content: expect.stringContaining("never leave it"),
		});
	});
});
