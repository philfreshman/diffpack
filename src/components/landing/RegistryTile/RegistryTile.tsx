import { Link } from "@tanstack/react-router";
import { ChevronRightIcon } from "#/components/ui/icons.tsx";
import type { RegistryAdapter } from "#/lib/registries/types.ts";
import styles from "./RegistryTile.module.css";

export function RegistryTile({ adapter }: { adapter: RegistryAdapter }) {
	return (
		<Link
			to="/$registry"
			params={{ registry: adapter.id }}
			className={styles.tile}
			data-registry={adapter.id}
			data-testid="registry-tile"
		>
			<TileText
				name={adapter.label}
				tagline={adapter.tagline}
				action="Explore"
			/>
		</Link>
	);
}

export function UploadTile() {
	return (
		<Link to="/upload" className={styles.tile} data-testid="upload-tile">
			<TileText
				name="Archives"
				tagline="Two files from your disk, diffed in your browser"
				action="Upload"
			/>
		</Link>
	);
}

interface TileTextProps {
	name: string;
	tagline: string;
	action: string;
}

function TileText({ name, tagline, action }: TileTextProps) {
	return (
		<>
			<h2 className={styles.name}>{name}</h2>
			<p className={styles.tagline}>{tagline}</p>
			<span className={styles.explore}>
				{action}
				<ChevronRightIcon className={styles.arrow} width="16" height="16" />
			</span>
		</>
	);
}
