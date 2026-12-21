import { useState } from "react";
import { useFileModel } from "#/components/diff/useFileModel.ts";
import { useHighlightTheme } from "#/components/diff/useHighlightTheme.ts";
import type { ViewedFiles } from "#/components/review/useViewedFiles.ts";
import { useFileNavigation } from "#/components/workspace/useFileNavigation.ts";
import type { LineLink } from "#/components/workspace/useLineLink.ts";
import { useReviewFilter } from "#/components/workspace/useReviewFilter.ts";
import type { ViewerSettings } from "#/components/workspace/useViewerSettings.ts";
import type { LineAnchor } from "#/lib/diff/lineAnchor.ts";
import type { DiffSessionState } from "#/lib/session/diffSession.ts";
import { summarizeTree, type TreeSummary } from "#/lib/session/tree.ts";
import { uploadSession } from "#/lib/session/uploadSession.ts";

export type UploadWorkspaceState = ReturnType<typeof useUploadWorkspace>;

export function useUploadWorkspace(
	session: DiffSessionState,
	viewer: ViewerSettings,
) {
	const highlight = useHighlightTheme();
	const openPath = session.file?.path ?? "";
	const reviewFilter = useReviewFilter(session.tree, openPath);
	const changed = reviewFilter.files;
	const shown = useFileModel(session.key, session.file, {
		split: viewer.split.value,
		hideTests: reviewFilter.hideTests.value,
	});
	const summary = shownSummary(session);
	const review = useViewedInMemory();
	const lineLink = useLineSelection(openPath);
	const files = useFileNavigation({
		changed,
		session,
		urlPath: openPath,
		summaryShown: summary !== null,
		layout: viewer.layout,
		openFile: uploadSession.openFile,
		closeFile: uploadSession.closeFile,
	});

	function selectStreamLine(path: string, anchor: LineAnchor) {
		uploadSession.openFile(path);
		lineLink.selectIn(path, anchor);
	}

	return {
		session,
		viewer,
		highlight,
		reviewFilter,
		changed,
		shown,
		summary,
		review,
		lineLink,
		files,
		selectStreamLine,
	};
}

function shownSummary(session: DiffSessionState): TreeSummary | null {
	if (session.status !== "ready" || session.file) return null;
	return summarizeTree(session.tree);
}

function useViewedInMemory(): ViewedFiles {
	const [viewed, setViewedPaths] = useState<ReadonlySet<string>>(
		() => new Set(),
	);

	return {
		viewed,
		setViewed(path, isViewed) {
			setViewedPaths((paths) => {
				const next = new Set(paths);
				if (isViewed) next.add(path);
				else next.delete(path);
				return next;
			});
		},
	};
}

interface SelectedLine {
	path: string;
	anchor: LineAnchor;
}

function useLineSelection(openPath: string) {
	const [selected, setSelected] = useState<SelectedLine | null>(null);

	const lineLink: LineLink = {
		anchorIn: (path) => (selected?.path === path ? selected.anchor : null),
		select: (anchor) => setSelected({ path: openPath, anchor }),
	};

	return {
		...lineLink,
		selectIn: (path: string, anchor: LineAnchor) =>
			setSelected({ path, anchor }),
	};
}
