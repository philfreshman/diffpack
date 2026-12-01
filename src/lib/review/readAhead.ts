import type { DiffFileEntry, FileDiff } from "#/lib/worker/protocol.ts";

export interface ReadAhead {
	read: (entry: DiffFileEntry) => Promise<FileDiff>;
	hurry: (entry: DiffFileEntry) => void;
	clear: () => void;
}

interface Job {
	entry: DiffFileEntry;
	diff: Promise<FileDiff>;
	resolve: (diff: FileDiff) => void;
	reject: (reason: unknown) => void;
}

export function createReadAhead(
	readFile: (entry: DiffFileEntry) => Promise<FileDiff>,
): ReadAhead {
	const jobs = new Map<string, Job>();
	let waiting: Job[] = [];
	let reading = false;

	async function run(job: Job): Promise<void> {
		reading = true;
		try {
			job.resolve(await readFile(job.entry));
		} catch (error) {
			job.reject(error);
		} finally {
			jobs.delete(job.entry.path);
			reading = false;
			readNext();
		}
	}

	function readNext(): void {
		if (reading) return;
		const next = waiting.shift();
		if (next) void run(next);
	}

	function read(entry: DiffFileEntry): Promise<FileDiff> {
		const known = jobs.get(entry.path);
		if (known) return known.diff;

		const job = jobFor(entry);
		jobs.set(entry.path, job);
		waiting.push(job);
		readNext();

		return job.diff;
	}

	function hurry(entry: DiffFileEntry): void {
		const job = waiting.find((it) => it.entry.path === entry.path);
		if (!job) return;

		waiting = [job, ...waiting.filter((it) => it !== job)];
	}

	function clear(): void {
		for (const job of waiting) jobs.delete(job.entry.path);
		waiting = [];
	}

	return { read, hurry, clear };
}

function jobFor(entry: DiffFileEntry): Job {
	let resolve: Job["resolve"] = () => undefined;
	let reject: Job["reject"] = () => undefined;
	const diff = new Promise<FileDiff>((onRead, onFail) => {
		resolve = onRead;
		reject = onFail;
	});

	return { entry, diff, resolve, reject };
}
