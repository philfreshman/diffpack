import { useNavigate } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import type { FormEvent } from "react";
import { Button } from "#/components/ui/Button/Button.tsx";
import { Dialog } from "#/components/ui/Dialog/Dialog.tsx";
import { ArrowRightIcon } from "#/components/ui/icons.tsx";
import { MAX_ARCHIVE_MEGABYTES } from "#/lib/upload/archiveSize.ts";
import { customPicker } from "#/lib/upload/customPicker.ts";
import { comparableArchives } from "#/lib/upload/pickedArchives.ts";
import { ArchiveDrop } from "../ArchiveDrop/ArchiveDrop.tsx";
import styles from "./CustomDialog.module.css";

export function CustomDialog() {
	const navigate = useNavigate();
	const { open, picked } = useSelector(customPicker.store, (state) => state);
	const canCompare = comparableArchives(picked) !== null;

	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (customPicker.compare()) void navigate({ to: "/custom" });
	}

	return (
		<Dialog
			open={open}
			onClose={customPicker.close}
			title="Compare two archives"
			description={`Pick two package archives: .tgz, .tar.gz, .tar or .zip, up to ${MAX_ARCHIVE_MEGABYTES} MB each. They are read in your browser and never leave it.`}
			testId="custom-dialog"
		>
			<form className={styles.form} onSubmit={submit}>
				<div className={styles.pickers}>
					<ArchiveDrop
						side="from"
						label="From"
						file={picked.from}
						onPick={(file) => customPicker.pick("from", file)}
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
						onPick={(file) => customPicker.pick("to", file)}
					/>
				</div>
				<Button
					className={styles.compare}
					variant="primary"
					type="submit"
					disabled={!canCompare}
				>
					Compare
				</Button>
			</form>
		</Dialog>
	);
}
