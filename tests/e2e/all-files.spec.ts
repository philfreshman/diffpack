import { expect, type Locator, type Page, test } from "@playwright/test";
import {
	FILE_LAYOUT,
	ONLY_MODIFIED,
	VIEWED_FILES,
} from "#/lib/storage/settings.ts";

const EXPRESS = "/npm/express/4.18.2/5.1.0";
const CHANGED_FILES = 14;
const RUSTIX = "/crates/rustix/1.1.5/1.1.6";

const WHEEL_STEP_PX = 400;
const WHEEL_PAUSE_MS = 100;
const MAX_WHEEL_STEPS = 400;
const THUMB_TOLERANCE_PX = 1;
const HEIGHT_DRIFT_TOLERANCE = 0.005;
const NARROW_VIEWPORT = { width: 900, height: 720 };

const ENGINE = { timeout: 90_000 };

const stream = (page: Page) => page.getByTestId("file-stream");
const cards = (page: Page) => page.getByTestId("stream-file");
const card = (page: Page, path: string) =>
	cards(page).and(page.locator(`[data-path="${path}"]`));
const treeFile = (page: Page, path: string) =>
	page.getByRole("treeitem").and(page.locator(`[data-path="${path}"]`));

async function ready(page: Page) {
	await expect(page.getByTestId("workspace")).toHaveAttribute(
		"data-state",
		"ready",
		ENGINE,
	);
}

async function showAllFiles(page: Page) {
	await page.goto(EXPRESS);
	await ready(page);
	await page.getByTestId("layout-all").click();
	await expect(cards(page)).toHaveCount(CHANGED_FILES);
}

async function cardPaths(page: Page): Promise<string[]> {
	return cards(page).evaluateAll((nodes) =>
		nodes.map((node) => node.getAttribute("data-path") ?? ""),
	);
}

async function markViewed(target: Locator) {
	await target.getByTestId("viewed-toggle").check();
	await expect(target).toHaveAttribute("data-viewed");
}

async function storedItem(page: Page, key: string) {
	return page.evaluate((name) => localStorage.getItem(name), key);
}

test("one file at a time is the default", async ({ page }) => {
	await page.goto(EXPRESS);
	await ready(page);

	await expect(page.getByTestId("layout-single")).toHaveAttribute(
		"aria-pressed",
		"true",
	);
	await expect(page.getByTestId("layout-all")).toHaveAttribute(
		"aria-pressed",
		"false",
	);
	await expect(stream(page)).toHaveCount(0);
});

test("shows no ASCII trail behind the files", async ({ page }) => {
	await showAllFiles(page);

	await expect(page.getByTestId("ascii-trail")).toHaveCount(0);
});

test("shows every changed file without the summary, and remembers the choice, opening the first file on the way back", async ({
	page,
}) => {
	await showAllFiles(page);

	await expect(page.getByTestId("layout-all")).toHaveAttribute(
		"aria-pressed",
		"true",
	);
	await expect(stream(page)).toBeVisible();

	await expect(cards(page).first()).toBeVisible();
	await expect(page.getByTestId("diff-summary")).toHaveCount(0);

	const treePaths = await page
		.getByRole("treeitem")
		.and(page.locator("[data-type='file']"))
		.evaluateAll((nodes) =>
			nodes.map((node) => node.getAttribute("data-path") ?? ""),
		);
	expect(await cardPaths(page)).toEqual(treePaths);

	expect(await storedItem(page, FILE_LAYOUT.key)).toBe("all");

	await page.reload();
	await ready(page);
	await expect(page.getByTestId("layout-all")).toHaveAttribute(
		"aria-pressed",
		"true",
	);
	await expect(cards(page)).toHaveCount(CHANGED_FILES);
	const [first = ""] = await cardPaths(page);
	await expect(treeFile(page, first)).toHaveAttribute("aria-selected", "true");

	await page.getByTestId("layout-single").click();
	await expect(stream(page)).toHaveCount(0);
	await expect(page).toHaveURL(`${EXPRESS}/${first}`);
	await expect(page.getByTestId("diff-view")).toHaveAttribute(
		"data-path",
		first,
		ENGINE,
	);
	expect(await storedItem(page, FILE_LAYOUT.key)).toBe("single");
});

test("loads the files at the top of the stream", async ({ page }) => {
	await showAllFiles(page);

	const first = cards(page).first();
	await expect(first).toHaveAttribute("data-state", "ready", ENGINE);
	await expect(first.getByTestId("stream-rows")).toBeVisible();
	await expect(
		first.getByTestId("stream-rows").locator("tr").first(),
	).toBeVisible();
});

test("a viewed file folds away and stays viewed", async ({ page }) => {
	await showAllFiles(page);

	const [path = ""] = await cardPaths(page);
	const target = card(page, path);
	await expect(target).toHaveAttribute("data-state", "ready", ENGINE);
	await markViewed(target);

	await expect(target).toHaveAttribute("data-collapsed");
	await expect(target.getByTestId("stream-rows")).toBeHidden();
	await expect(treeFile(page, path)).toHaveAttribute("data-viewed");
	await expect(treeFile(page, path).getByTestId("viewed-mark")).toBeVisible();
	expect(await storedItem(page, VIEWED_FILES.key)).toContain(path);

	await page.reload();
	await ready(page);

	await expect(card(page, path)).toHaveAttribute("data-viewed");
	await expect(card(page, path)).toHaveAttribute("data-collapsed");
	await expect(card(page, path).getByTestId("viewed-toggle")).toBeChecked();
	await expect(treeFile(page, path)).toHaveAttribute("data-viewed");

	await card(page, path).getByTestId("viewed-toggle").uncheck();
	await expect(card(page, path)).not.toHaveAttribute("data-viewed");
	await expect(treeFile(page, path)).not.toHaveAttribute("data-viewed");
});

test("a double click on a file's header folds and unfolds it", async ({
	page,
}) => {
	await showAllFiles(page);
	const [path = ""] = await cardPaths(page);
	const target = card(page, path);
	await expect(target).toHaveAttribute("data-state", "ready", ENGINE);
	await target.getByTestId("collapse-file").click();
	await expect(target).toHaveAttribute("data-collapsed");

	await target.getByRole("heading").dblclick();

	await expect(target).not.toHaveAttribute("data-collapsed");
	await expect(target.getByTestId("stream-rows")).toBeVisible();

	await target.getByRole("heading").dblclick();

	await expect(target).toHaveAttribute("data-collapsed");
});

test("hide viewed, in the tree's menu, takes viewed files out of the tree", async ({
	page,
}) => {
	await showAllFiles(page);
	const [path = ""] = await cardPaths(page);
	await page.getByRole("button", { name: "File tree options" }).click();
	const hideViewed = page.getByRole("button", {
		name: "Hide viewed",
		exact: true,
	});
	await expect(hideViewed).toHaveAttribute("aria-pressed", "false");
	await hideViewed.click();
	await expect(hideViewed).toHaveAttribute("aria-pressed", "true");
	await page.keyboard.press("Escape");

	const target = card(page, path);
	await expect(target).toHaveAttribute("data-state", "ready", ENGINE);
	await markViewed(target);

	await expect(treeFile(page, path)).toHaveCount(0);
	await expect(target).toBeVisible();

	await target.getByTestId("viewed-toggle").uncheck();
	await expect(treeFile(page, path)).toBeVisible();
});

test("a file picked in the tree scrolls into view without leaving the comparison", async ({
	page,
}) => {
	await showAllFiles(page);
	const paths = await cardPaths(page);
	const middle = paths[Math.floor(paths.length / 2)] ?? "";
	const last = paths.at(-1) ?? "";

	await treeFile(page, middle).click();

	await expect(card(page, middle)).toBeInViewport();
	await expect(stream(page)).toHaveAttribute("data-current", middle);
	await expect(page).toHaveURL(EXPRESS);

	await treeFile(page, last).click();

	await expect(card(page, last)).toBeInViewport();
	await expect(page).toHaveURL(EXPRESS);
});

test("a click on a card's header selects its file in the tree until the stream scrolls on", async ({
	page,
}) => {
	await showAllFiles(page);
	const [first = "", second = "", third = ""] = await cardPaths(page);
	await card(page, first).getByTestId("collapse-file").click();
	await card(page, second).getByTestId("collapse-file").click();
	await expect(card(page, third)).toBeInViewport();

	await card(page, second).getByRole("heading").click();

	await expect(treeFile(page, second)).toHaveAttribute("aria-selected", "true");
	await expect(treeFile(page, first)).toHaveAttribute("aria-selected", "false");
	await expect(page).toHaveURL(EXPRESS);

	const beforeScroll = (await stream(page).getAttribute("data-current")) ?? "";
	await stream(page).evaluate((element) =>
		element.scrollTo(0, element.scrollHeight),
	);
	await expect(stream(page)).not.toHaveAttribute("data-current", beforeScroll);
	const scrolledTo = (await stream(page).getAttribute("data-current")) ?? "";
	await expect(treeFile(page, scrolledTo)).toHaveAttribute(
		"aria-selected",
		"true",
	);
	await expect(treeFile(page, second)).toHaveAttribute(
		"aria-selected",
		"false",
	);
});

test("an unchanged file picked in the tree opens on its own, every line unchanged", async ({
	page,
}) => {
	await page.addInitScript(
		(key) => localStorage.setItem(key, "false"),
		ONLY_MODIFIED.key,
	);
	await showAllFiles(page);
	const unchanged = page
		.getByRole("treeitem")
		.and(page.locator("[data-type='file'][data-status='unchanged']"))
		.first();
	const path = (await unchanged.getAttribute("data-path")) ?? "";

	await unchanged.click();

	await expect(page).toHaveURL(`${EXPRESS}/${path}`);
	const view = page.getByTestId("diff-view");
	await expect(view).toHaveAttribute("data-path", path, ENGINE);
	await expect(view.locator("tr[data-type='unchanged']").first()).toBeVisible();
	await expect(view.locator("tr[data-type='added']")).toHaveCount(0);
	await expect(view.locator("tr[data-type='removed']")).toHaveCount(0);
});

test("a card opens its file on its own", async ({ page }) => {
	await showAllFiles(page);
	const [path = ""] = await cardPaths(page);

	await card(page, path).getByTestId("open-file").click();

	await expect(page).toHaveURL(`${EXPRESS}/${path}`);
	await expect(page.getByTestId("diff-view")).toHaveAttribute(
		"data-path",
		path,
		ENGINE,
	);
});

test("v folds the file being read and stays on it", async ({ page }) => {
	await showAllFiles(page);
	const [first = ""] = await cardPaths(page);
	const target = card(page, first);
	await expect(target).toHaveAttribute("data-state", "ready", ENGINE);
	await stream(page).evaluate((element) => element.scrollBy(0, 600));
	await expect(stream(page)).toHaveAttribute("data-current", first);

	await page.keyboard.press("v");

	await expect(target).toHaveAttribute("data-collapsed");
	await expect(target).toBeInViewport();
	await expect(stream(page)).toHaveAttribute("data-current", first);
});

test("v marks the file selected in the tree over the one scrolled to", async ({
	page,
}) => {
	await showAllFiles(page);
	const [first = "", second = "", third = ""] = await cardPaths(page);
	await card(page, first).getByTestId("collapse-file").click();
	await card(page, second).getByTestId("collapse-file").click();
	await expect(card(page, third)).toBeInViewport();
	await card(page, second).getByRole("heading").click();
	await expect(treeFile(page, second)).toHaveAttribute("aria-selected", "true");
	await expect(stream(page)).not.toHaveAttribute("data-current", second);
	const scrolledTo = (await stream(page).getAttribute("data-current")) ?? "";

	await page.keyboard.press("v");

	await expect(card(page, second)).toHaveAttribute("data-viewed");
	await expect(card(page, scrolledTo)).not.toHaveAttribute("data-viewed");
});

test("n jumps to the next file not yet viewed", async ({ page }) => {
	await showAllFiles(page);
	const [first = "", second = "", third = "", fourth = ""] =
		await cardPaths(page);

	await expect(card(page, first)).toHaveAttribute(
		"data-state",
		"ready",
		ENGINE,
	);
	await markViewed(card(page, first));
	await expect(card(page, second)).toHaveAttribute(
		"data-state",
		"ready",
		ENGINE,
	);
	await markViewed(card(page, second));

	await page.keyboard.press("n");

	await expect(stream(page)).toHaveAttribute("data-current", third);
	await expect(card(page, third)).toBeInViewport();

	await page.keyboard.press("n");

	await expect(stream(page)).toHaveAttribute("data-current", fourth);
	await expect(card(page, fourth)).toBeInViewport();
});

test("the stream's scrollbar sits beside the cards and scrolls the stream", async ({
	page,
}) => {
	await showAllFiles(page);
	const scrollbar = page.getByTestId("diff-scrollbar");
	await expect(scrollbar).toHaveAttribute("data-shown", "true");

	const track = await scrollbar.boundingBox();
	const first = await cards(page).first().boundingBox();
	if (!track || !first) throw new Error("no scrollbar or card");
	expect(track.x).toBeGreaterThanOrEqual(first.x + first.width);

	await page.mouse.click(track.x + track.width / 2, track.y + track.height - 8);

	await expect
		.poll(() => stream(page).evaluate((element) => element.scrollTop))
		.toBeGreaterThan(0);
});

async function firstReadyCard(page: Page) {
	await showAllFiles(page);
	const [path = ""] = await cardPaths(page);
	const target = card(page, path);
	await expect(target).toHaveAttribute("data-state", "ready", ENGINE);
	return { path, target };
}

test("a double click on a control in a file's header leaves the file open", async ({
	page,
}) => {
	const { target } = await firstReadyCard(page);
	const header = target.locator("header");

	await header.getByTestId("collapse-file").dblclick();
	await expect(target).not.toHaveAttribute("data-collapsed");

	await header.getByRole("button", { name: "Expand all lines" }).dblclick();
	await expect(target).not.toHaveAttribute("data-collapsed");

	await header.getByTestId("viewed-toggle").dblclick();
	await expect(header.getByTestId("viewed-toggle")).not.toBeChecked();
	await expect(target).not.toHaveAttribute("data-collapsed");
	await expect(target.getByTestId("stream-rows")).toBeVisible();
});

test("expanding every line of a folded file leaves it folded", async ({
	page,
}) => {
	const { target } = await firstReadyCard(page);
	await target.getByTestId("collapse-file").click();
	await expect(target).toHaveAttribute("data-collapsed");

	await target.getByRole("button", { name: "Expand all lines" }).click();

	await expect(
		target.getByRole("button", { name: "Fold all lines" }),
	).toHaveAttribute("aria-pressed", "true");
	await expect(target).toHaveAttribute("data-collapsed");
	await expect(target.getByTestId("stream-rows")).toHaveCount(0);
});

test("the viewed toggle shows its V key and answers the space bar", async ({
	page,
}) => {
	const { target } = await firstReadyCard(page);
	const viewed = target.getByTestId("viewed-toggle");

	await expect(viewed).toHaveText("ViewedV");
	await expect(viewed.locator("kbd")).toHaveText("V");
	await expect(viewed).toHaveAttribute("aria-keyshortcuts", "V");

	await viewed.focus();
	await page.keyboard.press("Space");

	await expect(viewed).toBeChecked();
	await expect(target).toHaveAttribute("data-collapsed");

	await page.keyboard.press("Space");

	await expect(viewed).not.toBeChecked();
	await expect(target).not.toHaveAttribute("data-collapsed");
});

test("ticking viewed folds the file being read and stays on it", async ({
	page,
}) => {
	const { path, target } = await firstReadyCard(page);
	await stream(page).evaluate((element) => element.scrollBy(0, 600));
	await expect(stream(page)).toHaveAttribute("data-current", path);

	await markViewed(target);

	await expect(target).toHaveAttribute("data-collapsed");
	await expect(target).toBeInViewport();
	await expect(stream(page)).toHaveAttribute("data-current", path);
});

test("cards open their file but have nothing to close", async ({ page }) => {
	await showAllFiles(page);

	await expect(stream(page).getByTestId("open-file")).toHaveCount(
		CHANGED_FILES,
	);
	await expect(stream(page).getByTestId("close-file")).toHaveCount(0);
});

test("a card's header is as tall as the toolbar, which counts no differences", async ({
	page,
}) => {
	await showAllFiles(page);
	const toolbar = page.getByTestId("diff-toolbar");

	const headerBox = await cards(page).first().locator("header").boundingBox();
	const toolbarBox = await toolbar.boundingBox();
	expect(headerBox?.height).toBe(toolbarBox?.height);
	await expect(page.getByTestId("difference-count")).toHaveCount(0);
	await expect(toolbar.getByRole("button", { name: "Expand all" })).toHaveCount(
		0,
	);
	await expect(toolbar.getByRole("button", { name: "Close file" })).toHaveCount(
		0,
	);
});

test("a double click on a file's header leaves nothing selected", async ({
	page,
}) => {
	const { target } = await firstReadyCard(page);

	await target.getByRole("heading").dblclick();

	await expect(target).toHaveAttribute("data-collapsed");
	expect(await page.evaluate(() => String(window.getSelection()))).toBe("");
});

test("an open card's header draws a rule above its rows, a folded one none", async ({
	page,
}) => {
	const { target } = await firstReadyCard(page);
	const header = target.locator("header");
	await expect(header).toHaveCSS("border-bottom-width", "1px");

	await target.getByTestId("collapse-file").click();

	await expect(header).toHaveCSS("border-bottom-width", "0px");
});

test("the stream's scrollbar only moves forward while the reader scrolls down", async ({
	page,
}) => {
	await showRustixStream(page);

	const samples = await scrollToTheEnd(page);

	expect(backwardMoves(samples.map((it) => it.thumbTop))).toEqual([]);
});

test("the stream keeps its height while the reader scrolls past wrapped lines", async ({
	page,
}) => {
	await page.setViewportSize(NARROW_VIEWPORT);
	await showRustixStream(page);

	const heights = (await scrollToTheEnd(page)).map((it) => it.height);
	const first = heights[0] ?? 0;
	const drift = Math.max(...heights.map((height) => Math.abs(height - first)));

	expect(drift / first).toBeLessThanOrEqual(HEIGHT_DRIFT_TOLERANCE);
});

async function showRustixStream(page: Page) {
	await page.goto(RUSTIX);
	await ready(page);
	await page.getByTestId("layout-all").click();
	await expect(cards(page).first()).toHaveAttribute(
		"data-state",
		"ready",
		ENGINE,
	);
	await expect(stream(page).locator("[data-state='loading']")).toHaveCount(
		0,
		ENGINE,
	);
}

interface StreamSample {
	thumbTop: number;
	height: number;
}

function backwardMoves(thumbTops: readonly number[]): string[] {
	return thumbTops.flatMap((top, step) => {
		const before = thumbTops[step - 1] ?? top;
		return top < before - THUMB_TOLERANCE_PX ? [`${before} → ${top}`] : [];
	});
}

async function scrollToTheEnd(page: Page): Promise<StreamSample[]> {
	const thumb = page.getByTestId("diff-scrollbar-thumb");
	const samples: StreamSample[] = [];
	await stream(page).hover();

	for (let step = 0; step < MAX_WHEEL_STEPS; step++) {
		await page.mouse.wheel(0, WHEEL_STEP_PX);
		await page.waitForTimeout(WHEEL_PAUSE_MS);
		samples.push({
			thumbTop: await thumb.evaluate(
				(element) => element.getBoundingClientRect().top,
			),
			height: await stream(page).evaluate((element) => element.scrollHeight),
		});
		if (await isAtTheEnd(page)) return samples;
	}

	throw new Error(`the stream did not end within ${MAX_WHEEL_STEPS} steps`);
}

function isAtTheEnd(page: Page): Promise<boolean> {
	return stream(page).evaluate(
		(element) =>
			element.scrollTop + element.clientHeight >= element.scrollHeight - 1,
	);
}
