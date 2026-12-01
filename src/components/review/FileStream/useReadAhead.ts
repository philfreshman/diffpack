import { useEffect } from "react";
import { useStateResetOn } from "#/components/lifecycle/useStateResetOn.ts";
import { createReadAhead, type ReadAhead } from "#/lib/review/readAhead.ts";
import type { DiffFileEntry, FileDiff } from "#/lib/worker/protocol.ts";

export function useReadAhead(
	readFile: (entry: DiffFileEntry) => Promise<FileDiff>,
): ReadAhead {
	const [readAhead] = useStateResetOn(
		() => createReadAhead(readFile),
		[readFile],
	);

	useEffect(() => () => readAhead.clear(), [readAhead]);

	return readAhead;
}
