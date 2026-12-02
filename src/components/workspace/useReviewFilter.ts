import { useSetting } from "#/components/storage/useSetting.ts";
import { filesToReview } from "#/lib/session/tree.ts";
import { HIDE_TESTS } from "#/lib/storage/settings.ts";
import type { DiffFileEntry } from "#/lib/worker/protocol.ts";

export function useReviewFilter(tree: DiffFileEntry | null, openPath: string) {
	const hideTests = useSetting(HIDE_TESTS);

	return {
		hideTests,
		files: filesToReview(tree, { hideTests: hideTests.value, openPath }),
	};
}
