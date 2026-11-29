import type { ArchivePair } from "#/lib/worker/protocol.ts";
import { oversizeMessage } from "./archiveSize.ts";

export type PickedArchives = ArchivePair<File | null>;

export const NOTHING_PICKED: PickedArchives = { from: null, to: null };

function isComparable(file: File | null): file is File {
	return file !== null && oversizeMessage(file) === null;
}

export function comparableArchives({
	from,
	to,
}: PickedArchives): ArchivePair<File> | null {
	return isComparable(from) && isComparable(to) ? { from, to } : null;
}
