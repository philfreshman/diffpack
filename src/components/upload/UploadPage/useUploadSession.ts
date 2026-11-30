import { useSelector } from "@tanstack/react-store";
import { useEffect } from "react";
import type { DiffSessionState } from "#/lib/session/diffSession.ts";
import { uploadSession } from "#/lib/session/uploadSession.ts";
import { customPicker } from "#/lib/upload/customPicker.ts";

export function useUploadSession(
	ignoreWhitespace: boolean | null,
): DiffSessionState {
	const state = useSelector(uploadSession.store, (it) => it);

	useEffect(() => {
		if (ignoreWhitespace !== null)
			uploadSession.answerWhitespace(ignoreWhitespace);
	}, [ignoreWhitespace]);

	useEffect(() => {
		if (!customPicker.store.state.compared) customPicker.open();
	}, []);

	return state;
}
