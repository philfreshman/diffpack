import {
	diffClient,
	type UploadDiffClient,
} from "#/lib/worker/diffWorkerClient.ts";
import type { ArchivePair, UploadComparison } from "#/lib/worker/protocol.ts";
import { createComparisonSession } from "./diffSession.ts";

interface Upload {
	number: number;
	archives: ArchivePair<File>;
}

function uploadComparisonOf(
	upload: Upload | null,
	ignoreWhitespace: boolean | null,
): UploadComparison | null {
	if (!upload || ignoreWhitespace === null) return null;

	return { upload: upload.number, ...upload.archives, ignoreWhitespace };
}

export function createUploadSession(client: UploadDiffClient) {
	const comparisons = createComparisonSession<UploadComparison>(
		{
			buildTree: (comparison) => client.buildTreeFromArchives(comparison),
			getFile: (comparison, path, oldPath) =>
				client.getFile(comparison, path, oldPath),
			holds: (comparison) => client.holds(comparison),
		},
		null,
	);
	let upload: Upload | null = null;
	let uploadsAsked = 0;
	let ignoreWhitespace: boolean | null = null;
	let openPath = "";

	function settle(): void {
		comparisons.want(uploadComparisonOf(upload, ignoreWhitespace), openPath);
	}

	function compare(archives: ArchivePair<File>): void {
		upload = { number: ++uploadsAsked, archives };
		openPath = "";
		settle();
	}

	function clear(): void {
		upload = null;
		openPath = "";
		settle();
	}

	function answerWhitespace(ignore: boolean): void {
		ignoreWhitespace = ignore;
		settle();
	}

	function openFile(path: string): void {
		openPath = path;
		settle();
	}

	function closeFile(): void {
		openFile("");
	}

	return {
		store: comparisons.store,
		compare,
		clear,
		answerWhitespace,
		openFile,
		closeFile,
		readFile: comparisons.readFile,
	};
}

export const uploadSession = createUploadSession(diffClient);
