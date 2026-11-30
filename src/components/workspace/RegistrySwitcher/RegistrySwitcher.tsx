import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { CheckIcon, ChevronsUpDownIcon } from "#/components/ui/icons.tsx";
import { Menu, MenuItem, MenuLinkItem } from "#/components/ui/Menu/Menu.tsx";
import { registryAdapters } from "#/lib/registries/index.ts";
import { customPicker } from "#/lib/upload/customPicker.ts";
import { CUSTOM_SOURCE } from "#/lib/upload/customSource.ts";
import comboboxStyles from "#/components/ui/Combobox/Combobox.module.css";
import styles from "./RegistrySwitcher.module.css";

export interface SwitcherChoice {
	id: string;
	label: string;
}

const CHOICES: readonly SwitcherChoice[] = [...registryAdapters, CUSTOM_SOURCE];

export interface RegistrySwitcherProps {
	selected: SwitcherChoice;
	leading?: ReactNode;
}

export function RegistrySwitcher({ selected, leading }: RegistrySwitcherProps) {
	return (
		<div className={styles.slot}>
			<WidestTriggerSpace leading={leading} />
			<div className={styles.chosen}>
				{leading}
				<Menu
					label={`Registry: ${selected.label}. Switch registry`}
					triggerClassName={`${comboboxStyles.surface} ${styles.trigger}`}
					trigger={<TriggerFace choice={selected} />}
				>
					{registryAdapters.map((adapter) => (
						<MenuLinkItem
							key={adapter.id}
							render={
								<Link to="/$registry" params={{ registry: adapter.id }} />
							}
						>
							<ChoiceLabel choice={adapter} selected={selected} />
						</MenuLinkItem>
					))}
					<MenuItem onClick={customPicker.open}>
						<ChoiceLabel choice={CUSTOM_SOURCE} selected={selected} />
					</MenuItem>
				</Menu>
			</div>
		</div>
	);
}

function ChoiceLabel({
	choice,
	selected,
}: {
	choice: SwitcherChoice;
	selected: SwitcherChoice;
}): ReactNode {
	return (
		<>
			<span className={styles.option}>{choice.label}</span>
			{choice.id === selected.id && <CheckIcon width="16" height="16" />}
		</>
	);
}

function WidestTriggerSpace({ leading }: { leading: ReactNode }) {
	return CHOICES.map((choice) => (
		<span key={choice.id} className={styles.spacerRow} aria-hidden="true">
			{leading}
			<span className={`${comboboxStyles.surface} ${styles.spacer}`}>
				<TriggerFace choice={choice} />
			</span>
		</span>
	));
}

function TriggerFace({ choice }: { choice: SwitcherChoice }) {
	return (
		<>
			<span className={styles.label}>{choice.label}</span>
			<ChevronsUpDownIcon className={styles.chevrons} width="16" height="16" />
		</>
	);
}
