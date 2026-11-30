import { useSelector } from "@tanstack/react-store";
import { useViewerSettings } from "#/components/workspace/useViewerSettings.ts";
import { customPicker } from "#/lib/upload/customPicker.ts";
import { UploadWorkspace } from "../UploadWorkspace/UploadWorkspace.tsx";
import { useUploadSession } from "./useUploadSession.ts";

export function UploadPage() {
	const viewer = useViewerSettings();
	const session = useUploadSession(
		viewer.whitespace.known ? viewer.whitespace.value : null,
	);
	const compared = useSelector(customPicker.store, (state) => state.compared);

	return (
		<UploadWorkspace session={session} viewer={viewer} archives={compared} />
	);
}
