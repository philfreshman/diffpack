import { HIGHLIGHT_THEMES } from "#/lib/diff/highlightThemes.ts";
import type { RegistryId, SearchResult } from "#/lib/registries/types.ts";
import { FILE_LAYOUTS } from "#/lib/review/fileStream.ts";
import { parseViewedLog, type ViewedLog } from "#/lib/review/viewedFiles.ts";
import { DEFAULT_SELECTION, SELECTIONS } from "#/lib/theme.ts";
import { TREE_POSITIONS } from "#/lib/tree/position.ts";
import { parseHistory } from "./searchHistory.ts";
import {
	clampedInteger,
	flag,
	oneOf,
	type StoredSetting,
} from "./storedSetting.ts";

// Keys and stored spellings are a contract with returning visitors: never change
// an existing one. `tests/e2e/parity.spec.ts` holds them.

export const THEME_SELECTION = oneOf({
	key: "theme",
	values: SELECTIONS,
	fallback: DEFAULT_SELECTION,
});

export const SPLIT_VIEW = flag({
	key: "split-view-preference",
	fallback: false,
});

/** The diff boot script reads it too. */
export const IGNORE_WHITESPACE = flag({
	key: "ignore-whitespace-preference",
	fallback: false,
});

export const SHOW_SIGNS = flag({
	key: "show-signs-preference",
	fallback: true,
});

export const AUTOHIDE_SCROLLBAR = flag({
	key: "autohide-scrollbar-preference",
	fallback: false,
});

// `null` means no choice: the default follows the page theme. A theme no longer
// offered (the old app's `"github"`) reads as `null`.
export const HIGHLIGHT_THEME = oneOf({
	key: "highlight_theme",
	values: HIGHLIGHT_THEMES.map((theme) => theme.value),
	fallback: null,
});

/** In pixels. Also the panel's resize bounds. */
export const TREE_WIDTH = clampedInteger({
	key: "tree_panel_width",
	min: 220,
	max: 640,
	fallback: 320,
});

export const TREE_COLLAPSED = flag({
	key: "tree_panel_collapsed",
	fallback: false,
});

export const ONLY_MODIFIED = flag({
	key: "tree_show_only_modified",
	fallback: true,
});

export const TREE_LINE_COUNTS = flag({
	key: "tree_show_line_counts",
	fallback: false,
});

export const HIDE_VIEWED = flag({
	key: "tree_hide_viewed",
	fallback: false,
});

export const HIDE_TESTS = flag({
	key: "tree_hide_tests",
	fallback: false,
});

export const TREE_POSITION = oneOf({
	key: "tree_position",
	values: TREE_POSITIONS,
	fallback: "left",
});

export const FILE_LAYOUT = oneOf({
	key: "file-layout",
	values: FILE_LAYOUTS,
	fallback: "single",
});

export const VIEWED_FILES: StoredSetting<ViewedLog> = {
	key: "viewed-files",
	fallback: [],
	parse: parseViewedLog,
	serialize: (log) => JSON.stringify(log),
};

const histories = new Map<RegistryId, StoredSetting<readonly SearchResult[]>>();

// The same object per registry, so a component reads it once on mount.
export function searchHistory(
	registry: RegistryId,
): StoredSetting<readonly SearchResult[]> {
	let setting = histories.get(registry);
	if (!setting) {
		setting = {
			key: `search_history_${registry}`,
			fallback: [],
			parse: parseHistory,
			serialize: (history) => JSON.stringify(history),
		};
		histories.set(registry, setting);
	}

	return setting;
}
