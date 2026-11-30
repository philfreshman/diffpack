import { useEffect, useRef, useState } from "react";

const ENGAGING_EVENTS = ["focusin", "pointerdown"] as const;

export function useEngagement() {
	const barRef = useRef<HTMLDivElement>(null);
	const [engaged, setEngaged] = useState(false);

	useEffect(() => {
		const bar = barRef.current;
		if (!bar || engaged) return;

		const engage = () => setEngaged(true);
		for (const event of ENGAGING_EVENTS) bar.addEventListener(event, engage);
		return () => {
			for (const event of ENGAGING_EVENTS)
				bar.removeEventListener(event, engage);
		};
	}, [engaged]);

	return { barRef, engaged };
}
