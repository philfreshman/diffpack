import { useNavigate } from "@tanstack/react-router";
import { type ReactNode, useRef } from "react";
import { useStateResetOn } from "#/components/lifecycle/useStateResetOn.ts";
import { useSetting } from "#/components/storage/useSetting.ts";
import { Combobox } from "#/components/ui/Combobox/Combobox.tsx";
import { SearchIcon } from "#/components/ui/icons.tsx";
import { Kbd } from "#/components/ui/Kbd/Kbd.tsx";
import { Spinner } from "#/components/ui/Spinner/Spinner.tsx";
import { useKeyShortcut } from "#/components/ui/useKeyShortcut.ts";
import { HomeMark } from "#/components/workspace/HomeMark/HomeMark.tsx";
import type { RegistryAdapter } from "#/lib/registries/types.ts";
import { addToHistory } from "#/lib/storage/searchHistory.ts";
import { searchHistory } from "#/lib/storage/settings.ts";
import { buildPath } from "#/lib/url/slug.ts";
import {
	RegistrySwitcher,
	type SwitcherChoice,
} from "../RegistrySwitcher/RegistrySwitcher.tsx";
import { usePackageSearch } from "../usePackageSearch.ts";
import styles from "./PackageCombobox.module.css";

const SHORTCUT = "/";

export const PACKAGE_LABEL = "Package Name";

export interface PackageComboboxProps {
	adapter: RegistryAdapter;
	selected: string;
}

export function PackageCombobox({ adapter, selected }: PackageComboboxProps) {
	const {
		input,
		inputValue,
		setInputValue,
		items,
		loading,
		searching,
		choose,
	} = usePackagePicker(adapter, selected);
	const state = selected ? "selected" : loading ? "searching" : "idle";

	return (
		<PackageField registry={adapter}>
			<Combobox
				label={PACKAGE_LABEL}
				items={items}
				inputValue={inputValue}
				onInputValueChange={setInputValue}
				onSelect={(item) => choose(item.name)}
				// Reaches a Go module that pkg.go.dev's search does not list, by its exact path.
				onSubmitText={choose}
				itemToText={(item) => item.name}
				renderItem={(item) => (
					<>
						<strong className={styles.name}>{item.name}</strong>
						{item.description ? (
							<span className={styles.description}>{item.description}</span>
						) : null}
					</>
				)}
				// Local filtering would hide results whose name lacks the typed text.
				filter={null}
				loading={loading}
				loadingMessage="Searching…"
				emptyMessage={searching ? "No packages found" : "Type to search"}
				placeholder={adapter.capabilities.searchPlaceholder}
				leading={<SearchIcon width="16" height="16" />}
				trailing={<SearchState state={state} />}
				inputRef={input}
				keyShortcut={SHORTCUT}
			/>
		</PackageField>
	);
}

interface PackageFieldProps {
	registry: SwitcherChoice;
	disabled?: boolean;
	children: ReactNode;
}

export function PackageField({
	registry,
	disabled,
	children,
}: PackageFieldProps) {
	return (
		<div className={styles.field}>
			<RegistrySwitcher selected={registry} leading={<HomeMark />} />
			<div className={styles.search} data-disabled={disabled || undefined}>
				<span className={styles.label}>{PACKAGE_LABEL}</span>
				{children}
			</div>
		</div>
	);
}

function usePackagePicker(adapter: RegistryAdapter, selected: string) {
	const navigate = useNavigate();
	const [inputValue, setInputValue] = useStateResetOn(
		() => selected,
		[selected],
	);
	// localStorage, so history is empty until after hydration.
	const history = useSetting(searchHistory(adapter.id));

	const input = useShortcutFocus();

	const { results, loading, searching } = usePackageSearch(adapter, inputValue);
	const items = searching ? results : history.value;

	function choose(name: string) {
		const trimmed = name.trim();
		if (!trimmed) return;

		const entry = results.find((result) => result.name === trimmed) ?? {
			name: trimmed,
		};
		history.set(addToHistory(history.value, entry));

		setInputValue(trimmed);
		void navigate({ to: buildPath(adapter, { package: trimmed }) });
	}

	return {
		input,
		inputValue,
		setInputValue,
		items,
		loading,
		searching,
		choose,
	};
}

function useShortcutFocus() {
	const input = useRef<HTMLInputElement>(null);
	useKeyShortcut(SHORTCUT, () => {
		input.current?.focus();
		input.current?.select();
	});

	return input;
}

// The test id is needed because an open popup makes this slot inert, leaving
// no accessible role to find it by.
function SearchState({ state }: { state: "selected" | "searching" | "idle" }) {
	return (
		<span
			className={styles.trailing}
			data-testid="package-search-state"
			data-state={state}
		>
			{state === "searching" && <Spinner label="Searching packages" />}
			<Kbd className={styles.shortcut} keys={SHORTCUT} />
		</span>
	);
}
