import type { CSSProperties, ReactNode } from "react";
import styles from "./OutputAnatomy.module.css";

type LayerId = "toolbar" | "diff" | "tree";

type LayerLabel = {
	number: string;
	name: string;
	detail: string;
	leader: number;
};

type TreeEntry = {
	name: string;
	depth: number;
	kind: "folder" | "file";
	added?: number;
	removed?: number;
	selected?: boolean;
};

type LineKind = "context" | "removed" | "added";

type CodeLine = {
	number: number;
	kind: LineKind;
	text: string;
	change?: string;
};

type SplitRow = {
	old?: CodeLine;
	new?: CodeLine;
};

const LAYER_LABELS: Record<LayerId, LayerLabel> = {
	toolbar: {
		number: "01",
		name: "Toolbar",
		detail: "The file's path, a stepper through its changes, and advisories.",
		leader: 4,
	},
	diff: {
		number: "02",
		name: "Split diff",
		detail: "Old and new side by side, with the changed part of a line marked.",
		leader: 24,
	},
	tree: {
		number: "03",
		name: "File tree",
		detail: "Every file that changed, with its added and removed lines.",
		leader: 8,
	},
};

const TREE: readonly TreeEntry[] = [
	{ name: "src", depth: 0, kind: "folder" },
	{
		name: "ReactHooks.js",
		depth: 1,
		kind: "file",
		added: 12,
		removed: 4,
		selected: true,
	},
	{ name: "ReactClient.js", depth: 1, kind: "file", added: 3, removed: 1 },
	{ name: "jsx", depth: 1, kind: "folder" },
	{ name: "jsx-runtime.js", depth: 2, kind: "file", added: 9, removed: 4 },
	{ name: "compiler-runtime.js", depth: 0, kind: "file", added: 26 },
	{ name: "package.json", depth: 0, kind: "file", added: 3, removed: 3 },
	{ name: "react.umd.js", depth: 0, kind: "file", removed: 342 },
];

const SPLIT_ROWS: readonly SplitRow[] = [
	contextRow(41, "export function useContext(Context) {"),
	contextRow(42, "  const dispatcher = resolveDispatcher();"),
	contextRow(43, "  if (__DEV__) {"),
	{
		old: {
			number: 44,
			kind: "removed",
			text: "    warnIfLegacy(Context);",
			change: "warnIfLegacy",
		},
		new: {
			number: 44,
			kind: "added",
			text: "    validateContext(Context);",
			change: "validateContext",
		},
	},
	contextRow(45, "  }"),
	contextRow(46, "  return dispatcher.useContext(Context);"),
	contextRow(47, "}"),
	{ new: { number: 48, kind: "added", text: "" } },
	{ new: { number: 49, kind: "added", text: "export function use(usable) {" } },
	{
		new: {
			number: 50,
			kind: "added",
			text: "  return resolveDispatcher().use(usable);",
		},
	},
	{ new: { number: 51, kind: "added", text: "}" } },
];

export function OutputAnatomy() {
	return (
		<figure className={styles.anatomy}>
			<div className={styles.scene} aria-hidden="true">
				<div className={styles.world}>
					<div className={styles.shadow} />
					<div className={styles.plate}>
						<SlabEdges />
						<div className={styles.plateFace} />
					</div>
					<Layer id="tree">
						<FileTreePanel />
					</Layer>
					<Layer id="diff">
						<SplitDiffPanel />
					</Layer>
					<Layer id="toolbar">
						<ToolbarPanel />
					</Layer>
				</div>
			</div>
			<figcaption className={styles.legend}>
				<span className={styles.visuallyHidden}>
					The diff view, taken apart into its layers:
				</span>
				<ol className={styles.legendList}>
					{Object.values(LAYER_LABELS).map((label) => (
						<li key={label.number} className={styles.legendItem}>
							<span className={styles.legendName}>
								<span className={styles.legendNumber}>{label.number}</span>{" "}
								{label.name}
							</span>
							<span className={styles.legendDetail}>{label.detail}</span>
						</li>
					))}
				</ol>
			</figcaption>
		</figure>
	);
}

function Layer({ id, children }: { id: LayerId; children: ReactNode }) {
	const label = LAYER_LABELS[id];
	return (
		<div className={styles.layer} data-layer={id}>
			<span className={`${styles.guide} ${styles.guideStart}`} />
			<span className={`${styles.guide} ${styles.guideFrontLeft}`} />
			<span className={`${styles.guide} ${styles.guideFrontRight}`} />
			<SlabEdges />
			<div className={styles.panel}>{children}</div>
			<span
				className={styles.tag}
				style={{ "--leader": label.leader } as CSSProperties}
			>
				<span className={styles.tagNumber}>{label.number}</span>
				<span className={styles.tagName}>{label.name}</span>
			</span>
		</div>
	);
}

function SlabEdges() {
	return (
		<>
			<span className={styles.edgeFront} />
			<span className={styles.edgeSide} />
		</>
	);
}

function ToolbarPanel() {
	return (
		<div className={styles.toolbar}>
			<span className={styles.path}>src/ReactHooks.js</span>
			<span className={styles.stepper}>
				<span className={styles.stepperArrow}>‹</span>2 of 14 changes
				<span className={styles.stepperArrow}>›</span>
			</span>
			<span className={styles.advisory}>1 advisory fixed</span>
		</div>
	);
}

function FileTreePanel() {
	return (
		<ul className={styles.tree}>
			{TREE.map((entry) => (
				<li
					key={entry.name}
					className={styles.treeRow}
					data-kind={entry.kind}
					data-selected={entry.selected}
					style={{ "--depth": entry.depth } as CSSProperties}
				>
					<span className={styles.treeIcon} />
					<span className={styles.treeName}>{entry.name}</span>
					<LineCounts added={entry.added} removed={entry.removed} />
				</li>
			))}
		</ul>
	);
}

function SplitDiffPanel() {
	return (
		<div className={styles.split}>
			<CodeColumn side="old" />
			<CodeColumn side="new" />
		</div>
	);
}

function CodeColumn({ side }: { side: keyof SplitRow }) {
	return (
		<ol className={styles.code}>
			{SPLIT_ROWS.map((row) => {
				const line = row[side];
				return line ? (
					<li key={rowKey(row)} className={styles.line} data-kind={line.kind}>
						<span className={styles.lineNumber}>{line.number}</span>
						<CodeText line={line} />
					</li>
				) : (
					<li key={rowKey(row)} className={styles.line} data-kind="filler" />
				);
			})}
		</ol>
	);
}

function CodeText({ line }: { line: CodeLine }) {
	if (!line.change) return <code className={styles.lineText}>{line.text}</code>;
	const [before, after] = line.text.split(line.change);
	return (
		<code className={styles.lineText}>
			{before}
			<mark className={styles.lineChange}>{line.change}</mark>
			{after}
		</code>
	);
}

function LineCounts({ added, removed }: { added?: number; removed?: number }) {
	return (
		<span className={styles.counts}>
			{added !== undefined && <span className={styles.added}>+{added}</span>}
			{removed !== undefined && (
				<span className={styles.removed}>−{removed}</span>
			)}
		</span>
	);
}

function contextRow(number: number, text: string): SplitRow {
	const line: CodeLine = { number, kind: "context", text };
	return { old: line, new: line };
}

function rowKey(row: SplitRow): string {
	return `${row.old?.number ?? ""}:${row.new?.number ?? ""}`;
}
