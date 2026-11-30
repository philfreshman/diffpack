import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

export function LineIcon({ children, ...props }: IconProps) {
	return (
		<svg
			width="16"
			height="16"
			viewBox="0 0 16 16"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.5"
			strokeLinecap="square"
			strokeLinejoin="miter"
			aria-hidden="true"
			{...props}
		>
			{children}
		</svg>
	);
}

const FILE_OUTLINE = "M3.25 1.75h6l3.5 3.5v9H3.25Z";
const DASH_STARTS = [2.25, 7.25, 12.25];

function dashedRule(y: number): string {
	return DASH_STARTS.map((x) => `M${x} ${y}h1.5`).join("");
}

export function SunIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<circle cx="8" cy="8" r="2.75" />
			<path d="M8 1.25v1.25M8 13.5v1.25M1.25 8H2.5M13.5 8h1.25M3.23 3.23l.88.88M11.89 11.89l.88.88M3.23 12.77l.88-.88M11.89 4.11l.88-.88" />
		</LineIcon>
	);
}

export function MoonIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="M13.25 9.75A5.5 5.5 0 1 1 6.25 2.75a5 5 0 0 0 7 7Z" />
		</LineIcon>
	);
}

export function SystemIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="M1.75 2.75h12.5v8H1.75ZM5.25 13.75h5.5M8 10.75v3" />
		</LineIcon>
	);
}

export function ArrowRightIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="M2.25 8h10M9 3.75 13.25 8 9 12.25" />
		</LineIcon>
	);
}

export function ArrowLeftIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="M13.75 8h-10M7 3.75 2.75 8 7 12.25" />
		</LineIcon>
	);
}

export function ArrowUpIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="M8 13.75v-10M3.75 7 8 2.75 12.25 7" />
		</LineIcon>
	);
}

export function ArrowDownIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="M8 2.25v10M3.75 9 8 13.25 12.25 9" />
		</LineIcon>
	);
}

export function GithubIcon(props: IconProps) {
	return (
		<LineIcon strokeLinejoin="round" strokeLinecap="round" {...props}>
			<path d="M6 14.25v-1.9c0-.75.25-1.3.7-1.7-2.2-.25-4-1.15-4-3.95 0-.85.3-1.6.85-2.2-.1-.55-.15-1.35.2-2.25 0 0 .75-.2 2.3.85a7.4 7.4 0 0 1 3.9 0c1.55-1.05 2.3-.85 2.3-.85.35.9.3 1.7.2 2.25.55.6.85 1.35.85 2.2 0 2.8-1.8 3.7-4 3.95.45.4.7 1 .7 1.7v1.9" />
			<path d="M6 12.6c-2.1.6-2.6-.9-3.5-1.15" />
		</LineIcon>
	);
}

export function SearchIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<circle cx="7" cy="7" r="4.5" />
			<path d="m10.5 10.5 3.25 3.25" />
		</LineIcon>
	);
}

export function CheckIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="m2.75 8.5 3.25 3.25 7.25-7.5" />
		</LineIcon>
	);
}

export function CloseIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="m3.75 3.75 8.5 8.5M12.25 3.75l-8.5 8.5" />
		</LineIcon>
	);
}

export function DownloadIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="M8 2.25v7.5M4.5 6.75 8 10.25l3.5-3.5M2.75 13.25h10.5" />
		</LineIcon>
	);
}

export function ExternalLinkIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="M9.75 2.75h3.5v3.5M12.75 3.25 7.75 8.25M11.25 9.5v3.75h-8.5v-8.5H6.5" />
		</LineIcon>
	);
}

export function DotsVerticalIcon(props: IconProps) {
	return (
		<LineIcon fill="currentColor" stroke="none" {...props}>
			<rect x="7" y="2" width="2" height="2" />
			<rect x="7" y="7" width="2" height="2" />
			<rect x="7" y="12" width="2" height="2" />
		</LineIcon>
	);
}

export function ChevronRightIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="m6 3.75 4.25 4.25L6 12.25" />
		</LineIcon>
	);
}

export function ChevronDownIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="M3.75 6 8 10.25 12.25 6" />
		</LineIcon>
	);
}

export function FolderIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="M1.75 2.75h4.5l1.5 1.75h6.5v8.75H1.75Z" />
		</LineIcon>
	);
}

export function FolderOpenIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="M12.75 6.75V4.5h-5l-1.5-1.75h-4.5v10.5h10.5l2.25-6.5H4l-2.25 6.5" />
		</LineIcon>
	);
}

export function FileDiffIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d={FILE_OUTLINE} />
			<path d="M8 5.25v3.5M6.25 7h3.5M6.25 11.25h3.5" />
		</LineIcon>
	);
}

export function FileAddedIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d={FILE_OUTLINE} />
			<path d="M8 7v4.5M5.75 9.25h4.5" />
		</LineIcon>
	);
}

export function FileRemovedIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d={FILE_OUTLINE} />
			<path d="M5.75 9.25h4.5" />
		</LineIcon>
	);
}

export function FileIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d={FILE_OUTLINE} />
			<path d="M9 2v3.5h3.5" />
		</LineIcon>
	);
}

export function FilesIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="M5.75 1.75h4.75l3 3v7.5H5.75Z" />
			<path d="M10.25 2v3h3M2.75 4.75v9.5h7.5" />
		</LineIcon>
	);
}

export function FoldDownIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d={`M8 2.25v6.5M5 6l3 3 3-3${dashedRule(13)}`} />
		</LineIcon>
	);
}

export function FoldUpIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d={`M8 13.75v-6.5M5 10l3-3 3 3${dashedRule(3)}`} />
		</LineIcon>
	);
}

export function SplitViewIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="M1.75 2.75h12.5v10.5H1.75ZM8 2.75v10.5" />
		</LineIcon>
	);
}

export function UnifiedViewIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="M1.75 2.75h12.5v10.5H1.75ZM1.75 8h12.5" />
		</LineIcon>
	);
}

export function FoldIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path
				d={`M8 1.5v3M5.75 3 8 5.25 10.25 3M8 14.5v-3M5.75 13 8 10.75 10.25 13${dashedRule(8)}`}
			/>
		</LineIcon>
	);
}

export function UnfoldIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path
				d={`M8 2v3.25M5.75 4.25 8 2l2.25 2.25M8 14v-3.25M5.75 11.75 8 14l2.25-2.25${dashedRule(8)}`}
			/>
		</LineIcon>
	);
}

export function SettingsIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="M6.76 1.62h2.48l.31 1.89 1.57.91 1.79-.68 1.24 2.14-1.49 1.21v1.82l1.49 1.21-1.24 2.14-1.79-.68-1.57.91-.31 1.89H6.76l-.31-1.89-1.57-.91-1.79.68-1.24-2.14 1.49-1.21V7.09L1.85 5.88l1.24-2.14 1.79.68 1.57-.91Z" />
			<circle cx="8" cy="8" r="1.75" />
		</LineIcon>
	);
}

export function ChevronLeftIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="M10 3.75 5.75 8 10 12.25" />
		</LineIcon>
	);
}

export function ChevronsUpDownIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="m4.75 10 3.25 3.25L11.25 10M4.75 6 8 2.75 11.25 6" />
		</LineIcon>
	);
}

export function SidebarIcon(props: IconProps) {
	return (
		<LineIcon {...props}>
			<path d="M1.75 2.75h12.5v10.5H1.75ZM6 2.75v10.5" />
		</LineIcon>
	);
}
