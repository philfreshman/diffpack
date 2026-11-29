import { Link } from "@tanstack/react-router";
import { type ReactNode, useSyncExternalStore } from "react";
import { IconButton } from "#/components/ui/IconButton/IconButton.tsx";
import { SidebarIcon } from "#/components/ui/icons.tsx";
import { LogoMark } from "#/components/ui/Logo/Logo.tsx";
import { requireAdapter } from "#/lib/registries/index.ts";
import { sidebar } from "#/lib/tree/sidebar.ts";
import type { DiffSlug } from "#/lib/url/slug.ts";
import { PackageCombobox } from "../PackageCombobox/PackageCombobox.tsx";
import { VersionControls } from "../VersionControls/VersionControls.tsx";
import styles from "./WorkspaceHeader.module.css";

export function WorkspaceHeader({ slug }: { slug: DiffSlug }) {
	const adapter = requireAdapter(slug.registry);

	return (
		<WorkspaceHeaderBar>
			<PackageCombobox adapter={adapter} selected={slug.package} />
			<VersionControls adapter={adapter} slug={slug} />
		</WorkspaceHeaderBar>
	);
}

export function WorkspaceHeaderBar({ children }: { children: ReactNode }) {
	const collapsed = useSyncExternalStore(
		sidebar.subscribe,
		sidebar.collapsed,
		() => false,
	);

	return (
		<header className={styles.header}>
			<Link to="/" className={styles.home} aria-label="diffpack home">
				<LogoMark size={24} />
			</Link>
			<IconButton
				className={styles.toggle}
				aria-label="Toggle sidebar"
				aria-expanded={!collapsed}
				title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
				onClick={() => sidebar.toggle()}
			>
				<SidebarIcon className={styles.sidebarIcon} width="16" height="16" />
			</IconButton>
			<div className={styles.controls}>{children}</div>
		</header>
	);
}
