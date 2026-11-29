import {
	type ChangeEvent,
	useEffect,
	useEffectEvent,
	useRef,
	useState,
} from "react";
import { FileIcon } from "#/components/ui/icons.tsx";
import { formatFileSize, oversizeMessage } from "#/lib/upload/archiveSize.ts";
import type { ArchiveSide } from "#/lib/worker/protocol.ts";
import styles from "./ArchiveDrop.module.css";

interface ArchiveDropProps {
	side: ArchiveSide;
	label: string;
	file: File | null;
	onPick: (file: File) => void;
}

export function ArchiveDrop({ side, label, file, onPick }: ArchiveDropProps) {
	const [dragging, setDragging] = useState(false);
	const inputRef = useRef<HTMLInputElement>(null);
	const tooLarge = file && oversizeMessage(file);
	const inputId = `archive-${side}`;

	function pickFrom(event: ChangeEvent<HTMLInputElement>) {
		const picked = event.currentTarget.files?.[0];
		if (picked) onPick(picked);
	}

	const adoptPickBeforeHydration = useEffectEvent(() => {
		const picked = inputRef.current?.files?.[0];
		if (picked && !file) onPick(picked);
	});
	useEffect(() => adoptPickBeforeHydration(), []);

	return (
		<div className={styles.field}>
			<label className={styles.label} htmlFor={inputId}>
				{label}
			</label>
			<div
				className={styles.zone}
				data-dragging={dragging || undefined}
				data-picked={file ? true : undefined}
				data-testid={`archive-drop-${side}`}
			>
				<input
					ref={inputRef}
					id={inputId}
					className={styles.input}
					type="file"
					onChange={pickFrom}
					onDragEnter={() => setDragging(true)}
					onDragLeave={() => setDragging(false)}
					onDrop={() => setDragging(false)}
				/>
				<FileIcon className={styles.icon} width="16" height="16" />
				{file ? <PickedFile file={file} /> : <EmptyDrop />}
			</div>
			{tooLarge && (
				<p
					className={styles.problem}
					role="alert"
					data-testid={`archive-size-${side}`}
				>
					{tooLarge}
				</p>
			)}
		</div>
	);
}

function PickedFile({ file }: { file: File }) {
	return (
		<span className={styles.text}>
			<span className={styles.name} title={file.name}>
				{file.name}
			</span>
			<span className={styles.hint}>
				{formatFileSize(file.size)} · Drop or click to replace
			</span>
		</span>
	);
}

function EmptyDrop() {
	return (
		<span className={styles.text}>
			<span className={styles.prompt}>Drop an archive here</span>
			<span className={styles.hint}>or click to choose a file</span>
		</span>
	);
}
