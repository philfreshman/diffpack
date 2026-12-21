import {
	FileStream,
	type FileStreamProps,
} from "#/components/review/FileStream/FileStream.tsx";
import { TreePanel } from "#/components/tree/TreePanel/TreePanel.tsx";
import type { BuildProgress } from "#/lib/session/buildProgress.ts";
import {
	type DiffSessionState,
	diffSession,
} from "#/lib/session/diffSession.ts";
import type { TreeSummary } from "#/lib/session/tree.ts";
import { type DiffSlug, namesComparison } from "#/lib/url/slug.ts";
import { workspaceIntro } from "#/lib/url/workspaceIntro.ts";
import { AsciiTrail } from "../AsciiTrail/AsciiTrail.tsx";
import { DiffProgress } from "../DiffProgress/DiffProgress.tsx";
import { DiffSummary } from "../DiffSummary/DiffSummary.tsx";
import { FailureNotice } from "../FailureNotice/FailureNotice.tsx";
import { FilePane, type FilePaneProps } from "../FilePane/FilePane.tsx";
import type { VulnerabilityFindings } from "../useVulnerabilities.ts";
import { VulnerabilityNotice } from "../VulnerabilityNotice/VulnerabilityNotice.tsx";
import { VulnerabilityReport } from "../VulnerabilityReport/VulnerabilityReport.tsx";
import { WorkspaceHeader } from "../WorkspaceHeader/WorkspaceHeader.tsx";
import {
	WorkspaceLayout,
	WorkspaceSection,
} from "../WorkspaceLayout/WorkspaceLayout.tsx";
import { WorkspaceToolbar } from "../WorkspaceToolbar/WorkspaceToolbar.tsx";
import { useWorkspace, type Workspace } from "./useWorkspace.ts";
import styles from "./DiffWorkspace.module.css";

export function DiffWorkspace({ slug }: { slug: DiffSlug }) {
	const workspace = useWorkspace(slug);
	const { session, links, files, review, reviewFilter, versionsFailure, pane } =
		workspace;

	return (
		// The e2e suites read the parsed URL and the session state from these attributes.
		<WorkspaceLayout
			data-state={session.status}
			data-package={slug.package}
			data-from={slug.from}
			data-to={slug.to}
			data-file={slug.file}
			header={<WorkspaceHeader slug={slug} />}
			tree={
				<TreePanel
					tree={session.tree}
					comparison={links.comparisonPath}
					selectedPath={files.selectedPath}
					onOpenFile={files.showFile}
					viewedPaths={review.viewed}
					hideTests={reviewFilter.hideTests}
				/>
			}
		>
			{versionsFailure && pane !== "progress" && (
				<FailureNotice
					{...versionsFailure}
					testId="versions-error"
					centered={pane === "versions-failure"}
				/>
			)}

			{pane !== "versions-failure" && (
				<ComparisonSection workspace={workspace} />
			)}
		</WorkspaceLayout>
	);
}

function ComparisonSection({ workspace }: { workspace: Workspace }) {
	const { slug, adapter, session, links, files, progress, summary } = workspace;

	return (
		<WorkspaceSection>
			<WorkspaceToolbar {...workspace} />
			{showsIntro(session.status) && (
				<p className={styles.intro} data-testid="workspace-intro">
					{workspaceIntro(adapter, slug)}
				</p>
			)}
			{!files.streaming &&
				showsTrail(session.status, slug, progress, summary) && <AsciiTrail />}
			<ComparisonPane
				slug={slug}
				progress={progress}
				summary={summary}
				streaming={files.streaming}
				stream={streamOf(workspace)}
				file={session.file}
				highlight={workspace.highlight}
				showSigns={workspace.viewer.signs.value}
				autohideScrollbar={workspace.viewer.autohide.value}
				lineLink={workspace.lineLink}
				onClose={links.closeFile}
				shown={workspace.shown}
				tree={session.tree}
				review={workspace.review}
				vulnerabilities={workspace.vulnerabilities}
				fileLink={links.fileLink}
			/>
		</WorkspaceSection>
	);
}

function streamOf({
	session,
	files,
	changed,
	review,
	reviewFilter,
	links,
	viewer,
}: Workspace): StreamProps {
	return {
		comparison: session.key,
		streamRef: files.streamRef,
		files: changed,
		readFile: diffSession.readFile,
		viewed: review.viewed,
		selectedPath: files.selectedPath,
		onViewedChange: review.setViewed,
		onCurrentFileChange: files.onCurrentFileChange,
		onOpenFile: links.openFile,
		onSelectFile: files.pickStreamFile,
		onSelectLine: links.selectStreamLine,
		split: viewer.split.value,
		hideTests: reviewFilter.hideTests.value,
	};
}

function showsIntro(status: DiffSessionState["status"]): boolean {
	return status === "idle" || status === "loading";
}

function showsTrail(
	status: DiffSessionState["status"],
	slug: DiffSlug,
	progress: BuildProgress | null,
	summary: TreeSummary | null,
): boolean {
	const isEmpty = status === "idle" && !namesComparison(slug);
	return isEmpty || progress !== null || summary !== null;
}

type StreamProps = Omit<
	FileStreamProps,
	"showSigns" | "autohideScrollbar" | "highlightTheme"
>;

interface ComparisonPaneProps extends Omit<FilePaneProps, "notice"> {
	slug: DiffSlug;
	progress: BuildProgress | null;
	summary: TreeSummary | null;
	streaming: boolean;
	stream: StreamProps;
	vulnerabilities: VulnerabilityFindings;
	fileLink: (path: string) => string;
}

function ComparisonPane({
	slug,
	progress,
	summary,
	streaming,
	stream,
	vulnerabilities,
	fileLink,
	...filePane
}: ComparisonPaneProps) {
	const { scan, affected } = vulnerabilities;
	if (progress)
		return (
			<DiffProgress
				packageName={slug.package}
				from={slug.from}
				to={slug.to}
				progress={progress}
				osv={scan.status}
			/>
		);
	if (summary && streaming)
		return (
			<FileStream
				{...stream}
				showSigns={filePane.showSigns}
				autohideScrollbar={filePane.autohideScrollbar}
				highlightTheme={filePane.highlight.theme}
			/>
		);
	if (summary)
		return (
			<DiffSummary summary={summary}>
				<VulnerabilityReport
					scan={scan}
					affected={affected}
					from={slug.from}
					to={slug.to}
					fileLink={fileLink}
				/>
			</DiffSummary>
		);
	return (
		<FilePane
			{...filePane}
			notice={(shown) => (
				<VulnerabilityNotice
					path={shown.path}
					lines={shown.lines}
					affected={affected}
					report={scan.report}
					onSelectLine={filePane.lineLink.select}
				/>
			)}
		/>
	);
}
