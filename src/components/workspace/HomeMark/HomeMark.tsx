import { Link } from "@tanstack/react-router";
import { LogoMark } from "#/components/ui/Logo/Logo.tsx";
import styles from "./HomeMark.module.css";

export function HomeMark() {
	return (
		<Link to="/" className={styles.home} aria-label="diffpack home">
			<LogoMark size={24} />
		</Link>
	);
}
