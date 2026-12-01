import { useEffect, useState } from "react";
import { type ParsedFile, parseFile } from "#/lib/diff/fileModel.ts";
import { failureOf } from "#/lib/failure/failure.ts";
import type { ReadAhead } from "#/lib/review/readAhead.ts";
import type { DiffFileEntry } from "#/lib/worker/protocol.ts";

type LoadOutcome =
	| { state: "ready"; file: ParsedFile }
	| { state: "error"; message: string };

export type FileLoad = { state: "idle" } | { state: "loading" } | LoadOutcome;

const IDLE: FileLoad = { state: "idle" };
const LOADING: FileLoad = { state: "loading" };

interface LoadDemand {
	wanted: boolean;
	urgent: boolean;
}

export function useFileLoad(
	entry: DiffFileEntry,
	readAhead: ReadAhead,
	{ wanted, urgent }: LoadDemand,
): { load: FileLoad; retry: () => void } {
	const [outcome, setOutcome] = useState<LoadOutcome | null>(null);
	const settled = outcome !== null;

	useEffect(() => {
		if (!wanted || settled) return;
		let current = true;

		readAhead.read(entry).then(
			(diff) => {
				if (current) {
					setOutcome({ state: "ready", file: parseFile(entry.path, diff) });
				}
			},
			(error: unknown) => {
				if (current) {
					setOutcome({ state: "error", message: failureOf(error).message });
				}
			},
		);

		return () => {
			current = false;
		};
	}, [entry, readAhead, wanted, settled]);

	useEffect(() => {
		if (urgent) readAhead.hurry(entry);
	}, [entry, readAhead, urgent]);

	return {
		load: outcome ?? (wanted ? LOADING : IDLE),
		retry: () => setOutcome(null),
	};
}
