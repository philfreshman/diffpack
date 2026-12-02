import type { Ref } from "react";
import type { ProbeRowProps } from "#/components/diff/probeRow.ts";
import { type Side, splitHalf } from "./splitHalf.tsx";
import rowStyles from "#/components/diff/DiffRow/DiffRow.module.css";

export function SplitProbeRow({ className, text, contentRef }: ProbeRowProps) {
	return (
		<div aria-hidden="true" className={`${rowStyles.row} ${className}`}>
			<ProbeHalf contentRef={contentRef} side="left" text={text} />
			<ProbeHalf side="right" />
		</div>
	);
}

function ProbeHalf({
	side,
	text,
	contentRef,
}: {
	side: Side;
	text?: string;
	contentRef?: Ref<HTMLSpanElement>;
}) {
	return splitHalf(side, {
		frame: (frame, cells) => <span {...frame}>{cells}</span>,
		number: (className) => <span className={className} />,
		content: (className) => (
			<span className={className} ref={contentRef}>
				{text}
			</span>
		),
	});
}
