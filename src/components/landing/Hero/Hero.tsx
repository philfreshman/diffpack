import { CompareBar } from "../CompareBar/CompareBar.tsx";
import styles from "./Hero.module.css";

const PROMISES = ["Client-side", "Rust → wasm", "Nothing stored"];

export function Hero() {
	return (
		<section className={styles.hero} aria-labelledby="hero-title">
			<div className={styles.column}>
				<p className={styles.eyebrow}>
					<span className={styles.pulse} aria-hidden="true" />
					{PROMISES.join(" · ")}
				</p>
				<h1 className={styles.title} id="hero-title">
					Every change between{" "}
					<span className={styles.marker}>two releases.</span>
				</h1>
				<p className={styles.lead}>
					Pick a package and two versions. diffpack downloads both, unpacks them
					in your browser and shows every file that changed, line by line.
				</p>
				<CompareBar />
			</div>
		</section>
	);
}
