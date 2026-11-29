import { describe, expect, test } from "vite-plus/test";
import { isRegistryId } from "#/lib/registries/index.ts";
import { CUSTOM_SOURCE } from "#/lib/upload/customSource.ts";

describe("CUSTOM_SOURCE", () => {
	test("is called Custom", () => {
		expect(CUSTOM_SOURCE.label).toBe("Custom");
	});

	test("has an id no registry uses, so the switcher checks only one choice", () => {
		expect(isRegistryId(CUSTOM_SOURCE.id)).toBe(false);
	});
});
