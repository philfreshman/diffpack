import type { ComponentProps, ReactNode } from "react";
import styles from "./WorkspaceLayout.module.css";

interface WorkspaceLayoutProps extends ComponentProps<"div"> {
	header: ReactNode;
	tree: ReactNode;
}

export function WorkspaceLayout({
	header,
	tree,
	children,
	...divProps
}: WorkspaceLayoutProps) {
	return (
		<div className={styles.workspace} data-testid="workspace" {...divProps}>
			{header}
			<div className={styles.panes}>
				{tree}
				<main className={styles.body}>{children}</main>
			</div>
		</div>
	);
}

export function WorkspaceSection({ children }: { children: ReactNode }) {
	return (
		<section className={styles.section} data-testid="diff-file">
			{children}
		</section>
	);
}
