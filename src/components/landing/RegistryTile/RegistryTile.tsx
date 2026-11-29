import { Link } from "@tanstack/react-router";
import { ChevronRightIcon } from "#/components/ui/icons.tsx";
import type { RegistryAdapter } from "#/lib/registries/types.ts";
import { customPicker } from "#/lib/upload/customPicker.ts";
import { CUSTOM_SOURCE } from "#/lib/upload/customSource.ts";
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

export function CustomTile() {
	return (
		<button
			type="button"
			className={`${styles.tile} ${styles.button}`}
			data-testid="custom-tile"
			onClick={customPicker.open}
		>
			<TileText
				name={CUSTOM_SOURCE.label}
				tagline="Two files from your disk, diffed in your browser"
				action="Upload"
				insideButton
			/>
		</button>
	);
}

interface TileTextProps {
	name: string;
	tagline: string;
	action: string;
	insideButton?: boolean;
}

function TileText({ name, tagline, action, insideButton }: TileTextProps) {
	const Name = insideButton ? "span" : "h2";
	const Tagline = insideButton ? "span" : "p";

	return (
		<>
			<Name className={styles.name}>{name}</Name>
			<Tagline className={styles.tagline}>{tagline}</Tagline>
			<span className={styles.explore}>
				{action}
				<ChevronRightIcon className={styles.arrow} width="16" height="16" />
			</span>
		</>
	);
}
