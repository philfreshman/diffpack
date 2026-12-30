import { expect, type Page, test } from "@playwright/test";
import { THEME_SELECTION } from "#/lib/storage/settings.ts";

const QS = "/npm/qs/6.13.0/6.14.0";
const TEST_FILE = "test/parse.js";
const SOURCE_FILE = "lib/parse.js";
const LIGHT_TEST_ADDED_SURFACE = "rgb(221, 244, 255)";

const ENGINE = { timeout: 90_000 };

const treeFile = (page: Page, path: string) =>
	page.getByRole("treeitem").and(page.locator(`[data-path="${path}"]`));
const testMarks = (page: Page) =>
	page.getByRole("tree").getByTestId("test-mark");
const cards = (page: Page) => page.getByTestId("stream-file");

async function ready(page: Page, path: string) {
	await page.goto(path);
	await expect(page.getByTestId("workspace")).toHaveAttribute(
		"data-state",
		"ready",
		ENGINE,
	);
}

async function setHideTests(page: Page, on: boolean) {
	await page.getByRole("button", { name: "File tree options" }).click();
	const hideTests = page.getByRole("button", {
		name: "Hide tests",
		exact: true,
	});
	await expect(hideTests).toHaveAttribute("aria-pressed", String(!on));
	await hideTests.click();
	await expect(hideTests).toHaveAttribute("aria-pressed", String(on));
	await page.keyboard.press("Escape");
}

async function cardPaths(page: Page): Promise<string[]> {
	return cards(page).evaluateAll((nodes) =>
		nodes.map((node) => node.getAttribute("data-path") ?? ""),
	);
}

test("marks test files in the tree, and only them", async ({ page }) => {
	await ready(page, QS);

	await expect(
		treeFile(page, TEST_FILE).getByTestId("test-mark"),
	).toBeVisible();
	await expect(treeFile(page, SOURCE_FILE)).toBeVisible();
	await expect(
		treeFile(page, SOURCE_FILE).getByTestId("test-mark"),
	).toHaveCount(0);
});

test("tints the added lines of a test file in their own colour", async ({
	page,
}) => {
	await page.addInitScript((key) => {
		localStorage.setItem(key, "light");
	}, THEME_SELECTION.key);
	await ready(page, `${QS}/${TEST_FILE}`);
	const viewer = page.getByTestId("diff-view");
	await expect(viewer).toHaveAttribute("data-path", TEST_FILE, ENGINE);

	await expect(viewer).toHaveAttribute("data-test-file");
	await expect(viewer.locator("[data-type='added']").first()).toHaveCSS(
		"background-color",
		LIGHT_TEST_ADDED_SURFACE,
	);
});

test("hide tests takes them out of the tree and the all-files list, and is remembered", async ({
	page,
}) => {
	await ready(page, QS);
	await page.getByTestId("layout-all").click();
	await expect(cards(page).first()).toBeVisible(ENGINE);
	expect(await cardPaths(page)).toContain(TEST_FILE);

	await setHideTests(page, true);

	await expect(testMarks(page)).toHaveCount(0);
	await expect(treeFile(page, SOURCE_FILE)).toBeVisible();
	expect(await cardPaths(page)).not.toContain(TEST_FILE);
	expect(await cardPaths(page)).toContain(SOURCE_FILE);

	await ready(page, QS);
	await expect(cards(page).first()).toBeVisible(ENGINE);

	await expect(treeFile(page, SOURCE_FILE)).toBeVisible();
	await expect(testMarks(page)).toHaveCount(0);
	expect(await cardPaths(page)).not.toContain(TEST_FILE);

	await setHideTests(page, false);

	await expect(treeFile(page, TEST_FILE)).toBeVisible();
	await expect(
		cards(page).and(page.locator(`[data-path="${TEST_FILE}"]`)),
	).toHaveCount(1);
});

const BASE64 = "/crates/base64/0.21.7/0.22.0";
const RUST_TEST_ONLY_FILE = "src/engine/naive.rs";
const RUST_SOURCE_FILE = "src/lib.rs";
const HEX = "/crates/hex/0.4.2/0.4.3";

test("marks a Rust file that is all test code, whatever its name", async ({
	page,
}) => {
	await ready(page, `${BASE64}/${RUST_TEST_ONLY_FILE}`);
	const viewer = page.getByTestId("diff-view");
	await expect(viewer).toHaveAttribute(
		"data-path",
		RUST_TEST_ONLY_FILE,
		ENGINE,
	);

	await expect(viewer).toHaveAttribute("data-test-file");
	await expect(
		treeFile(page, RUST_TEST_ONLY_FILE).getByTestId("test-mark"),
	).toBeVisible();
});

test("tints and folds the test code inside a Rust source file", async ({
	page,
}) => {
	await page.addInitScript((key) => {
		localStorage.setItem(key, "light");
	}, THEME_SELECTION.key);
	await ready(page, `${HEX}/${RUST_SOURCE_FILE}`);
	const viewer = page.getByTestId("diff-view");
	await expect(viewer).toHaveAttribute("data-path", RUST_SOURCE_FILE, ENGINE);
	await expect(viewer).not.toHaveAttribute("data-test-file");

	await page.getByTestId("diff-scroller").evaluate((scroller) => {
		scroller.scrollTop = scroller.scrollHeight;
	});
	const addedTestRow = viewer.locator("tr[data-test-code][data-type='added']");
	await expect(addedTestRow.first()).toHaveCSS(
		"background-color",
		LIGHT_TEST_ADDED_SURFACE,
	);

	await setHideTests(page, true);

	await expect(viewer.locator("tr[data-test-code]")).toHaveCount(0);
	await expect(
		viewer.getByTestId("fold").filter({ hasText: "changed in tests" }).first(),
	).toBeVisible();
});

const MAESTS = "/npm/maests/2.8.5/2.8.6";
const IN_SOURCE_TEST_FILE = "src/rewrite-code.ts";
const ADDED_TEST_LINE = 'it("rewrite runScript", () => {';
const ADDED_PRODUCT_LINE = "export const rewriteCode = async (fullFlowPath";
const TALL_ENOUGH_TO_RENDER_EVERY_ROW = { width: 1280, height: 6000 };

test("tints and folds the Vitest blocks inside a TypeScript source file", async ({
	page,
}) => {
	await page.setViewportSize(TALL_ENOUGH_TO_RENDER_EVERY_ROW);
	await page.addInitScript((key) => {
		localStorage.setItem(key, "light");
	}, THEME_SELECTION.key);
	await ready(page, `${MAESTS}/${IN_SOURCE_TEST_FILE}`);
	const viewer = page.getByTestId("diff-view");
	await expect(viewer).toHaveAttribute(
		"data-path",
		IN_SOURCE_TEST_FILE,
		ENGINE,
	);
	await expect(viewer).not.toHaveAttribute("data-test-file");

	const addedRows = viewer.locator("tr[data-type='added']");
	const testRow = addedRows.filter({ hasText: ADDED_TEST_LINE });
	const productRow = addedRows.filter({ hasText: ADDED_PRODUCT_LINE });
	await expect(testRow).toHaveAttribute("data-test-code");
	await expect(testRow).toHaveCSS("background-color", LIGHT_TEST_ADDED_SURFACE);
	await expect(productRow).toBeVisible();
	await expect(productRow).not.toHaveAttribute("data-test-code");

	await setHideTests(page, true);

	await expect(viewer.locator("tr[data-test-code]")).toHaveCount(0);
	await expect(
		viewer.getByTestId("fold").filter({ hasText: "changed in tests" }).first(),
	).toBeVisible();
	await expect(productRow).toBeVisible();
});
