import { Dialog as Base } from "@base-ui/react/dialog";
import type { ReactNode } from "react";
import { IconButton } from "../IconButton/IconButton.tsx";
import { CloseIcon } from "../icons.tsx";
import styles from "./Dialog.module.css";

export interface DialogProps {
	open: boolean;
	onClose: () => void;
	title: string;
	description?: ReactNode;
	testId?: string;
	children: ReactNode;
}

export function Dialog({
	open,
	onClose,
	title,
	description,
	testId,
	children,
}: DialogProps) {
	return (
		<Base.Root
			open={open}
			onOpenChange={(next) => {
				if (!next) onClose();
			}}
		>
			<Base.Portal>
				<Base.Backdrop className={styles.backdrop} />
				<Base.Popup className={styles.popup} data-testid={testId}>
					<div className={styles.head}>
						<Base.Title className={styles.title}>{title}</Base.Title>
						<Base.Close
							className={styles.close}
							render={<IconButton aria-label="Close" />}
						>
							<CloseIcon width="16" height="16" />
						</Base.Close>
					</div>
					{description && (
						<Base.Description className={styles.description}>
							{description}
						</Base.Description>
					)}
					{children}
				</Base.Popup>
			</Base.Portal>
		</Base.Root>
	);
}
