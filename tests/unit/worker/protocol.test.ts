import { describe, expect, test } from "vite-plus/test";
import {
	type Comparison,
	comparisonKey,
	type UploadComparison,
} from "#/lib/worker/protocol.ts";

const REGISTRY: Comparison = {
	registry: "npm",
	pkg: "left-pad",
	from: "1.0.0",
	to: "1.1.0",
	ignoreWhitespace: false,
};

const UPLOAD: UploadComparison = {
	upload: 1,
	from: new File(["from"], "left-pad-1.0.0.tgz"),
	to: new File(["to"], "left-pad-1.1.0.tgz"),
	ignoreWhitespace: false,
};

describe("comparisonKey", () => {
	test("is the same for the same registry comparison asked twice", () => {
		expect(comparisonKey({ ...REGISTRY })).toBe(comparisonKey(REGISTRY));
	});

	test("tells a whitespace-blind comparison from an exact one, of either kind", () => {
		expect(comparisonKey({ ...REGISTRY, ignoreWhitespace: true })).not.toBe(
			comparisonKey(REGISTRY),
		);
		expect(comparisonKey({ ...UPLOAD, ignoreWhitespace: true })).not.toBe(
			comparisonKey(UPLOAD),
		);
	});

	test("never makes an upload equal to a registry comparison whose fields spell it out", () => {
		const lookalike: Comparison = {
			registry: "upload",
			pkg: "1",
			from: "left-pad-1.0.0.tgz\n4",
			to: "left-pad-1.1.0.tgz\n2",
			ignoreWhitespace: false,
		};

		expect(comparisonKey(lookalike)).not.toBe(comparisonKey(UPLOAD));
	});

	test("tells two uploads of the same files apart by their upload number", () => {
		expect(comparisonKey({ ...UPLOAD, upload: 2 })).not.toBe(
			comparisonKey(UPLOAD),
		);
	});

	test("tells two uploads apart by their files' names and sizes", () => {
		const renamed = new File(["from"], "other.tgz");
		const resized = new File(["longer"], "left-pad-1.0.0.tgz");

		expect(comparisonKey({ ...UPLOAD, from: renamed })).not.toBe(
			comparisonKey(UPLOAD),
		);
		expect(comparisonKey({ ...UPLOAD, from: resized })).not.toBe(
			comparisonKey(UPLOAD),
		);
	});
});
