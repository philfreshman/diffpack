import { isTestEntry } from "#/lib/files/testFiles.ts";
import type { DiffFileEntry } from "#/lib/worker/protocol.ts";

export interface TreeRow {
	entry: DiffFileEntry;
	depth: number;
	expanded: boolean;
	hasChildren: boolean;
}

export function rowKey(entry: DiffFileEntry): string {
	return `${entry.type}:${entry.path}`;
}

export interface TreeView {
	filter: string;
	onlyModified: boolean;
	hideTests: boolean;
	hiddenPaths: ReadonlySet<string>;
	expandedKeys: ReadonlySet<string>;
	/** Outranks auto-expansion. */
	collapsedKeys: ReadonlySet<string>;
}

export function visibleRows(
	root: DiffFileEntry | null,
	view: TreeView,
): TreeRow[] {
	if (!root) return [];

	const visibility = treeVisibility(withSoleRootOpen(root, view));
	const rows: TreeRow[] = [];
	for (const child of root.children ?? []) collect(child, 0, visibility, rows);

	return rows;
}

interface TreeVisibility {
	view: TreeView;
	isVisible: (entry: DiffFileEntry) => boolean;
	hasVisibleDescendant: (entry: DiffFileEntry) => boolean;
}

function treeVisibility(view: TreeView): TreeVisibility {
	const knownDescendants = new Map<DiffFileEntry, boolean>();

	function hasVisibleDescendant(entry: DiffFileEntry): boolean {
		const known = knownDescendants.get(entry);
		if (known !== undefined) return known;

		const found = (entry.children ?? []).some(
			(child) => isVisible(child) || hasVisibleDescendant(child),
		);
		knownDescendants.set(entry, found);
		return found;
	}

	function isVisible(entry: DiffFileEntry): boolean {
		// The whole path, not the name, so a matching folder brings its contents.
		const matchesFilter = entry.path
			.toLowerCase()
			.includes(view.filter.toLowerCase());
		const changed = entry.status !== "unchanged";

		return matchesFilter && (!view.onlyModified || changed) && !isHidden(entry);
	}

	function isHidden(entry: DiffFileEntry): boolean {
		if (!hidesAnything(view)) return false;
		if (entry.type === "file") return isHiddenFile(entry, view);

		return !hasVisibleDescendant(entry);
	}

	return { view, isVisible, hasVisibleDescendant };
}

function hidesAnything(view: TreeView): boolean {
	return view.hideTests || view.hiddenPaths.size > 0;
}

function isHiddenFile(file: DiffFileEntry, view: TreeView): boolean {
	return (
		view.hiddenPaths.has(file.path) || (view.hideTests && isTestEntry(file))
	);
}

// A sole top-level folder opens by itself; only shutting it by hand overrides that.
function withSoleRootOpen(root: DiffFileEntry, view: TreeView): TreeView {
	const children = root.children ?? [];
	const sole = children.length === 1 ? children[0] : undefined;
	if (sole?.type !== "directory") return view;
	if (view.collapsedKeys.has(sole.path)) return view;

	return { ...view, expandedKeys: new Set([...view.expandedKeys, sole.path]) };
}

function collect(
	entry: DiffFileEntry,
	depth: number,
	visibility: TreeVisibility,
	rows: TreeRow[],
): void {
	const { view, isVisible, hasVisibleDescendant } = visibility;
	if (!isVisible(entry) && !hasVisibleDescendant(entry)) return;

	const children = entry.children ?? [];
	const hasChildren = children.length > 0;
	// While narrowed, folders on the way to a match open themselves.
	const narrowed = view.filter.length > 0 || view.onlyModified;
	const expanded =
		hasChildren &&
		(view.expandedKeys.has(entry.path) ||
			(narrowed &&
				!view.collapsedKeys.has(entry.path) &&
				hasVisibleDescendant(entry)));

	rows.push({ entry, depth, expanded, hasChildren });
	if (!expanded) return;

	for (const child of children) collect(child, depth + 1, visibility, rows);
}
