import { Button } from "#/components/ui/Button/Button.tsx";
import { Combobox } from "#/components/ui/Combobox/Combobox.tsx";
import { ArrowRightIcon } from "#/components/ui/icons.tsx";
import { RegistryGlyph } from "#/components/ui/registryIcons.tsx";
import { Spinner } from "#/components/ui/Spinner/Spinner.tsx";
import { VersionCombobox } from "#/components/workspace/VersionCombobox/VersionCombobox.tsx";
import { RegistryRoller } from "./RegistryRoller.tsx";
import { SAMPLES } from "./samples.ts";
import { type ComparisonSample, useCompareDraft } from "./useCompareDraft.ts";
import { useEngagement } from "./useEngagement.ts";
import styles from "./CompareBar.module.css";

export function CompareBar() {
	const draft = useCompareDraft();
	const { barRef, engaged } = useEngagement();
	const rolling = !engaged && draft.inputValue === "";

	return (
		<div className={styles.block}>
			<div
				className={styles.bar}
				role="group"
				aria-label="Compare two versions of a package"
				data-testid="compare-bar"
				ref={barRef}
			>
				<div className={`${styles.segment} ${styles.registry}`}>
					<RegistryRoller
						selected={draft.adapter}
						rolling={rolling}
						onChoose={draft.chooseRegistry}
					/>
				</div>
				<div className={`${styles.segment} ${styles.package}`}>
					<span className={styles.segmentLabel} aria-hidden="true">
						Package
					</span>
					<Combobox
						label="Package name"
						items={draft.suggestions}
						inputValue={draft.inputValue}
						onInputValueChange={draft.editPackage}
						onSelect={(item) => draft.choosePackage(item.name)}
						onSubmitText={draft.choosePackage}
						itemToText={(item) => item.name}
						renderItem={(item) => (
							<>
								<strong className={styles.suggestionName}>{item.name}</strong>
								{item.description ? (
									<span className={styles.suggestionDescription}>
										{item.description}
									</span>
								) : null}
							</>
						)}
						filter={null}
						loading={draft.searchLoading}
						loadingMessage="Searching…"
						emptyMessage={
							draft.searching ? "No packages found" : "Type to search"
						}
						placeholder={
							rolling
								? "Search a package…"
								: draft.adapter.capabilities.searchPlaceholder
						}
						trailing={
							draft.searchLoading ? (
								<Spinner label="Searching packages" />
							) : null
						}
					/>
				</div>
				<div className={`${styles.segment} ${styles.from}`}>
					<VersionCombobox
						label="From"
						appearance="bare"
						versions={draft.versions.list}
						value={draft.from}
						onChange={draft.chooseFrom}
						loading={draft.versions.loading}
						unavailable={draft.versions.error !== null}
					/>
				</div>
				<ArrowRightIcon
					className={styles.arrow}
					width="16"
					height="16"
					aria-hidden="true"
				/>
				<div className={`${styles.segment} ${styles.to}`}>
					<VersionCombobox
						label="To"
						appearance="bare"
						versions={draft.versions.list}
						value={draft.to}
						onChange={draft.chooseTo}
						loading={draft.versions.loading}
						unavailable={draft.versions.error !== null}
					/>
				</div>
				<Button
					className={styles.compare}
					variant="primary"
					disabled={!draft.ready}
					onClick={draft.compare}
					data-testid="compare-button"
				>
					Compare
				</Button>
			</div>
			<SampleList onPick={draft.fill} />
		</div>
	);
}

function SampleList({
	onPick,
}: {
	onPick: (sample: ComparisonSample) => void;
}) {
	return (
		<div className={styles.samples}>
			<span className={styles.samplesLabel}>Try</span>
			<ul className={styles.sampleList}>
				{SAMPLES.map((sample) => (
					<li key={sample.package}>
						<button
							type="button"
							className={styles.sample}
							onClick={() => onPick(sample)}
						>
							<RegistryGlyph id={sample.registry} width="14" height="14" />
							<span className={styles.sampleName}>{sample.package}</span>
							<span className={styles.sampleVersions}>
								{sample.from} → {sample.to}
							</span>
						</button>
					</li>
				))}
			</ul>
		</div>
	);
}
