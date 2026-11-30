import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useStateResetOn } from "#/components/lifecycle/useStateResetOn.ts";
import { useSetting } from "#/components/storage/useSetting.ts";
import { usePackageSearch } from "#/components/workspace/usePackageSearch.ts";
import { useVersions } from "#/components/workspace/useVersions.ts";
import {
	resolveSelection,
	type VersionSelection,
} from "#/components/workspace/versionSelection.ts";
import { requireAdapter } from "#/lib/registries/index.ts";
import type { RegistryAdapter, RegistryId } from "#/lib/registries/types.ts";
import { diffSession } from "#/lib/session/diffSession.ts";
import { addToHistory } from "#/lib/storage/searchHistory.ts";
import { searchHistory } from "#/lib/storage/settings.ts";
import { buildPath } from "#/lib/url/slug.ts";

export interface ComparisonSample {
	registry: RegistryId;
	package: string;
	from: string;
	to: string;
}

const DEFAULT_ADAPTER = requireAdapter("npm");

const NO_PREFERENCE: Partial<VersionSelection> = {};

export function useCompareDraft() {
	const navigate = useNavigate();
	const [adapter, setAdapter] = useState<RegistryAdapter>(DEFAULT_ADAPTER);
	const [packageName, setPackageName] = useState("");
	const [inputValue, setInputValue] = useState("");
	const [preferred, setPreferred] = useState(NO_PREFERENCE);

	const history = useSetting(searchHistory(adapter.id));
	const search = usePackageSearch(adapter, inputValue);
	const versions = useVersions(adapter, packageName);
	const [selection, setSelection] = useStateResetOn(
		() => resolveSelection(versions.list, preferred),
		[versions.list, preferred],
	);

	const { from, to } = selection;
	const ready = Boolean(packageName && from && to);
	const target = buildPath(adapter, { package: packageName, from, to });

	useWarmComparison({ ready, target, adapter, packageName, from, to });

	function startOver(next: RegistryAdapter, name: string) {
		setAdapter(next);
		setPackageName(name);
		setInputValue(name);
	}

	function chooseRegistry(next: RegistryAdapter) {
		startOver(next, "");
		setPreferred(NO_PREFERENCE);
	}

	function editPackage(text: string) {
		setInputValue(text);
		setPackageName((chosen) => (text.trim() === chosen ? chosen : ""));
	}

	function choosePackage(name: string) {
		const trimmed = name.trim();
		if (!trimmed) return;

		const entry = search.results.find((result) => result.name === trimmed) ?? {
			name: trimmed,
		};
		history.set(addToHistory(history.value, entry));
		startOver(adapter, trimmed);
		setPreferred(NO_PREFERENCE);
	}

	function fill(sample: ComparisonSample) {
		startOver(requireAdapter(sample.registry), sample.package);
		setPreferred({ from: sample.from, to: sample.to });
	}

	function chooseFrom(version: string) {
		setSelection((current) => ({ ...current, from: version }));
	}

	function chooseTo(version: string) {
		setSelection((current) => ({ ...current, to: version }));
	}

	function compare() {
		if (!ready) return;
		void navigate({ to: target, viewTransition: false });
	}

	return {
		adapter,
		packageName,
		inputValue,
		suggestions: search.searching ? search.results : history.value,
		searchLoading: search.loading,
		searching: search.searching,
		versions,
		from,
		to,
		ready,
		chooseRegistry,
		editPackage,
		choosePackage,
		chooseFrom,
		chooseTo,
		fill,
		compare,
	};
}

interface WarmTarget {
	ready: boolean;
	target: string;
	adapter: RegistryAdapter;
	packageName: string;
	from: string;
	to: string;
}

function useWarmComparison({
	ready,
	target,
	adapter,
	packageName,
	from,
	to,
}: WarmTarget) {
	const router = useRouter();
	const registry = adapter.id;

	useEffect(() => {
		if (!ready) return;
		void router.preloadRoute({ to: target });
		diffSession.prefetch({ registry, pkg: packageName, from, to });
	}, [router, ready, target, registry, packageName, from, to]);
}
