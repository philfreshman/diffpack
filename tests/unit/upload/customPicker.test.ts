import { describe, expect, test } from "vite-plus/test";
import { createCustomPicker, customPicker } from "#/lib/upload/customPicker.ts";
import type { ArchivePair } from "#/lib/worker/protocol.ts";

const FROM = new File(["from"], "app-1.0.0.tgz");
const TO = new File(["to"], "app-1.1.0.tgz");
const OTHER = new File(["other"], "app-2.0.0.tgz");

function oversized(name: string): File {
	const file = new File([""], name);
	Object.defineProperty(file, "size", { value: 101 * 1024 * 1024 });
	return file;
}

function stubSession() {
	const compared: ArchivePair<File>[] = [];

	return {
		compared,
		session: {
			compare: (archives: ArchivePair<File>) => compared.push(archives),
		},
	};
}

function pickedBoth() {
	const stub = stubSession();
	const picker = createCustomPicker(stub.session);
	picker.open();
	picker.pick("from", FROM);
	picker.pick("to", TO);

	return { ...stub, picker };
}

describe("customPicker", () => {
	test("starts closed, with nothing picked or compared", () => {
		const { store } = createCustomPicker(stubSession().session);

		expect(store.state).toEqual({
			open: false,
			picked: { from: null, to: null },
			compared: null,
		});
	});

	test("keeps each side's pick", () => {
		const { picker } = pickedBoth();

		expect(picker.store.state.picked).toEqual({ from: FROM, to: TO });
	});

	test("closes, keeping what was picked", () => {
		const { picker } = pickedBoth();

		picker.close();

		expect(picker.store.state.open).toBe(false);
		expect(picker.store.state.picked).toEqual({ from: FROM, to: TO });
	});

	test("compares both picks, then closes and remembers them", () => {
		const { picker, compared } = pickedBoth();

		expect(picker.compare()).toBe(true);

		expect(compared).toEqual([{ from: FROM, to: TO }]);
		expect(picker.store.state.open).toBe(false);
		expect(picker.store.state.compared).toEqual({ from: FROM, to: TO });
	});

	test("refuses to compare with a side missing", () => {
		const stub = stubSession();
		const picker = createCustomPicker(stub.session);
		picker.pick("from", FROM);

		expect(picker.compare()).toBe(false);
		expect(stub.compared).toEqual([]);
		expect(picker.store.state.compared).toBeNull();
	});

	test("refuses to compare an archive over the size limit", () => {
		const stub = stubSession();
		const picker = createCustomPicker(stub.session);
		picker.pick("from", FROM);
		picker.pick("to", oversized("huge.tgz"));

		expect(picker.compare()).toBe(false);
		expect(stub.compared).toEqual([]);
	});

	test("reopens on the compared pair, dropping a change that was never compared", () => {
		const { picker } = pickedBoth();
		picker.compare();
		picker.open();
		picker.pick("to", OTHER);
		picker.close();

		picker.open();

		expect(picker.store.state.picked).toEqual({ from: FROM, to: TO });
	});
});

describe("the app's custom picker", () => {
	test("starts closed", () => {
		expect(customPicker.store.state.open).toBe(false);
	});
});
