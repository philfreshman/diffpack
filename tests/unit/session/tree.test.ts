import { describe, expect, test } from "vite-plus/test";
import {
	changedFiles,
	countChangedFiles,
	filesToReview,
	findFile,
	flattenFiles,
	summarizeTree,
} from "#/lib/session/tree.ts";
import type { DiffFileEntry } from "#/lib/worker/protocol.ts";

const TREE: DiffFileEntry = {
	path: "",
	type: "directory",
	status: "modified",
	children: [
		{
			path: "lib",
			type: "directory",
			status: "modified",
			children: [
				{ path: "lib/index.js", type: "file", status: "modified" },
				{
					path: "lib/router.js",
					oldPath: "lib/routes.js",
					type: "file",
					status: "renamed",
				},
			],
		},
		{ path: "package.json", type: "file", status: "modified" },
	],
};

describe("flattenFiles", () => {
	test("lists the leaves in tree order, without the directories", () => {
		expect(flattenFiles(TREE).map((entry) => entry.path)).toEqual([
			"lib/index.js",
			"lib/router.js",
			"package.json",
		]);
	});

	test("has nothing to list before a comparison has run", () => {
		expect(flattenFiles(null)).toEqual([]);
	});

	test("counts an empty directory as no files rather than crashing", () => {
		const empty: DiffFileEntry = {
			path: "",
			type: "directory",
			status: "unchanged",
		};

		expect(flattenFiles(empty)).toEqual([]);
	});
});

describe("findFile", () => {
	test("finds a file nested anywhere in the tree", () => {
		expect(findFile(TREE, "lib/index.js")?.status).toBe("modified");
	});

	test("carries the old path of a renamed file", () => {
		expect(findFile(TREE, "lib/router.js")?.oldPath).toBe("lib/routes.js");
	});

	test("does not find a directory", () => {
		expect(findFile(TREE, "lib")).toBeUndefined();
	});

	test("does not find a path this comparison has never had", () => {
		expect(findFile(TREE, "lib/gone.js")).toBeUndefined();
	});
});

describe("changedFiles", () => {
	const tree: DiffFileEntry = {
		path: "",
		type: "directory",
		status: "modified",
		children: [
			{ path: "README.md", type: "file", status: "unchanged" },
			{ path: "package.json", type: "file", status: "modified" },
			{
				path: "src",
				type: "directory",
				status: "modified",
				children: [{ path: "src/index.js", type: "file", status: "added" }],
			},
		],
	};

	test("lists the files that differ in tree order, and leaves out the rest", () => {
		expect(changedFiles(tree).map((entry) => entry.path)).toEqual([
			"package.json",
			"src/index.js",
		]);
	});

	test("a comparison with nothing in it lists nothing", () => {
		expect(changedFiles(null)).toEqual([]);
	});
});

describe("filesToReview", () => {
	const tree: DiffFileEntry = {
		path: "",
		type: "directory",
		status: "modified",
		children: [
			{ path: "go.mod", type: "file", status: "unchanged" },
			{ path: "router.go", type: "file", status: "modified" },
			{ path: "router_test.go", type: "file", status: "modified" },
			{
				path: "testdata",
				type: "directory",
				status: "added",
				children: [
					{ path: "testdata/routes.txt", type: "file", status: "added" },
				],
			},
		],
	};

	const pathsOf = (entries: DiffFileEntry[]) =>
		entries.map((entry) => entry.path);

	test("are the changed files, tests among them, when tests are shown", () => {
		expect(
			pathsOf(filesToReview(tree, { hideTests: false, openPath: "" })),
		).toEqual(["router.go", "router_test.go", "testdata/routes.txt"]);
	});

	test("leave the tests out when they are hidden", () => {
		expect(
			pathsOf(filesToReview(tree, { hideTests: true, openPath: "" })),
		).toEqual(["router.go"]);
	});

	test("leave out a file the engine found to be all test code", () => {
		const naive: DiffFileEntry = {
			path: "src/naive.rs",
			type: "file",
			status: "modified",
			testOnly: true,
		};

		expect(filesToReview(naive, { hideTests: true, openPath: "" })).toEqual([]);
	});

	test("keep a hidden test in its place while it is the open file", () => {
		expect(
			pathsOf(
				filesToReview(tree, { hideTests: true, openPath: "router_test.go" }),
			),
		).toEqual(["router.go", "router_test.go"]);
	});
});

describe("countChangedFiles", () => {
	const tree: DiffFileEntry = {
		path: "",
		type: "directory",
		status: "unchanged",
		children: [
			{
				path: "README.md",
				type: "file",
				status: "unchanged",
			},
			{
				path: "package.json",
				type: "file",
				status: "modified",
			},
			{
				path: "src",
				type: "directory",
				status: "modified",
				children: [
					{
						path: "src/index.js",
						type: "file",
						status: "added",
					},
				],
			},
		],
	};

	test("counts the files that differ, not the files there are", () => {
		expect(flattenFiles(tree)).toHaveLength(3);
		expect(countChangedFiles(tree)).toBe(2);
	});

	test("a comparison with nothing in it counts nothing", () => {
		expect(countChangedFiles(null)).toBe(0);
	});
});

describe("summarizeTree", () => {
	const tree: DiffFileEntry = {
		path: "",
		type: "directory",
		status: "modified",
		added: 99,
		removed: 99,
		children: [
			{ path: "README.md", type: "file", status: "unchanged" },
			{
				path: "package.json",
				type: "file",
				status: "modified",
				added: 2,
				removed: 1,
			},
			{
				path: "src",
				type: "directory",
				status: "modified",
				added: 99,
				children: [
					{ path: "src/index.js", type: "file", status: "added", added: 40 },
					{ path: "logo.png", type: "file", status: "removed" },
				],
			},
		],
	};

	test("adds up the lines of the files, not of the folders that hold them", () => {
		expect(summarizeTree(tree)).toEqual({
			fileCount: 4,
			changedCount: 3,
			addedLines: 42,
			removedLines: 1,
		});
	});

	test("a comparison with nothing in it sums to nothing", () => {
		expect(summarizeTree(null)).toEqual({
			fileCount: 0,
			changedCount: 0,
			addedLines: 0,
			removedLines: 0,
		});
	});
});
