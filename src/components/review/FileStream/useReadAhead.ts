import { useEffect, useState } from "react";
import type { StreamReading } from "#/components/review/FileCard/useFileLoad.ts";
import { createReadAhead } from "#/lib/review/readAhead.ts";
import { createReadWindow } from "#/lib/review/readWindow.ts";
import type { DiffFileEntry, FileDiff } from "#/lib/worker/protocol.ts";

const SCROLL_SETTLE_MS = 120;

export function useReadAhead(
	readFile: (entry: DiffFileEntry) => Promise<FileDiff>,
	fileCount: number,
	currentIndex: number,
): StreamReading {
	const [readAhead] = useState(() => createReadAhead(readFile));
	const [readWindow] = useState(() => createReadWindow(fileCount));

	useEffect(() => {
		const timer = setTimeout(
			() => readWindow.moveTo(currentIndex),
			SCROLL_SETTLE_MS,
		);

		return () => clearTimeout(timer);
	}, [readWindow, currentIndex]);

	return { readAhead, readWindow };
}
