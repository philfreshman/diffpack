import { useEffect, useState } from "react";
import { type ParsedFile, parseFile } from "#/lib/diff/fileModel.ts";
import { failureOf } from "#/lib/failure/failure.ts";
import type { FileRead, ReadAhead } from "#/lib/review/readAhead.ts";
import type { ReadWindow } from "#/lib/review/readWindow.ts";
import type { DiffFileEntry } from "#/lib/worker/protocol.ts";
import { useReadsAhead } from "./useReadsAhead.ts";

type LoadOutcome =
	| { state: "ready"; file: ParsedFile }
	| { state: "error"; message: string };

export type FileLoad = { state: "idle" } | { state: "loading" } | LoadOutcome;

const IDLE: FileLoad = { state: "idle" };
const LOADING: FileLoad = { state: "loading" };

export interface StreamReading {
	readAhead: ReadAhead;
	readWindow: ReadWindow;
}

interface CardFile {
	entry: DiffFileEntry;
	index: number;
}

interface CardView {
	open: boolean;
	near: boolean;
}

export function useFileLoad(
	{ entry, index }: CardFile,
	{ readAhead, readWindow }: StreamReading,
	{ open, near }: CardView,
): { load: FileLoad; retry: () => void } {
	const [load, setLoad] = useState(IDLE);
	const readsAhead = useReadsAhead(readWindow, index);
	const wanted = open && (near || readsAhead);
	const settled = load.state === "ready" || load.state === "error";
	const waiting = wanted && load.state === "idle";

	useEffect(() => {
		if (!wanted || settled) return;

		return readAhead.request({
			entry,
			urgent: near,
			onStart: () => setLoad(LOADING),
			onRead: (read) => setLoad(outcomeOf(entry, read)),
		});
	}, [entry, readAhead, wanted, near, settled]);

	return {
		load: waiting ? LOADING : load,
		retry: () => setLoad(IDLE),
	};
}

function outcomeOf(entry: DiffFileEntry, read: FileRead): LoadOutcome {
	if (read.status === "rejected") {
		return { state: "error", message: failureOf(read.reason).message };
	}

	return { state: "ready", file: parseFile(entry.path, read.value) };
}
