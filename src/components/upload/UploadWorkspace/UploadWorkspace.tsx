import { FileStream } from "#/components/review/FileStream/FileStream.tsx";
import { TreePanel } from "#/components/tree/TreePanel/TreePanel.tsx";
import { Spinner } from "#/components/ui/Spinner/Spinner.tsx";
import { DiffSummary } from "#/components/workspace/DiffSummary/DiffSummary.tsx";
import { FailureNotice } from "#/components/workspace/FailureNotice/FailureNotice.tsx";
import { FilePane } from "#/components/workspace/FilePane/FilePane.tsx";
import type { ViewerSettings } from "#/components/workspace/useViewerSettings.ts";
import { ViewportCenter } from "#/components/workspace/ViewportCenter/ViewportCenter.tsx";
import {
	WorkspaceLayout,
	WorkspaceSection,
} from "#/components/workspace/WorkspaceLayout/WorkspaceLayout.tsx";
import { WorkspaceToolbar } from "#/components/workspace/WorkspaceToolbar/WorkspaceToolbar.tsx";
import type { DiffSessionState } from "#/lib/session/diffSession.ts";
import { uploadSession } from "#/lib/session/uploadSession.ts";
import type { ArchivePair } from "#/lib/worker/protocol.ts";
import { CustomHeader } from "../CustomHeader/CustomHeader.tsx";
import {
	type UploadWorkspaceState,
	useUploadWorkspace,
} from "./useUploadWorkspace.ts";
import styles from "./UploadWorkspace.module.css";

const UPLOAD_COMPARISON = "upload";

interface UploadWorkspaceProps {
	session: DiffSessionState;
	viewer: ViewerSettings;
	archives: ArchivePair<File> | null;
}

export function UploadWorkspace({
	session,
	viewer,
	archives,
}: UploadWorkspaceProps) {
	const workspace = useUploadWorkspace(session, viewer);
	const { files, review, reviewFilter } = workspace;

	return (
		<WorkspaceLayout
			data-state={session.status}
			data-file={session.file?.path ?? ""}
			header={<CustomHeader archives={archives} />}
			tree={
				<TreePanel
					tree={session.tree}
					comparison={UPLOAD_COMPARISON}
					selectedPath={files.selectedPath}
					onOpenFile={files.showFile}
					viewedPaths={review.viewed}
					hideTests={reviewFilter.hideTests}
				/>
			}
		>
			<WorkspaceSection>
				<WorkspaceToolbar {...workspace} />
				<UploadPane workspace={workspace} chosen={archives !== null} />
			</WorkspaceSection>
		</WorkspaceLayout>
	);
}

interface UploadPaneProps {
	workspace: UploadWorkspaceState;
	chosen: boolean;
}

function UploadPane({ workspace, chosen }: UploadPaneProps) {
	const { session, viewer, highlight, summary, files, review } = workspace;

	if (!chosen)
		return (
			<ViewportCenter>
				<p className={styles.prompt} data-testid="custom-prompt">
					Choose two archives to compare.
				</p>
			</ViewportCenter>
		);
	if (session.status === "error")
		return (
			<FailureNotice
				message={session.error}
				code={session.errorCode}
				testId="upload-error"
				centered
			/>
		);
	if (session.status !== "ready")
		return (
			<ViewportCenter>
				<Spinner label="Comparing the archives…" />
			</ViewportCenter>
		);
	if (summary && files.streaming)
		return (
			<FileStream
				comparison={session.key}
				streamRef={files.streamRef}
				files={workspace.changed}
				readFile={uploadSession.readFile}
				viewed={review.viewed}
				selectedPath={files.selectedPath}
				onViewedChange={review.setViewed}
				onCurrentFileChange={files.onCurrentFileChange}
				onOpenFile={uploadSession.openFile}
				onSelectFile={files.pickStreamFile}
				onSelectLine={workspace.selectStreamLine}
				split={viewer.split.value}
				hideTests={workspace.reviewFilter.hideTests.value}
				showSigns={viewer.signs.value}
				autohideScrollbar={viewer.autohide.value}
				highlightTheme={highlight.theme}
			/>
		);
	if (summary) return <DiffSummary summary={summary} />;
	return (
		<FilePane
			file={session.file}
			shown={workspace.shown}
			tree={session.tree}
			review={review}
			onClose={uploadSession.closeFile}
			highlight={highlight}
			showSigns={viewer.signs.value}
			autohideScrollbar={viewer.autohide.value}
			lineLink={workspace.lineLink}
		/>
	);
}
