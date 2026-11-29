import { FileStream } from "#/components/review/FileStream/FileStream.tsx";
import { TreePanel } from "#/components/tree/TreePanel/TreePanel.tsx";
import { Button } from "#/components/ui/Button/Button.tsx";
import { ArrowRightIcon } from "#/components/ui/icons.tsx";
import { Spinner } from "#/components/ui/Spinner/Spinner.tsx";
import { DiffSummary } from "#/components/workspace/DiffSummary/DiffSummary.tsx";
import { FilePane } from "#/components/workspace/FilePane/FilePane.tsx";
import type { ViewerSettings } from "#/components/workspace/useViewerSettings.ts";
import { ViewportCenter } from "#/components/workspace/ViewportCenter/ViewportCenter.tsx";
import { WorkspaceHeaderBar } from "#/components/workspace/WorkspaceHeader/WorkspaceHeader.tsx";
import {
	WorkspaceLayout,
	WorkspaceSection,
} from "#/components/workspace/WorkspaceLayout/WorkspaceLayout.tsx";
import { WorkspaceToolbar } from "#/components/workspace/WorkspaceToolbar/WorkspaceToolbar.tsx";
import type { DiffSessionState } from "#/lib/session/diffSession.ts";
import { uploadSession } from "#/lib/session/uploadSession.ts";
import type { ArchivePair } from "#/lib/worker/protocol.ts";
import {
	type UploadWorkspaceState,
	useUploadWorkspace,
} from "./useUploadWorkspace.ts";
import styles from "./UploadWorkspace.module.css";

const UPLOAD_COMPARISON = "upload";

interface UploadWorkspaceProps {
	session: DiffSessionState;
	viewer: ViewerSettings;
	archives: ArchivePair<File>;
}

export function UploadWorkspace({
	session,
	viewer,
	archives,
}: UploadWorkspaceProps) {
	const workspace = useUploadWorkspace(session, viewer);
	const { files, review } = workspace;

	return (
		<WorkspaceLayout
			data-state={session.status}
			data-file={session.file?.path ?? ""}
			header={<UploadHeader archives={archives} />}
			tree={
				<TreePanel
					tree={session.tree}
					comparison={UPLOAD_COMPARISON}
					selectedPath={files.selectedPath}
					onOpenFile={files.showFile}
					viewedPaths={review.viewed}
				/>
			}
		>
			<WorkspaceSection>
				<WorkspaceToolbar {...workspace} />
				<UploadPane workspace={workspace} />
			</WorkspaceSection>
		</WorkspaceLayout>
	);
}

function UploadHeader({ archives }: { archives: ArchivePair<File> }) {
	return (
		<WorkspaceHeaderBar>
			<p className={styles.names} data-testid="upload-names">
				<span className={styles.name} title={archives.from.name}>
					{archives.from.name}
				</span>
				<ArrowRightIcon
					className={styles.arrow}
					width="16"
					height="16"
					role="img"
					aria-hidden={false}
					aria-label="to"
				/>
				<span className={styles.name} title={archives.to.name}>
					{archives.to.name}
				</span>
			</p>
			<Button onClick={() => uploadSession.clear()}>Change files</Button>
		</WorkspaceHeaderBar>
	);
}

function UploadPane({ workspace }: { workspace: UploadWorkspaceState }) {
	const { session, viewer, highlight, summary, files, review } = workspace;

	if (session.status === "loading")
		return (
			<ViewportCenter>
				<Spinner label="Comparing the archives…" />
			</ViewportCenter>
		);
	if (summary && files.streaming)
		return (
			<FileStream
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
