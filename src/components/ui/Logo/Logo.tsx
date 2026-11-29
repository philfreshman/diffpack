import type { SVGProps } from "react";
import styles from "./Logo.module.css";

const GRID = 32;
const D_SILHOUETTE =
	"M6 3H16A13 13 0 0 1 16 29H6A3 3 0 0 1 3 26V6A3 3 0 0 1 6 3Z";
const BOLT_COUNTER = "M12.5 7H19.5L16.5 13H21.5L10.5 26L13.5 17H7.5Z";

type LogoMarkProps = {
	size?: number;
	title?: string;
} & Omit<SVGProps<SVGSVGElement>, "children">;

export function LogoMark({
	size = GRID,
	title,
	className,
	...props
}: LogoMarkProps) {
	const labelling = title
		? { role: "img", "aria-label": title }
		: { "aria-hidden": true };

	return (
		<svg
			width={size}
			height={size}
			viewBox={`0 0 ${GRID} ${GRID}`}
			className={[styles.mark, className].filter(Boolean).join(" ")}
			{...labelling}
			{...props}
		>
			{title && <title>{title}</title>}
			<path fillRule="evenodd" d={`${D_SILHOUETTE}${BOLT_COUNTER}`} />
		</svg>
	);
}

export function Wordmark({ className }: { className?: string }) {
	return (
		<span className={[styles.wordmark, className].filter(Boolean).join(" ")}>
			<LogoMark className={styles.wordmarkMark} />
			<span>diffpack</span>
		</span>
	);
}
