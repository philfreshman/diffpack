import type { ReactElement } from "react";
import styles from "./DiffRow.module.css";

type Cell = (className: string | undefined) => ReactElement;

interface UnifiedCells {
	oldNumber: Cell;
	newNumber: Cell;
	content: Cell;
}

export function unifiedCells({ oldNumber, newNumber, content }: UnifiedCells) {
	return (
		<>
			{oldNumber(styles.gutter)}
			{newNumber(styles.gutter)}
			{content(styles.content)}
		</>
	);
}
