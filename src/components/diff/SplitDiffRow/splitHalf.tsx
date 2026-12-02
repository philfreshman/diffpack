import type { ReactElement, ReactNode } from "react";
import rowStyles from "#/components/diff/DiffRow/DiffRow.module.css";
import styles from "./SplitDiffRow.module.css";

export type Side = "left" | "right";

interface HalfFrame {
	className: string | undefined;
	"data-side": Side;
}

interface HalfParts {
	frame: (frame: HalfFrame, cells: ReactNode) => ReactElement;
	number: (className: string) => ReactElement;
	content: (className: string | undefined) => ReactElement;
}

export function splitHalf(side: Side, { frame, number, content }: HalfParts) {
	return frame(
		{ className: styles.half, "data-side": side },
		<>
			{number(`${rowStyles.gutter} ${styles.gutter}`)}
			{content(rowStyles.content)}
		</>,
	);
}
