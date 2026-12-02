import type { ProbeRowProps } from "#/components/diff/probeRow.ts";
import { unifiedCells } from "./unifiedCells.tsx";
import styles from "./DiffRow.module.css";

export function DiffProbeRow({ className, text, contentRef }: ProbeRowProps) {
	return (
		<div aria-hidden="true" className={`${styles.row} ${className}`}>
			{unifiedCells({
				oldNumber: (gutter) => <span className={gutter} />,
				newNumber: (gutter) => <span className={gutter} />,
				content: (content) => (
					<span className={content} ref={contentRef}>
						{text}
					</span>
				),
			})}
		</div>
	);
}
