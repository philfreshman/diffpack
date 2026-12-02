import { expect, type Page, test } from "@playwright/test";
import { FILE_LAYOUT, ONLY_MODIFIED } from "#/lib/storage/settings.ts";
import { tarball } from "./tarball.ts";

const ENGINE = { timeout: 30_000 };

const FROM = {
	name: "made-up-1.0.0.tgz",
	mimeType: "application/gzip",
	buffer: tarball({
		"README.md": "same\n",
		"index.js": "let one;\nexport default one;\n",
	}),
};

const TO = {
	name: "made-up-2.0.0.tgz",
	mimeType: "application/gzip",
	buffer: tarball({
		"README.md": "same\n",
		"index.js": "let two;\nexport default two;\n",
		"added.js": "export const added = true;\n",
	}),
};

const NOT_AN_ARCHIVE = {
	name: "notes.txt",
	mimeType: "text/plain",
	buffer: Buffer.from("just some text\n"),
};

const row = (page: Page, name: string) =>
	page.getByRole("treeitem").filter({ hasText: name });

const lines = (page: Page, type: string) =>
	page.getByTestId("diff-view").locator(`tr[data-type="${type}"]`);

const dialog = (page: Page) => page.getByTestId("custom-dialog");

async function pickBoth(
	page: Page,
	from: typeof FROM,
	to: typeof TO,
): Promise<void> {
	await page.goto("/");
	await page.getByTestId("custom-tile").click();
	await dialog(page).getByLabel("From", { exact: true }).setInputFiles(from);
	await dialog(page).getByLabel("To", { exact: true }).setInputFiles(to);
}

async function compareBoth(page: Page): Promise<void> {
	await pickBoth(page, FROM, TO);
	await dialog(page).getByRole("button", { name: "Compare" }).click();
	await expect(page.getByTestId("workspace")).toHaveAttribute(
		"data-state",
		"ready",
		ENGINE,
	);
	await expect(dialog(page)).toHaveCount(0);
}

test("opens from the landing page's Your own tile, staying on the page", async ({
	page,
}) => {
	await page.goto("/");

	await page.getByTestId("custom-tile").click();

	await expect(dialog(page)).toBeVisible();
	await expect(page).toHaveURL(/\/$/);
});

test("opens from the registry switcher, staying on the page", async ({
	page,
}) => {
	await page.goto("/npm");

	await page.getByRole("button", { name: /Switch registry/ }).click();
	await page.getByRole("menuitem", { name: "Your own" }).click();

	await expect(dialog(page)).toBeVisible();
	await expect(page).toHaveURL(/\/npm$/);
});

test("compares two archives at /custom, under a registry-style header", async ({
	page,
}) => {
	await compareBoth(page);

	await expect(page).toHaveURL(/\/custom$/);
	await expect(
		page.getByRole("button", { name: "Registry: Your own. Switch registry" }),
	).toBeVisible();
	await expect(
		page.getByRole("combobox", { name: "Package Name" }),
	).toBeDisabled();
	await expect(
		page.getByRole("combobox", { name: "Package Name" }),
	).toHaveValue("");
	await expect(page.getByTestId("custom-archive-from")).toHaveText(FROM.name);
	await expect(page.getByTestId("custom-archive-to")).toHaveText(TO.name);
	await expect(page.getByText("From Package", { exact: true })).toBeVisible();
	await expect(page.getByText("To Package", { exact: true })).toBeVisible();
	await expect(page.getByTestId("diff-summary")).toBeVisible();
	await expect(row(page, "index.js")).toBeVisible();
	await expect(row(page, "added.js")).toBeVisible();

	await row(page, "index.js").click();

	await expect(lines(page, "removed").first()).toContainText("let one;");
	await expect(lines(page, "added").first()).toContainText("let two;");
	await expect(page).toHaveURL(/\/custom$/);
});

test("opens an unchanged file from the tree while showing all files", async ({
	page,
}) => {
	await page.addInitScript(
		({ layout, onlyModified }) => {
			localStorage.setItem(layout, "all");
			localStorage.setItem(onlyModified, "false");
		},
		{ layout: FILE_LAYOUT.key, onlyModified: ONLY_MODIFIED.key },
	);
	await compareBoth(page);
	await expect(page.getByTestId("file-stream")).toBeVisible();

	await row(page, "README.md").click();

	await expect(page.getByTestId("diff-view")).toHaveAttribute(
		"data-path",
		"README.md",
		ENGINE,
	);
	await expect(lines(page, "unchanged").first()).toContainText("same");
	await expect(page).toHaveURL(/\/custom$/);
});

test("shows why a file that is not an archive cannot be compared, and keeps the pickers", async ({
	page,
}) => {
	await pickBoth(page, NOT_AN_ARCHIVE, TO);
	await dialog(page).getByRole("button", { name: "Compare" }).click();

	await expect(page.getByTestId("upload-error")).toContainText(
		`Couldn't read the "from" archive`,
		ENGINE,
	);

	await page.getByTestId("custom-archive-from").click();

	await expect(page.getByTestId("archive-drop-from")).toContainText(
		NOT_AN_ARCHIVE.name,
	);
});

test("opens the dialog with empty pickers after a reload", async ({ page }) => {
	await compareBoth(page);

	await page.reload();

	await expect(dialog(page)).toBeVisible();
	await expect(
		dialog(page).getByRole("button", { name: "Compare" }),
	).toBeDisabled();
	await expect(page.getByTestId("custom-prompt")).toBeAttached();
});

test("reopens the dialog from the header's Compare, files still chosen", async ({
	page,
}) => {
	await compareBoth(page);

	await page
		.getByTestId("workspace")
		.getByRole("button", { name: "Compare" })
		.click();

	await expect(page.getByTestId("archive-drop-to")).toContainText(TO.name);
	await expect(
		dialog(page).getByRole("button", { name: "Compare" }),
	).toBeEnabled();
});
