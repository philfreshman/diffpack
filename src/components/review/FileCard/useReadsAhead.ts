import { useSyncExternalStore } from "react";
import type { ReadWindow } from "#/lib/review/readWindow.ts";

export function useReadsAhead(readWindow: ReadWindow, index: number): boolean {
	return useSyncExternalStore(
		(onChange) => readWindow.watch(index, onChange),
		() => readWindow.includes(index),
		() => readWindow.includes(index),
	);
}
