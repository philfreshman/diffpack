const TEST_FOLDERS: ReadonlySet<string> = new Set([
	"tests",
	"test",
	"__tests__",
	"spec",
	"testdata",
]);

const TEST_FILE_NAMES: ReadonlySet<string> = new Set([
	"conftest.py",
	"tests.py",
	"tests.rs",
]);

const GO_TEST_SUFFIX = "_test.go";
const PYTHON_TEST_PREFIX = "test_";
const PYTHON_TEST_SUFFIX = "_test.py";
const PYTHON_EXTENSION = ".py";
const SCRIPT_TEST_SUFFIX = /\.(test|spec|test-d)\.[cm]?[jt]sx?$/;

export interface JudgedFile {
	path: string;
	testOnly?: boolean | undefined;
}

export function isTestEntry({ path, testOnly }: JudgedFile): boolean {
	return testOnly === true || isTestFile(path);
}

export function isTestFile(path: string): boolean {
	const segments = path.split("/");
	const name = segments.pop() ?? "";

	return isInTestFolder(segments) || hasTestFileName(name);
}

function isInTestFolder(folders: readonly string[]): boolean {
	return folders.some((folder) => TEST_FOLDERS.has(folder.toLowerCase()));
}

function hasTestFileName(name: string): boolean {
	return (
		TEST_FILE_NAMES.has(name) ||
		name.endsWith(GO_TEST_SUFFIX) ||
		isPythonTestModule(name) ||
		SCRIPT_TEST_SUFFIX.test(name)
	);
}

function isPythonTestModule(name: string): boolean {
	return (
		(name.startsWith(PYTHON_TEST_PREFIX) && name.endsWith(PYTHON_EXTENSION)) ||
		name.endsWith(PYTHON_TEST_SUFFIX)
	);
}
