import type { CSSProperties } from "react";
import { CheckIcon, ChevronsUpDownIcon } from "#/components/ui/icons.tsx";
import { Menu, MenuItem } from "#/components/ui/Menu/Menu.tsx";
import { RegistryGlyph } from "#/components/ui/registryIcons.tsx";
import { registryAdapters } from "#/lib/registries/index.ts";
import type { RegistryAdapter, RegistryId } from "#/lib/registries/types.ts";
import { customPicker } from "#/lib/upload/customPicker.ts";
import { CUSTOM_SOURCE } from "#/lib/upload/customSource.ts";
import { useRoll } from "./useRoll.ts";
import comboboxStyles from "#/components/ui/Combobox/Combobox.module.css";
import styles from "./RegistryRoller.module.css";

interface RollerChoice {
	id: RegistryId | typeof CUSTOM_SOURCE.id;
	label: string;
}

const FACES: readonly RollerChoice[] = [...registryAdapters, CUSTOM_SOURCE];

interface StripFace extends RollerChoice {
	key: string;
}

const [FIRST_FACE] = FACES;

const STRIP: readonly StripFace[] = [
	...FACES.map((face) => ({ ...face, key: face.id })),
	...(FIRST_FACE ? [{ ...FIRST_FACE, key: "first-face-copy" }] : []),
];

export interface RegistryRollerProps {
	selected: RegistryAdapter;
	rolling: boolean;
	onChoose: (adapter: RegistryAdapter) => void;
}

export function RegistryRoller({
	selected,
	rolling,
	onChoose,
}: RegistryRollerProps) {
	const parkedAt = rolling
		? null
		: FACES.findIndex((face) => face.id === selected.id);
	const roll = useRoll(FACES.length, parkedAt);

	const stripStyle = {
		"--roll-step": roll.step,
		"--roll-faces": STRIP.length,
	} as CSSProperties;

	return (
		<Menu
			label={`Registry: ${selected.label}. Switch registry`}
			triggerClassName={`${comboboxStyles.surface} ${styles.trigger}`}
			trigger={
				<>
					<span className={styles.window} data-testid="registry-roller">
						<span
							className={styles.strip}
							style={stripStyle}
							data-snapping={roll.snapping || undefined}
							onTransitionEnd={roll.finishStep}
						>
							{STRIP.map((face) => (
								<RollerFace key={face.key} face={face} />
							))}
						</span>
					</span>
					<ChevronsUpDownIcon
						className={styles.chevrons}
						width="16"
						height="16"
					/>
				</>
			}
		>
			{registryAdapters.map((adapter) => (
				<MenuItem key={adapter.id} onClick={() => onChoose(adapter)}>
					<ChoiceRow choice={adapter} checked={adapter.id === selected.id} />
				</MenuItem>
			))}
			<MenuItem onClick={customPicker.open}>
				<ChoiceRow choice={CUSTOM_SOURCE} checked={false} />
			</MenuItem>
		</Menu>
	);
}

function RollerFace({ face }: { face: RollerChoice }) {
	return (
		<span className={styles.face}>
			<RegistryGlyph id={face.id} width="16" height="16" />
			<span className={styles.faceLabel}>{face.label}</span>
		</span>
	);
}

function ChoiceRow({
	choice,
	checked,
}: {
	choice: RollerChoice;
	checked: boolean;
}) {
	return (
		<span className={styles.choice}>
			<RegistryGlyph id={choice.id} width="16" height="16" />
			<span className={styles.choiceLabel}>{choice.label}</span>
			{checked && <CheckIcon width="16" height="16" />}
		</span>
	);
}
