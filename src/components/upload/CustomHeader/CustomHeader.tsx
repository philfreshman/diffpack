import { Combobox } from "#/components/ui/Combobox/Combobox.tsx";
import { SearchIcon } from "#/components/ui/icons.tsx";
import {
	PACKAGE_LABEL,
	PackageField,
} from "#/components/workspace/PackageCombobox/PackageCombobox.tsx";
import { VersionField } from "#/components/workspace/VersionCombobox/VersionCombobox.tsx";
import { CompareButton } from "#/components/workspace/VersionControls/VersionControls.tsx";
import { WorkspaceHeaderBar } from "#/components/workspace/WorkspaceHeader/WorkspaceHeader.tsx";
import { customPicker } from "#/lib/upload/customPicker.ts";
import { CUSTOM_SOURCE } from "#/lib/upload/customSource.ts";
import type { ArchivePair, ArchiveSide } from "#/lib/worker/protocol.ts";
import comboboxStyles from "#/components/ui/Combobox/Combobox.module.css";
import styles from "./CustomHeader.module.css";

const NO_PACKAGES: readonly string[] = [];

const ARCHIVE_LABELS: Record<ArchiveSide, string> = {
	from: "From Package",
	to: "To Package",
};

function ignore(): void {}

export function CustomHeader({
	archives,
}: {
	archives: ArchivePair<File> | null;
}) {
	return (
		<WorkspaceHeaderBar>
			<PackageField registry={CUSTOM_SOURCE} disabled>
				<Combobox
					label={PACKAGE_LABEL}
					items={NO_PACKAGES}
					inputValue=""
					onInputValueChange={ignore}
					onSelect={ignore}
					itemToText={(name) => name}
					leading={<SearchIcon width="16" height="16" />}
					disabled
				/>
			</PackageField>
			<ArchiveField side="from" file={archives?.from ?? null} />
			<ArchiveField side="to" file={archives?.to ?? null} />
			<CompareButton onClick={customPicker.open} />
		</WorkspaceHeaderBar>
	);
}

function ArchiveField({
	side,
	file,
}: {
	side: ArchiveSide;
	file: File | null;
}) {
	const label = ARCHIVE_LABELS[side];

	return (
		<VersionField label={label}>
			<button
				type="button"
				className={`${comboboxStyles.surface} ${styles.archive}`}
				aria-label={`${label}: ${file?.name ?? "no archive chosen"}. Change archives`}
				title={file?.name}
				data-empty={file ? undefined : true}
				data-testid={`custom-archive-${side}`}
				onClick={customPicker.open}
			>
				<span className={styles.name}>{file?.name ?? "Select archive"}</span>
			</button>
		</VersionField>
	);
}
