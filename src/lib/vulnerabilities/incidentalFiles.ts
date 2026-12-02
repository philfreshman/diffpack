import { isTestFile } from "#/lib/files/testFiles.ts";

const PATH_SEPARATOR = "/";

const MANIFEST_NAMES = new Set([
	"package.json",
	"package-lock.json",
	"npm-shrinkwrap.json",
	"yarn.lock",
	"pnpm-lock.yaml",
	"bun.lock",
	"bun.lockb",
	"Cargo.toml",
	"Cargo.lock",
	"go.mod",
	"go.sum",
	"composer.json",
	"composer.lock",
	"pyproject.toml",
	"setup.py",
	"setup.cfg",
	"Pipfile",
	"Pipfile.lock",
	"poetry.lock",
]);

const REQUIREMENTS_NAME = /^requirements.*\.txt$/i;
const DOCUMENT_NAME = /\.(?:md|rst|txt)$/i;
const RELEASE_NOTES_NAME = /^(?:CHANGELOG|HISTORY|NEWS)/i;

function isManifest(name: string): boolean {
	return MANIFEST_NAMES.has(name) || REQUIREMENTS_NAME.test(name);
}

function isDocumentation(name: string): boolean {
	return DOCUMENT_NAME.test(name) || RELEASE_NOTES_NAME.test(name);
}

export function isIncidentalFile(path: string): boolean {
	const name = path.split(PATH_SEPARATOR).pop() ?? "";
	return isManifest(name) || isDocumentation(name) || isTestFile(path);
}
