import { Link } from "@tanstack/react-router";
import { ThemeToggle } from "#/components/theme/ThemeToggle/ThemeToggle.tsx";
import { GithubIcon } from "#/components/ui/icons.tsx";
import { Wordmark } from "#/components/ui/Logo/Logo.tsx";
import { customPicker } from "#/lib/upload/customPicker.ts";
import { REPOSITORY_URL } from "./repository.ts";
import styles from "./SiteHeader.module.css";

export function SiteHeader() {
	return (
		<header className={styles.header}>
			<div className={styles.column}>
				<Link to="/" className={styles.home} aria-label="diffpack home">
					<Wordmark />
				</Link>
				<nav className={styles.nav} aria-label="Site">
					<a className={styles.link} href="#how-it-works">
						How it works
					</a>
					<button
						type="button"
						className={styles.link}
						onClick={customPicker.open}
					>
						Your own files
					</button>
					<a
						className={styles.link}
						href={REPOSITORY_URL}
						target="_blank"
						rel="noopener noreferrer"
						aria-label="Source code on GitHub"
					>
						<GithubIcon width="16" height="16" />
					</a>
					<ThemeToggle placement="inline" />
				</nav>
			</div>
		</header>
	);
}
