import type { RefObject } from "react";
import rowStyles from "#/components/diff/DiffRow/DiffRow.module.css";
import splitStyles from "#/components/diff/SplitDiffRow/SplitDiffRow.module.css";
import styles from "./StreamRows.module.css";

const PROBE_TEXT = "0".repeat(16);

interface ColumnProbeProps {
	split: boolean;
	probeRef: RefObject<HTMLSpanElement | null>;
}

export function ColumnProbe({ split, probeRef }: ColumnProbeProps) {
	const content = (
		<span className={rowStyles.content} ref={probeRef}>
			{PROBE_TEXT}
		</span>
	);

	return (
		<div aria-hidden="true" className={`${rowStyles.row} ${styles.probe}`}>
			{split ? (
				<>
					<span className={splitStyles.half} data-side="left">
						<span className={rowStyles.gutter} />
						{content}
					</span>
					<span className={splitStyles.half} data-side="right" />
				</>
			) : (
				<>
					<span className={rowStyles.gutter} />
					<span className={rowStyles.gutter} />
					{content}
				</>
			)}
		</div>
	);
}
