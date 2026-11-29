import { gzipSync } from "node:zlib";

// npm's layout: every file under `package/`, which the engine strips.
export function tarball(files: Record<string, string>): Buffer {
	const blocks = Object.entries(files).flatMap(([path, text]) => {
		const content = Buffer.from(text);
		const padding = (512 - (content.length % 512)) % 512;
		return [
			tarHeader(`package/${path}`, content.length),
			content,
			Buffer.alloc(padding),
		];
	});

	return gzipSync(Buffer.concat([...blocks, Buffer.alloc(1024)]));
}

function tarHeader(path: string, size: number): Buffer {
	const header = Buffer.alloc(512);
	header.write(path, 0);
	header.write("0000644", 100);
	header.write(size.toString(8).padStart(11, "0"), 124);
	header.write("0", 156); // a regular file
	header.write("ustar\u000000", 257);
	// The checksum sums the header with its own field counted as eight spaces.
	header.write(" ".repeat(8), 148);
	const sum = header.reduce((total, byte) => total + byte, 0);
	header.write(`${sum.toString(8).padStart(6, "0")}\u0000 `, 148);

	return header;
}
