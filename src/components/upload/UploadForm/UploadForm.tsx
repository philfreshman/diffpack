import { Link } from "@tanstack/react-router";
import type { FormEvent } from "react";
import { ThemeToggle } from "#/components/theme/ThemeToggle/ThemeToggle.tsx";
import { Button } from "#/components/ui/Button/Button.tsx";
import { ArrowRightIcon } from "#/components/ui/icons.tsx";
import { PageTitle } from "#/components/ui/PageTitle/PageTitle.tsx";
import { FailureNotice } from "#/components/workspace/FailureNotice/FailureNotice.tsx";
import type { FailureCode } from "#/lib/failure/failure.ts";
import { MAX_ARCHIVE_MEGABYTES } from "#/lib/upload/archiveSize.ts";
import type { PickedArchives } from "#/lib/upload/pickedArchives.ts";
import type { ArchiveSide } from "#/lib/worker/protocol.ts";
import { ArchiveDrop } from "../ArchiveDrop/ArchiveDrop.tsx";
import styles from "./UploadForm.module.css";

interface UploadFailure {
	message: string | null;
	code: FailureCode | null;
}

interface UploadFormProps {
	picked: PickedArchives;
	canCompare: boolean;
	failure: UploadFailure | null;
	onPick: (side: ArchiveSide, file: File) => void;
	onCompare: () => void;
}

export function UploadForm({
	picked,
	canCompare,
	failure,
	onPick,
	onCompare,
}: UploadFormProps) {
	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (canCompare) onCompare();
	}

	return (
		<main className={styles.page} data-testid="upload-form">
			<ThemeToggle />
			<header className={styles.intro}>
				<PageTitle>Compare two archives</PageTitle>
				<p className={styles.lead}>
					Pick two package archives: .tgz, .tar.gz, .tar or .zip, up to{" "}
					{MAX_ARCHIVE_MEGABYTES} MB each. They are read in your browser and
					never leave it.
				</p>
			</header>
			<form className={styles.form} onSubmit={submit}>
				<div className={styles.pickers}>
					<ArchiveDrop
						side="from"
						label="From"
						file={picked.from}
						onPick={(file) => onPick("from", file)}
					/>
					<ArrowRightIcon
						className={styles.arrow}
						width="16"
						height="16"
						aria-hidden="true"
					/>
					<ArchiveDrop
						side="to"
						label="To"
						file={picked.to}
						onPick={(file) => onPick("to", file)}
					/>
				</div>
				{failure && (
					<FailureNotice
						message={failure.message}
						code={failure.code}
						testId="upload-error"
					/>
				)}
				<Button variant="primary" type="submit" disabled={!canCompare}>
					Compare
				</Button>
			</form>
			<Link className={styles.back} to="/">
				Back to the registries
			</Link>
		</main>
	);
}
