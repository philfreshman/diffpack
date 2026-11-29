import { GithubIcon } from "#/components/ui/icons.tsx";
import { LogoMark } from "#/components/ui/Logo/Logo.tsx";
import { REPOSITORY_URL } from "../SiteHeader/repository.ts";
import styles from "./SiteFooter.module.css";

export function SiteFooter() {
	return (
		<footer className={styles.footer}>
			<div className={styles.column}>
				<LogoMark size={96} className={styles.mark} />
				<div className={styles.text}>
					<p className={styles.line}>
						Read the change before you ship the upgrade.
					</p>
					<a
						className={styles.repo}
						href={REPOSITORY_URL}
						target="_blank"
						rel="noopener noreferrer"
					>
						<GithubIcon width="16" height="16" />
						diffpack on GitHub
					</a>
				</div>
			</div>
		</footer>
	);
}
