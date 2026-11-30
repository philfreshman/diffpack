import { expect, test } from "@playwright/test";

test("offers every registry diffpack supports", async ({ page }) => {
	await page.goto("/");

	const tiles = page.getByTestId("registry-tile");

	await expect(tiles).toHaveCount(5);
	await expect(tiles).toHaveText([
		/npm/,
		/crates\.io/,
		/Go/,
		/PyPI/,
		/Packagist/,
	]);
});

test("says what each registry is for, and offers it as one link", async ({
	page,
}) => {
	await page.goto("/");

	const npm = page.getByRole("link", { name: /npm/ });

	await expect(npm).toHaveAttribute("href", "/npm");
	await expect(npm).toContainText("JavaScript & TypeScript packages");
});

test("opens a registry from its tile", async ({ page }) => {
	await page.goto("/");

	await page
		.getByTestId("registry-tile")
		.filter({ hasText: "crates.io" })
		.click();

	await expect(page).toHaveURL(/\/crates$/);
	await expect(page).toHaveTitle(
		"Compare crates.io package versions | diffpack",
	);
});

test("names every registry in the keywords search engines read", async ({
	request,
}) => {
	const html = await (await request.get("/npm")).text();

	for (const keyword of ["go", "packagist", "composer", "php"]) {
		expect(html).toMatch(
			new RegExp(`name="keywords" content="[^"]*\\b${keyword}\\b`),
		);
	}
});

test("points at the repository from the footer", async ({ page }) => {
	await page.goto("/");

	const repo = page.getByRole("link", { name: "diffpack on GitHub" });

	await expect(repo).toHaveAttribute(
		"href",
		"https://github.com/philfreshman/diffpack",
	);
	await expect(repo).toHaveAttribute("rel", "noopener noreferrer");
});

test("describes itself for anything that links to it", async ({ request }) => {
	const html = await (await request.get("/")).text();

	expect(html).toContain(
		"<title>diffpack: compare npm, crates.io, Go, PyPI and Packagist versions</title>",
	);
	expect(html).toContain('<link rel="canonical" href="https://diffpack.io/"/>');
	expect(html).toContain('<script type="application/ld+json">');
	expect(html).toContain('"@type":"WebSite","name":"diffpack"');
	expect(html).toContain(
		'content="Compare package versions across ecosystems. Source-aware dependency review for npm, crates.io, Go, PyPI and Packagist."',
	);
});

test("shares the site-wide description, naming every registry", async ({
	request,
}) => {
	const html = await (await request.get("/")).text();
	const shared =
		"Compare package versions across ecosystems. Clean. Fast. Source-aware dependency review tool for npm, crates.io, Go, PyPI and Packagist.";

	expect(html).toContain(`property="og:description" content="${shared}"`);
	expect(html).toContain(`property="twitter:description" content="${shared}"`);
});

test("compares a sample straight from the landing page, with no transition", async ({
	page,
}) => {
	await page.goto("/");
	await expect(
		page.getByTestId("compare-bar").locator("[data-ready]").first(),
	).toBeAttached();

	await page.getByRole("button", { name: /react 18\.3\.1 → 19\.0\.0/ }).click();
	await expect(page.getByRole("combobox", { name: "From" })).toHaveValue(
		"18.3.1",
	);
	await expect(page.getByRole("combobox", { name: "To" })).toHaveValue(
		"19.0.0",
	);

	await page.getByTestId("compare-button").click();

	await expect(page).toHaveURL(/\/npm\/react\/18\.3\.1\/19\.0\.0$/);
	await expect(
		page.getByRole("combobox", { name: "From", exact: true }),
	).toHaveValue("18.3.1");
	expect(
		await page.evaluate(() => document.activeViewTransition ?? null),
	).toBeNull();
});

test("compares a package picked from the search list, with versions picked from theirs", async ({
	page,
}) => {
	await page.goto("/");
	await expect(
		page.getByTestId("compare-bar").locator("[data-ready]").first(),
	).toBeAttached();

	await page.getByRole("combobox", { name: "Package name" }).fill("is-number");
	await page
		.getByRole("option")
		.filter({ has: page.getByText("is-number", { exact: true }) })
		.click();

	const from = page.getByRole("combobox", { name: "From" });
	const to = page.getByRole("combobox", { name: "To" });
	await expect(from).toBeEnabled();

	await from.click();
	await page.getByRole("option", { name: "6.0.0", exact: true }).click();
	await to.click();
	await page.getByRole("option", { name: "7.0.0", exact: true }).click();

	await expect(from).toHaveValue("6.0.0");
	await expect(to).toHaveValue("7.0.0");

	await page.getByTestId("compare-button").click();

	await expect(page).toHaveURL(/\/npm\/is-number\/6\.0\.0\/7\.0\.0$/);
});

test("shows each sample's registry in the rolling picker, even after it was scrolled", async ({
	page,
}) => {
	await page.goto("/");
	const roller = page.getByTestId("registry-roller");
	await expect(
		page.getByTestId("compare-bar").locator("[data-ready]").first(),
	).toBeAttached();

	const samples = [
		["serde", "crates.io"],
		["requests", "PyPI"],
		["golang.org/x/net", "Go"],
		["laravel/framework", "Packagist"],
		["react", "npm"],
	] as const;

	for (const [name, registry] of samples) {
		await roller.evaluate((window) => {
			window.scrollTop = window.scrollHeight;
		});
		await page.getByRole("button", { name: new RegExp(`^${name} `) }).click();

		await expect
			.poll(() =>
				roller.evaluate((window) => {
					const middle = window.getBoundingClientRect();
					const centre = middle.top + middle.height / 2;
					return [...(window.firstElementChild?.children ?? [])]
						.find((face) => {
							const box = face.getBoundingClientRect();
							return box.top <= centre && box.bottom > centre;
						})
						?.textContent?.trim();
				}),
			)
			.toBe(registry);
	}
});
