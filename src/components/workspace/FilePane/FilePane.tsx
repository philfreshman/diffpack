import type { ReactNode } from "react";
import { DiffView } from "#/components/diff/DiffView/DiffView.tsx";
import type { FileModelControls } from "#/components/diff/useFileModel.ts";
import type { HighlightThemeControls } from "#/components/diff/useHighlightTheme.ts";
import { useStateResetOn } from "#/components/lifecycle/useStateResetOn.ts";
import { FileHeader } from "#/components/review/FileHeader/FileHeader.tsx";
import type { ViewedFiles } from "#/components/review/useViewedFiles.ts";
import { Spinner } from "#/components/ui/Spinner/Spinner.tsx";
import { useKeyShortcut } from "#/components/ui/useKeyShortcut.ts";
import type { OpenFile } from "#/lib/session/diffSession.ts";
import { findFile } from "#/lib/session/tree.ts";
import type { DiffFileEntry } from "#/lib/worker/protocol.ts";
import { FailureNotice } from "../FailureNotice/FailureNotice.tsx";
import type { LineLink } from "../useLineLink.ts";

export interface FilePaneProps {
	file: OpenFile | null;
	shown: FileModelControls | null;
	tree: DiffFileEntry | null;
	review: ViewedFiles;
	onClose: () => void;
	highlight: HighlightThemeControls;
	showSigns: boolean;
	autohideScrollbar: boolean;
	lineLink: LineLink;
	notice?: (shown: FileModelControls) => ReactNode;
}

export function FilePane({
	file,
	shown,
	tree,
	review,
	onClose,
	highlight,
	showSigns,
	autohideScrollbar,
	lineLink,
	notice,
}: FilePaneProps) {
	return (
		<>
			{/* Only the first file: later ones keep the previous file blurred instead. */}
			{file?.status === "loading" && !shown && (
				<Spinner label={`Loading ${file.path}…`} />
			)}
			{file?.status === "error" && (
				<FailureNotice
					message={file.error}
					code={file.errorCode}
					resetsAt={file.resetsAt}
					testId="file-error"
					centered
				/>
			)}
			{shown && (
				<>
					{/* Keyed by path, so restoring scroll is a plain mount effect. */}
					<SingleFile
						shown={shown}
						key={shown.path}
						entry={findFile(tree, shown.path)}
						review={review}
						onClose={onClose}
						pending={file?.status === "loading"}
						showSigns={showSigns}
						autohideScrollbar={autohideScrollbar}
						lineLink={lineLink}
						highlightTheme={highlight.theme}
					/>
					{notice?.(shown)}
				</>
			)}
		</>
	);
}

interface SingleFileProps {
	shown: FileModelControls;
	entry: DiffFileEntry | undefined;
	review: ViewedFiles;
	onClose: () => void;
	pending: boolean;
	showSigns: boolean;
	autohideScrollbar: boolean;
	lineLink: LineLink;
	highlightTheme: string | null;
}

function SingleFile({
	shown,
	entry,
	review,
	onClose,
	pending,
	showSigns,
	autohideScrollbar,
	lineLink,
	highlightTheme,
}: SingleFileProps) {
	const viewed = review.viewed.has(shown.path);
	const [open, setOpen] = useStateResetOn(() => true, [shown.path]);
	useKeyShortcut("v", () => review.setViewed(shown.path, !viewed));

	return (
		<DiffView
			file={shown}
			header={
				entry && (
					<FileHeader
						entry={entry}
						expandAll={shown.rows.length > 0 ? shown.expandAll : null}
						onClose={onClose}
						onExpandAllChange={shown.setExpandAll}
						onOpenChange={setOpen}
						onViewedChange={(isViewed) =>
							review.setViewed(shown.path, isViewed)
						}
						open={open}
						viewed={viewed}
					/>
				)
			}
			folded={!open}
			pending={pending}
			showSigns={showSigns}
			autohideScrollbar={autohideScrollbar}
			anchor={lineLink.anchorIn(shown.path)}
			onSelectLine={lineLink.select}
			highlightTheme={highlightTheme}
		/>
	);
}
