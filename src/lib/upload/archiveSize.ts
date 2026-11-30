const BYTES_PER_MEGABYTE = 1024 * 1024;

export const MAX_ARCHIVE_MEGABYTES = 100;

const MAX_ARCHIVE_BYTES = MAX_ARCHIVE_MEGABYTES * BYTES_PER_MEGABYTE;

type SizedFile = Pick<File, "name" | "size">;

function megabytesRoundedUp(bytes: number): number {
	return Math.ceil((bytes / BYTES_PER_MEGABYTE) * 10) / 10;
}

const SIZE_UNITS = ["B", "kB", "MB"];

const SIZE_NUMBER = new Intl.NumberFormat("en-US", {
	maximumFractionDigits: 1,
});

export function formatFileSize(bytes: number): string {
	const exponent = Math.min(
		Math.floor(Math.log(Math.max(bytes, 1)) / Math.log(1024)),
		SIZE_UNITS.length - 1,
	);

	return `${SIZE_NUMBER.format(bytes / 1024 ** exponent)} ${SIZE_UNITS[exponent]}`;
}

export function oversizeMessage({ name, size }: SizedFile): string | null {
	if (size <= MAX_ARCHIVE_BYTES) return null;

	return `${name} is ${megabytesRoundedUp(size)} MB. diffpack compares archives of up to ${MAX_ARCHIVE_MEGABYTES} MB.`;
}
