import { type RefObject, useImperativeHandle } from "react";
import { DiffScrollbar } from "#/components/diff/DiffScrollbar/DiffScrollbar.tsx";
import {
	FileCard,
	type FileCardProps,
} from "#/components/review/FileCard/FileCard.tsx";
import type { LineAnchor } from "#/lib/diff/lineAnchor.ts";
import type { DiffFileEntry, FileDiff } from "#/lib/worker/protocol.ts";
import { useFileStream } from "./useFileStream.ts";
import { useReadAhead } from "./useReadAhead.ts";
import styles from "./FileStream.module.css";

export interface FileStreamHandle {
	scrollToFile: (path: string) => void;
	stepFile: (direction: 1 | -1) => void;
}

export interface FileStreamProps extends StreamProps {
	comparison: string | null;
}

interface StreamProps {
	streamRef: RefObject<FileStreamHandle | null>;
	files: readonly DiffFileEntry[];
	readFile: (entry: DiffFileEntry) => Promise<FileDiff>;
	viewed: ReadonlySet<string>;
	selectedPath: string;
	onViewedChange: (path: string, viewed: boolean) => void;
	onCurrentFileChange: (path: string | null) => void;
	onOpenFile: (path: string) => void;
	onSelectFile: (path: string) => void;
	onSelectLine: (path: string, anchor: LineAnchor) => void;
	split: boolean;
	hideTests: boolean;
	showSigns: boolean;
	autohideScrollbar: boolean;
	highlightTheme: string | null;
}

export function FileStream({ comparison, ...stream }: FileStreamProps) {
	return <ComparisonStream key={comparison} {...stream} />;
}

function ComparisonStream({
	streamRef,
	files,
	readFile,
	viewed,
	selectedPath,
	onViewedChange,
	onCurrentFileChange,
	onOpenFile,
	onSelectFile,
	onSelectLine,
	split,
	hideTests,
	showSigns,
	autohideScrollbar,
	highlightTheme,
}: StreamProps) {
	const { scrollerRef, contentRef, cardsRef, navigation, changeViewed } =
		useFileStream(
			files,
			viewed,
			selectedPath,
			onViewedChange,
			onCurrentFileChange,
		);
	const reading = useReadAhead(readFile, files.length, navigation.currentIndex);

	useImperativeHandle(streamRef, () => ({
		scrollToFile: navigation.scrollToFile,
		stepFile: navigation.stepFile,
	}));

	return (
		<div className={styles.frame}>
			<div
				className={styles.stream}
				data-current={files[navigation.currentIndex]?.path}
				data-testid="file-stream"
				ref={scrollerRef}
			>
				<div className={styles.content} ref={contentRef}>
					<StreamCards
						cardsRef={cardsRef}
						display={{ split, hideTests, showSigns, highlightTheme }}
						files={files}
						layout={{ scrollerRef, contentRef }}
						onCollapse={navigation.keepPlace}
						onOpenFile={onOpenFile}
						onSelectFile={onSelectFile}
						onSelectLine={onSelectLine}
						onViewedChange={changeViewed}
						reading={reading}
						viewed={viewed}
					/>
					<StreamEnd fileCount={files.length} />
				</div>
			</div>
			<div className={styles.rail}>
				<DiffScrollbar autohide={autohideScrollbar} scrollerRef={scrollerRef} />
			</div>
		</div>
	);
}

interface StreamCardsProps extends Pick<
	FileStreamProps,
	| "files"
	| "viewed"
	| "onViewedChange"
	| "onOpenFile"
	| "onSelectFile"
	| "onSelectLine"
> {
	cardsRef: RefObject<HTMLDivElement | null>;
	reading: FileCardProps["reading"];
	layout: FileCardProps["layout"];
	display: FileCardProps["display"];
	onCollapse: (path: string) => void;
}

function StreamCards({
	cardsRef,
	files,
	layout,
	display,
	reading,
	viewed,
	onViewedChange,
	onCollapse,
	onOpenFile,
	onSelectFile,
	onSelectLine,
}: StreamCardsProps) {
	return (
		<div className={styles.cards} ref={cardsRef}>
			{files.map((entry, index) => (
				<FileCard
					display={display}
					entry={entry}
					index={index}
					key={entry.path}
					layout={layout}
					onCollapse={() => onCollapse(entry.path)}
					onOpenFile={() => onOpenFile(entry.path)}
					onSelect={() => onSelectFile(entry.path)}
					onSelectLine={(anchor) => onSelectLine(entry.path, anchor)}
					onViewedChange={(isViewed) => onViewedChange(entry.path, isViewed)}
					reading={reading}
					viewed={viewed.has(entry.path)}
				/>
			))}
		</div>
	);
}

function StreamEnd({ fileCount }: { fileCount: number }) {
	return (
		<footer className={styles.end}>
			<p className={styles.endText}>
				End of the changes · {fileCount} {fileCount === 1 ? "file" : "files"}
			</p>
		</footer>
	);
}
