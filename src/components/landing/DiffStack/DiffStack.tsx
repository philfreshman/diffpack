import type { CSSProperties } from "react";
import styles from "./DiffStack.module.css";

type ArchiveFile = {
	path: string;
	lines: number;
};

type FileChange = "added" | "removed" | "modified" | "renamed";

type ChangedFile = {
	path: string;
	change: FileChange;
	added: number;
	removed: number;
};

type Archive = {
	role: "from" | "to";
	version: string;
	tarball: string;
	files: readonly ArchiveFile[];
};

type Step = {
	label: string;
	explanation: string;
};

const LONGEST_FILE_LINES = 100;

const FROM_ARCHIVE: Archive = {
	role: "from",
	version: "v18.3.1",
	tarball: "react-18.3.1.tgz",
	files: [
		{ path: "package.json", lines: 22 },
		{ path: "index.js", lines: 12 },
		{ path: "jsx-runtime.js", lines: 18 },
		{ path: "cjs/react.development.js", lines: 100 },
		{ path: "cjs/react.production.min.js", lines: 64 },
		{ path: "umd/react.development.js", lines: 88 },
		{ path: "README.md", lines: 30 },
	],
};

const TO_ARCHIVE: Archive = {
	role: "to",
	version: "v19.0.0",
	tarball: "react-19.0.0.tgz",
	files: [
		{ path: "package.json", lines: 22 },
		{ path: "index.js", lines: 12 },
		{ path: "jsx-runtime.js", lines: 20 },
		{ path: "cjs/react.development.js", lines: 96 },
		{ path: "cjs/react.production.js", lines: 70 },
		{ path: "compiler-runtime.js", lines: 26 },
		{ path: "README.md", lines: 30 },
	],
};

const CHANGED_FILES: readonly ChangedFile[] = [
	{ path: "package.json", change: "modified", added: 3, removed: 3 },
	{ path: "jsx-runtime.js", change: "modified", added: 9, removed: 4 },
	{
		path: "cjs/react.development.js",
		change: "modified",
		added: 412,
		removed: 538,
	},
	{
		path: "cjs/react.production.js",
		change: "renamed",
		added: 188,
		removed: 61,
	},
	{ path: "compiler-runtime.js", change: "added", added: 26, removed: 0 },
	{
		path: "umd/react.development.js",
		change: "removed",
		added: 0,
		removed: 3342,
	},
];

const CHANGE_MARKS: Record<FileChange, string> = {
	added: "+",
	removed: "−",
	modified: "~",
	renamed: "→",
};

const STEPS: readonly Step[] = [
	{
		label: "Fetch",
		explanation:
			"Both versions are downloaded into your browser. Packagist archives stream through a proxy that stores nothing.",
	},
	{
		label: "Extract",
		explanation:
			"Unpacked in memory by the Rust engine, compiled to WebAssembly.",
	},
	{
		label: "Diff · wasm",
		explanation: "Every file compared, renames detected.",
	},
	{
		label: "Render",
		explanation:
			"A file tree and a unified or split view, with syntax highlighting.",
	},
];

const totalAdded = CHANGED_FILES.reduce((sum, file) => sum + file.added, 0);
const totalRemoved = CHANGED_FILES.reduce((sum, file) => sum + file.removed, 0);

export function DiffStack() {
	return (
		<div className={styles.diffStack}>
			<div className={styles.scene} aria-hidden="true">
				<div className={styles.world}>
					<div className={styles.ground} />
					<div className={styles.glow} />
					<ArchiveSheet archive={FROM_ARCHIVE} />
					<ArchiveSheet archive={TO_ARCHIVE} />
					<div className={styles.scan} />
					<DiffSheet />
				</div>
			</div>
			<ol className={styles.steps}>
				{STEPS.map((step, index) => (
					<li
						key={step.label}
						className={styles.step}
						style={indexStyle("--step", index)}
					>
						<span className={styles.stepLabel}>
							<span className={styles.stepNumber}>{stepNumber(index)}</span>{" "}
							{step.label}
						</span>
						<span className={styles.stepExplanation}>{step.explanation}</span>
					</li>
				))}
			</ol>
		</div>
	);
}

function ArchiveSheet({ archive }: { archive: Archive }) {
	return (
		<div className={styles.sheet} data-sheet={archive.role}>
			<SheetEdges />
			<div className={styles.face}>
				<div className={styles.faceHeader}>
					<span className={styles.fileName}>{archive.tarball}</span>
					<span className={styles.progress} />
				</div>
				<ul className={styles.rows}>
					{archive.files.map((file, index) => (
						<li
							key={file.path}
							className={`${styles.row} ${styles.archiveRow}`}
							style={indexStyle("--row", index)}
						>
							<span className={styles.fileIcon} />
							<span className={styles.fileName}>{file.path}</span>
							<span
								className={styles.lineBar}
								style={
									{
										"--bar-length": file.lines / LONGEST_FILE_LINES,
									} as CSSProperties
								}
							/>
						</li>
					))}
				</ul>
			</div>
			<span className={styles.tag}>
				<span className={styles.tagRole}>{archive.role}</span>
				{archive.version}
			</span>
		</div>
	);
}

function DiffSheet() {
	return (
		<div className={styles.sheet} data-sheet="diff">
			<SheetEdges />
			<div className={styles.face}>
				<div className={styles.faceHeader}>
					<span className={styles.fileName}>
						{CHANGED_FILES.length} files changed
					</span>
					<LineCounts added={totalAdded} removed={totalRemoved} />
				</div>
				<ul className={styles.rows}>
					{CHANGED_FILES.map((file) => (
						<li
							key={file.path}
							className={styles.row}
							data-change={file.change}
						>
							<span className={styles.changeMark}>
								{CHANGE_MARKS[file.change]}
							</span>
							<span className={styles.fileName}>{file.path}</span>
							<LineCounts added={file.added} removed={file.removed} />
						</li>
					))}
				</ul>
			</div>
			<span className={`${styles.tag} ${styles.diffTag}`}>
				<span className={styles.tagRole}>diff</span>
			</span>
		</div>
	);
}

function SheetEdges() {
	return (
		<>
			<span className={styles.edgeFront} />
			<span className={styles.edgeSide} />
		</>
	);
}

function LineCounts({ added, removed }: { added: number; removed: number }) {
	return (
		<span className={styles.counts}>
			{added > 0 && <span className={styles.added}>+{added}</span>}
			{removed > 0 && <span className={styles.removed}>−{removed}</span>}
		</span>
	);
}

function stepNumber(index: number): string {
	return String(index + 1).padStart(2, "0");
}

function indexStyle(property: string, index: number): CSSProperties {
	return { [property]: index } as CSSProperties;
}
