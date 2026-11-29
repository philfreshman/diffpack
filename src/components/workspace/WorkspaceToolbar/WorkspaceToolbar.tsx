import { DiffToolbar } from "#/components/diff/DiffToolbar/DiffToolbar.tsx";
import type { FileModelControls } from "#/components/diff/useFileModel.ts";
import type { HighlightThemeControls } from "#/components/diff/useHighlightTheme.ts";
import type { DiffFileEntry } from "#/lib/worker/protocol.ts";
import type { FileNavigation } from "../useFileNavigation.ts";
import type { ViewerSettings } from "../useViewerSettings.ts";

interface WorkspaceToolbarProps {
	files: FileNavigation;
	changed: readonly DiffFileEntry[];
	shown: FileModelControls | null;
	highlight: HighlightThemeControls;
	viewer: ViewerSettings;
}

export function WorkspaceToolbar({
	files,
	changed,
	shown,
	highlight,
	viewer,
}: WorkspaceToolbarProps) {
	const { whitespace, split, signs, autohide } = viewer;

	return (
		<DiffToolbar
			path={files.currentPath}
			fileIndex={files.currentIndex}
			fileCount={changed.length}
			onStepFile={files.stepFile}
			file={shown}
			split={split.value}
			onSplitChange={split.set}
			layout={files.shownLayout}
			onLayoutChange={files.changeLayout}
			settings={{
				ignoreWhitespace: whitespace.value,
				onIgnoreWhitespaceChange: whitespace.set,
				showSigns: signs.value,
				onShowSignsChange: signs.set,
				autohideScrollbar: autohide.value,
				onAutohideScrollbarChange: autohide.set,
				highlight,
			}}
		/>
	);
}
