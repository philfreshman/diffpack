import { describe, expect, test } from "vite-plus/test";
import { isTestEntry, isTestFile } from "#/lib/files/testFiles.ts";

describe("isTestFile, by the folder a file is in", () => {
	test.each([
		"tests/parse.rs",
		"crate/tests/common/mod.rs",
		"test/index.js",
		"src/__tests__/button.tsx",
		"spec/model_spec.rb",
		"internal/testdata/golden.json",
		"Tests/Request/RequestTest.php",
		"package/test/fixtures/data.json",
	])("%s is a test file", (path) => {
		expect(isTestFile(path)).toBe(true);
	});

	test.each([
		"latest/index.js",
		"contest/rules.rs",
		"attestation/verify.go",
		"testing/helpers.go",
		"src/tests_util.rs",
		"benches/parse.rs",
		"examples/basic.rs",
		"fixtures/data.json",
	])("%s is not", (path) => {
		expect(isTestFile(path)).toBe(false);
	});

	test("a file named after a test folder is not inside one", () => {
		expect(isTestFile("test")).toBe(false);
		expect(isTestFile("lib/spec")).toBe(false);
	});
});

describe("isTestFile, by the name of the file", () => {
	test.each([
		"handler_test.go",
		"cmd/server/main_test.go",
		"test_parser.py",
		"pkg/module/test_utils.py",
		"pkg/module/parser_test.py",
		"conftest.py",
		"pkg/tests.py",
		"src/button.test.tsx",
		"lib/router.spec.js",
		"lib/router.test.mjs",
		"index.test-d.ts",
		"src/parser/tests.rs",
	])("%s is a test file", (path) => {
		expect(isTestFile(path)).toBe(true);
	});

	test.each([
		"contest.rs",
		"attestation.go",
		"latest.py",
		"testing.go",
		"src/test_helpers.rs",
		"protest.py",
		"README.test",
		"src/testbed.ts",
		"lib/test.config.json",
		"src/LatestTest.java",
		"go.test.mod",
	])("%s is not", (path) => {
		expect(isTestFile(path)).toBe(false);
	});
});

describe("isTestEntry", () => {
	test("is a file the engine found to be all test code, whatever its name", () => {
		expect(isTestEntry({ path: "src/naive.rs", testOnly: true })).toBe(true);
		expect(isTestEntry({ path: "src/naive.rs" })).toBe(false);
	});

	test("is still a file the path rule matches", () => {
		expect(isTestEntry({ path: "router_test.go" })).toBe(true);
	});
});
