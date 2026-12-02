import type { RefObject } from "react";
import { DiffProbeRow } from "#/components/diff/DiffRow/DiffProbeRow.tsx";
import { SplitProbeRow } from "#/components/diff/SplitDiffRow/SplitProbeRow.tsx";
import styles from "./StreamRows.module.css";

const PROBE_TEXT = "0".repeat(16);

interface ColumnProbeProps {
	split: boolean;
	probeRef: RefObject<HTMLSpanElement | null>;
}

export function ColumnProbe({ split, probeRef }: ColumnProbeProps) {
	const ProbeRow = split ? SplitProbeRow : DiffProbeRow;

	return (
		<ProbeRow
			className={styles.probe}
			contentRef={probeRef}
			text={PROBE_TEXT}
		/>
	);
}
