import { expect, type Page, test } from "@playwright/test";

// Server-rendered, so these hold before any registry has answered.
const workspace = (page: Page) => page.getByTestId("workspace");

test("serves a deep link straight from its URL", async ({ page }) => {
	await page.goto("/npm/express/4.18.2/5.1.0/lib/router/index.js");

	await expect(workspace(page)).toHaveAttribute("data-package", "express");
	await expect(workspace(page)).toHaveAttribute("data-from", "4.18.2");
	await expect(workspace(page)).toHaveAttribute("data-to", "5.1.0");
	await expect(workspace(page)).toHaveAttribute(
		"data-file",
		"lib/router/index.js",
	);
});

test("keeps a Go module path whole", async ({ page }) => {
	await page.goto("/go/github.com/go-chi/chi/v5/v5.3.1/v5.3.2/tree.go");

	await expect(workspace(page)).toHaveAttribute(
		"data-package",
		"github.com/go-chi/chi/v5",
	);
	await expect(workspace(page)).toHaveAttribute("data-from", "v5.3.1");
	await expect(workspace(page)).toHaveAttribute("data-file", "tree.go");
});

test("opens a registry with nothing selected", async ({ page }) => {
	await page.goto("/crates");

	await expect(workspace(page)).toHaveAttribute("data-package", "");
	await expect(page).toHaveTitle(
		"Compare crates.io package versions | diffpack",
	);
});

test("introduces a registry in the HTML it serves", async ({ request }) => {
	const html = await (await request.get("/crates")).text();

	expect(html).toContain("Compare two versions of any crates.io package.");
});

test("titles the document after the comparison in the URL", async ({
	page,
}) => {
	await page.goto("/npm/@types/node/26.6.0/26.7.0");

	await expect(page).toHaveTitle("@types/node 26.6.0 → 26.7.0 | diffpack");
	await expect(workspace(page)).toHaveAttribute("data-package", "@types/node");
});

test("does not invent a registry that does not exist", async ({ page }) => {
	const response = await page.goto("/maven/guava/1.0/2.0");

	expect(response?.status()).toBe(404);
	await expect(page.getByTestId("not-found")).toBeVisible();
	await expect(page.getByTestId("not-found")).toContainText(
		"npm, crates.io, Go, PyPI and Packagist",
	);
	await expect(workspace(page)).toHaveCount(0);
});

test("answers a deep link fully rendered, before any JavaScript runs", async ({
	request,
}) => {
	const response = await request.get("/npm/express/4.18.2/5.1.0");
	const html = await response.text();

	expect(html).toContain("<title>express 4.18.2 → 5.1.0 | diffpack</title>");
	expect(html).toContain("Changes in express 4.18.2 → 5.1.0.");
	expect(html).toContain("express");
});

test("summarizes the comparison in the HTML it serves", async ({ request }) => {
	const html = await (await request.get("/npm/express/4.18.2/5.1.0")).text();

	expect(html).toContain(
		"Every file that changed between express 4.18.2 and 5.1.0: added, removed, renamed or edited files, with a diff for each.",
	);
});

test("points search engines from a file at its comparison", async ({
	request,
}) => {
	const comparison = "https://diffpack.io/npm/express/4.18.2/5.1.0";
	const response = await request.get("/npm/express/4.18.2/5.1.0/package.json");
	const html = await response.text();

	expect(html).toContain(`<link rel="canonical" href="${comparison}"/>`);
	expect(html).toContain(`property="og:url" content="${comparison}"`);
});

test("restores the previous comparison when the user goes back", async ({
	page,
}) => {
	await page.goto("/npm/express/4.18.2/5.1.0");
	await page.goto("/crates/serde/1.0.1/1.0.2/src/lib.rs");
	await expect(workspace(page)).toHaveAttribute("data-package", "serde");

	await page.goBack();

	await expect(workspace(page)).toHaveAttribute("data-package", "express");
	await expect(workspace(page)).toHaveAttribute("data-file", "");
});

test("404s a bare unknown registry too", async ({ page }) => {
	const response = await page.goto("/maven");

	expect(response?.status()).toBe(404);
	await expect(page.getByTestId("not-found")).toBeVisible();
});

test("the registry switcher moves between registries", async ({ page }) => {
	await page.goto("/npm");
	await expect(page.locator("[data-ready]").first()).toBeAttached();

	await expect(
		page.getByRole("link", { name: "diffpack home" }),
	).toHaveAttribute("href", "/");

	const switcher = page.getByRole("button", { name: /Switch registry/ });
	await expect(switcher).toHaveAccessibleName(/npm/);
	await switcher.click();
	await expect(page.getByRole("menuitem")).toHaveCount(6);
	await expect(page.getByRole("menuitem", { name: "Your own" })).toBeVisible();
	await expect(
		page.getByRole("menuitem", { name: "All registries" }),
	).toHaveCount(0);
	await page.getByRole("menuitem", { name: "crates.io" }).click();
	await expect(page).toHaveURL("/crates");
	await expect(switcher).toHaveAccessibleName(/crates\.io/);
});
