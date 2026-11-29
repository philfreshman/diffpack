import { useState } from "react";
import { useViewerSettings } from "#/components/workspace/useViewerSettings.ts";
import type { DiffSessionState } from "#/lib/session/diffSession.ts";
import { uploadSession } from "#/lib/session/uploadSession.ts";
import {
	comparableArchives,
	NOTHING_PICKED,
	type PickedArchives,
} from "#/lib/upload/pickedArchives.ts";
import type { ArchiveSide } from "#/lib/worker/protocol.ts";
import { UploadForm } from "../UploadForm/UploadForm.tsx";
import { UploadWorkspace } from "../UploadWorkspace/UploadWorkspace.tsx";
import { useUploadSession } from "./useUploadSession.ts";

export function UploadPage() {
	const viewer = useViewerSettings();
	const session = useUploadSession(
		viewer.whitespace.known ? viewer.whitespace.value : null,
	);
	const [picked, setPicked] = useState<PickedArchives>(NOTHING_PICKED);
	const archives = comparableArchives(picked);

	function pick(side: ArchiveSide, file: File) {
		setPicked((current) => ({ ...current, [side]: file }));
		if (session.status === "error") uploadSession.clear();
	}

	if (archives && isComparing(session))
		return (
			<UploadWorkspace session={session} viewer={viewer} archives={archives} />
		);

	return (
		<UploadForm
			picked={picked}
			canCompare={archives !== null}
			failure={failureOf(session)}
			onPick={pick}
			onCompare={() => {
				if (archives) uploadSession.compare(archives);
			}}
		/>
	);
}

function isComparing({ status }: DiffSessionState): boolean {
	return status === "loading" || status === "ready";
}

function failureOf(session: DiffSessionState) {
	if (session.status !== "error") return null;
	return { message: session.error, code: session.errorCode };
}
