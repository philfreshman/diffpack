import type { ReactNode } from "react";
import styles from "./Band.module.css";

export type BandTone = "canvas" | "stage";

export interface BandProps {
	tone?: BandTone;
	id?: string;
	label?: string;
	title?: ReactNode;
	lead?: ReactNode;
	ruled?: boolean;
	children?: ReactNode;
}

export function Band({
	tone = "canvas",
	id,
	label,
	title,
	lead,
	ruled = true,
	children,
}: BandProps) {
	const headingId = id ? `${id}-title` : undefined;

	return (
		<section
			className={styles.band}
			data-tone={tone}
			id={id}
			aria-labelledby={title ? headingId : undefined}
		>
			<div className={styles.column} data-ruled={ruled || undefined}>
				{label || title ? (
					<header className={styles.heading}>
						{label ? <p className={styles.label}>{label}</p> : null}
						{title ? (
							<h2 className={styles.title} id={headingId}>
								{title}
							</h2>
						) : null}
						{lead ? <p className={styles.lead}>{lead}</p> : null}
					</header>
				) : null}
				{children}
			</div>
		</section>
	);
}

export function CellGrid({
	label,
	columns,
	children,
}: {
	label: string;
	columns: 3 | 4;
	children: ReactNode;
}) {
	return (
		<ul className={styles.cells} aria-label={label} data-columns={columns}>
			{children}
		</ul>
	);
}

export const cellStyles = { title: styles.cellTitle };
