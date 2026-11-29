import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "#/components/ui/icons.tsx";
import { RegistryGlyph } from "#/components/ui/registryIcons.tsx";
import { registryAdapters } from "#/lib/registries/index.ts";
import type { RegistryId } from "#/lib/registries/types.ts";
import { customPicker } from "#/lib/upload/customPicker.ts";
import { CellGrid, cellStyles } from "../Band/Band.tsx";
import styles from "./RegistryCells.module.css";

const EXAMPLES: Record<RegistryId, string> = {
	npm: "react · @types/node",
	crates: "serde · tokio",
	go: "golang.org/x/net",
	pypi: "requests · numpy",
	composer: "laravel/framework",
};

export function RegistryCells() {
	return (
		<CellGrid label="Sources" columns={3}>
			{registryAdapters.map((adapter) => (
				<li key={adapter.id}>
					<Link
						to="/$registry"
						params={{ registry: adapter.id }}
						className={styles.cell}
						data-registry={adapter.id}
						data-testid="registry-tile"
					>
						<CellFace
							id={adapter.id}
							name={adapter.label}
							tagline={adapter.tagline}
							example={EXAMPLES[adapter.id]}
						/>
					</Link>
				</li>
			))}
			<li>
				<button
					type="button"
					className={styles.cell}
					data-registry="custom"
					data-testid="custom-tile"
					onClick={customPicker.open}
				>
					<CellFace
						id="custom"
						name="Your own files"
						tagline="Two archives from your disk"
						example="Drop two archives"
					/>
				</button>
			</li>
		</CellGrid>
	);
}

interface CellFaceProps {
	id: RegistryId | "custom";
	name: string;
	tagline: string;
	example: string;
}

function CellFace({ id, name, tagline, example }: CellFaceProps) {
	return (
		<>
			<span className={styles.glyph}>
				<RegistryGlyph id={id} width="20" height="20" />
			</span>
			<span className={styles.text}>
				<span className={cellStyles.title}>{name}</span>
				<span className={styles.tagline}>{tagline}</span>
			</span>
			<span className={styles.example}>{example}</span>
			<ArrowRightIcon className={styles.arrow} width="16" height="16" />
		</>
	);
}
