import { Store } from "@tanstack/react-store";
import { uploadSession } from "#/lib/session/uploadSession.ts";
import type { ArchivePair, ArchiveSide } from "#/lib/worker/protocol.ts";
import {
	comparableArchives,
	NOTHING_PICKED,
	type PickedArchives,
} from "./pickedArchives.ts";

interface CustomPickerState {
	open: boolean;
	picked: PickedArchives;
	compared: ArchivePair<File> | null;
}

interface ArchiveComparer {
	compare(archives: ArchivePair<File>): void;
}

const CLOSED_AND_EMPTY: CustomPickerState = {
	open: false,
	picked: NOTHING_PICKED,
	compared: null,
};

export function createCustomPicker(session: ArchiveComparer) {
	const store = new Store<CustomPickerState>(CLOSED_AND_EMPTY);

	function open(): void {
		store.setState((state) => ({
			...state,
			open: true,
			picked: state.compared ?? state.picked,
		}));
	}

	function close(): void {
		store.setState((state) => ({ ...state, open: false }));
	}

	function pick(side: ArchiveSide, file: File): void {
		store.setState((state) => ({
			...state,
			picked: { ...state.picked, [side]: file },
		}));
	}

	function compare(): boolean {
		const archives = comparableArchives(store.state.picked);
		if (!archives) return false;

		store.setState((state) => ({ ...state, open: false, compared: archives }));
		session.compare(archives);
		return true;
	}

	return { store, open, close, pick, compare };
}

export const customPicker = createCustomPicker(uploadSession);
