import { useEffect, useState } from "react";

const ROLL_INTERVAL_MS = 1800;

function prefersReducedMotion(): boolean {
	return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export interface Roll {
	step: number;
	snapping: boolean;
	finishStep: () => void;
}

export function useRoll(faces: number, parkedAt: number | null): Roll {
	const [step, setStep] = useState(0);
	const [snapping, setSnapping] = useState(false);
	const firstFaceCopy = faces;

	useEffect(() => {
		if (parkedAt !== null || prefersReducedMotion()) return;

		const timer = setInterval(
			() => setStep((current) => (current + 1) % (firstFaceCopy + 1)),
			ROLL_INTERVAL_MS,
		);
		return () => clearInterval(timer);
	}, [parkedAt, firstFaceCopy]);

	useEffect(() => {
		if (!snapping) return;

		let frame = requestAnimationFrame(() => {
			frame = requestAnimationFrame(() => setSnapping(false));
		});
		return () => cancelAnimationFrame(frame);
	}, [snapping]);

	function finishStep() {
		if (step !== firstFaceCopy) return;
		setSnapping(true);
		setStep(0);
	}

	return { step: parkedAt ?? step, snapping, finishStep };
}
