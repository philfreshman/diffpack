import { type RefObject, useLayoutEffect, useState } from "react";

const ROUNDING_SLACK = 0.01;

export function useLineColumns(
	probeRef: RefObject<HTMLElement | null>,
	split: boolean,
): number {
	const [columns, setColumns] = useState(0);

	useLayoutEffect(() => {
		const probe = probeRef.current;
		if (!probe) return;

		let mounted = true;
		const measure = () => {
			if (mounted) setColumns(columnsIn(probe));
		};
		measure();
		const resizes = new ResizeObserver(measure);
		resizes.observe(probe);
		void document.fonts.ready.then(measure);

		return () => {
			mounted = false;
			resizes.disconnect();
		};
	}, [probeRef, split]);

	return columns;
}

function columnsIn(probe: HTMLElement): number {
	const style = getComputedStyle(probe);
	const width =
		probe.clientWidth -
		Number.parseFloat(style.paddingLeft) -
		Number.parseFloat(style.paddingRight);
	const characterWidth = textWidth(probe) / (probe.textContent?.length || 1);
	if (characterWidth <= 0) return 0;

	return Math.floor(width / characterWidth + ROUNDING_SLACK);
}

function textWidth(element: HTMLElement): number {
	const range = document.createRange();
	range.selectNodeContents(element);

	return range.getBoundingClientRect().width;
}
