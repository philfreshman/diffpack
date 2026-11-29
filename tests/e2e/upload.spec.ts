import { expect, type Page, test } from "@playwright/test";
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

async function pickBoth(
	page: Page,
	from: typeof FROM,
	to: typeof TO,
): Promise<void> {
	await page.goto("/upload");
	await page.getByLabel("From", { exact: true }).setInputFiles(from);
	await page.getByLabel("To", { exact: true }).setInputFiles(to);
}

test("is reached from the landing page", async ({ page }) => {
	await page.goto("/");

	await page.getByTestId("upload-tile").click();

	await expect(page).toHaveURL(/\/upload$/);
	await expect(page.getByTestId("upload-form")).toBeVisible();
});

test("compares two uploaded archives as a tree, and shows a file's diff", async ({
	page,
}) => {
	await pickBoth(page, FROM, TO);
	await page.getByRole("button", { name: "Compare" }).click();

	await expect(page.getByTestId("workspace")).toHaveAttribute(
		"data-state",
		"ready",
		ENGINE,
	);
	await expect(page.getByTestId("upload-names")).toContainText(FROM.name);
	await expect(page.getByTestId("upload-names")).toContainText(TO.name);
	await expect(page.getByTestId("diff-summary")).toBeVisible();
	await expect(row(page, "index.js")).toBeVisible();
	await expect(row(page, "added.js")).toBeVisible();

	await row(page, "index.js").click();

	await expect(lines(page, "removed").first()).toContainText("let one;");
	await expect(lines(page, "added").first()).toContainText("let two;");
	await expect(page).toHaveURL(/\/upload$/);
});

test("shows why a file that is not an archive cannot be compared, and keeps the pickers", async ({
	page,
}) => {
	await pickBoth(page, NOT_AN_ARCHIVE, TO);
	await page.getByRole("button", { name: "Compare" }).click();

	await expect(page.getByTestId("upload-error")).toContainText(
		`Couldn't read the "from" archive`,
		ENGINE,
	);
	await expect(page.getByTestId("archive-drop-from")).toContainText(
		NOT_AN_ARCHIVE.name,
	);
	await expect(page.getByTestId("workspace")).toHaveCount(0);
});

test("starts again from empty pickers after a reload", async ({ page }) => {
	await pickBoth(page, FROM, TO);
	await page.getByRole("button", { name: "Compare" }).click();
	await expect(page.getByTestId("workspace")).toHaveAttribute(
		"data-state",
		"ready",
		ENGINE,
	);

	await page.reload();

	await expect(page.getByTestId("upload-form")).toBeVisible();
	await expect(page.getByRole("button", { name: "Compare" })).toBeDisabled();
});

test("goes back to the pickers, files still chosen, to change them", async ({
	page,
}) => {
	await pickBoth(page, FROM, TO);
	await page.getByRole("button", { name: "Compare" }).click();
	await expect(page.getByTestId("workspace")).toHaveAttribute(
		"data-state",
		"ready",
		ENGINE,
	);

	await page.getByRole("button", { name: "Change files" }).click();

	await expect(page.getByTestId("archive-drop-to")).toContainText(TO.name);
	await expect(page.getByRole("button", { name: "Compare" })).toBeEnabled();
});
