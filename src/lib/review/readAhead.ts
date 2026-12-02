import type { DiffFileEntry, FileDiff } from "#/lib/worker/protocol.ts";

export type FileRead = PromiseSettledResult<FileDiff>;

interface ReadRequest {
	entry: DiffFileEntry;
	urgent: boolean;
	onStart: () => void;
	onRead: (read: FileRead) => void;
}

type Withdraw = () => void;

export interface ReadAhead {
	request: (asked: ReadRequest) => Withdraw;
}

export function createReadAhead(
	readFile: (entry: DiffFileEntry) => Promise<FileDiff>,
): ReadAhead {
	const requests = new Map<string, ReadRequest>();
	let readingPath: string | null = null;

	async function start({ entry, onStart }: ReadRequest): Promise<void> {
		readingPath = entry.path;
		onStart();
		const [read] = await Promise.allSettled([readFile(entry)]);
		finish(entry.path, read);
	}

	function finish(path: string, read: FileRead): void {
		const request = requests.get(path);
		requests.delete(path);
		readingPath = null;
		startNext();
		request?.onRead(read);
	}

	function startNext(): void {
		if (readingPath !== null) return;
		const next = nextOf([...requests.values()]);
		if (next) void start(next);
	}

	function request(asked: ReadRequest): Withdraw {
		const { path } = asked.entry;
		requests.delete(path);
		requests.set(path, asked);
		startNext();

		return () => withdraw(asked);
	}

	function withdraw(asked: ReadRequest): void {
		const { path } = asked.entry;
		const waiting = path !== readingPath && requests.get(path) === asked;
		if (waiting) requests.delete(path);
	}

	return { request };
}

function nextOf(waiting: readonly ReadRequest[]): ReadRequest | undefined {
	return waiting.find((request) => request.urgent) ?? waiting[0];
}
