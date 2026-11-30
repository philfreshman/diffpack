import { CellGrid, cellStyles } from "../Band/Band.tsx";
import styles from "./FactStrip.module.css";

interface Fact {
	figure: string;
	detail: string;
}

const FACTS: readonly Fact[] = [
	{
		figure: "0 bytes stored",
		detail:
			"The diff is computed in your browser. Packagist archives pass through a proxy that keeps nothing.",
	},
	{
		figure: "Rust → wasm",
		detail:
			"One engine unpacks and compares every registry, in a Web Worker beside the page.",
	},
	{
		figure: "OSV advisories",
		detail:
			"See which known vulnerabilities the upgrade fixes, keeps or brings in.",
	},
	{
		figure: "1 URL",
		detail:
			"Every comparison, down to the open file, is a link you can paste in a review.",
	},
];

export function FactStrip() {
	return (
		<CellGrid label="Facts" columns={4}>
			{FACTS.map((fact) => (
				<li key={fact.figure} className={styles.fact}>
					<span className={cellStyles.title}>{fact.figure}</span>
					<span className={styles.detail}>{fact.detail}</span>
				</li>
			))}
		</CellGrid>
	);
}
