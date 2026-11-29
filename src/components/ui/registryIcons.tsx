import type { ReactNode, SVGProps } from "react";
import { LineIcon } from "#/components/ui/icons.tsx";
import type { RegistryId } from "#/lib/registries/types.ts";

type GlyphId = RegistryId | "custom";

const GLYPHS: Record<GlyphId, ReactNode> = {
	npm: <path d="M1.75 3.75h12.5v8.5H1.75ZM5.25 12.25v-5h5.5v5M8 7.25v5" />,
	crates: (
		<path d="M8 1.75 13.75 5v6.25L8 14.5l-5.75-3.25V5ZM2.25 5 8 8.25 13.75 5M8 8.25v6.25" />
	),
	go: (
		<path d="M1.75 5.25h2.5M1.75 10.75h2.5M5.5 8c1.4-2.5 2.85-2.5 4.25 0s2.85 2.5 4.25 0M11.5 5.25 14 8l-2.5 2.75" />
	),
	pypi: (
		<path d="M2.75 10.25v-4h7.5v-3.5h-5v3.5M13.25 5.75v4h-7.5v3.5h5v-3.5" />
	),
	composer: (
		<>
			<path d="M5.5 11.5V4.25l7-1.5V10" />
			<circle cx="3.75" cy="11.75" r="1.75" fill="currentColor" stroke="none" />
			<circle
				cx="10.75"
				cy="10.25"
				r="1.75"
				fill="currentColor"
				stroke="none"
			/>
		</>
	),
	custom: (
		<path d="M8 1.25 9.3 5.75l4.55-1.12L10.6 8l3.25 3.38-4.55-1.13L8 14.75l-1.3-4.5-4.55 1.13L5.4 8 2.15 4.62 6.7 5.75Z" />
	),
};

export function RegistryGlyph({
	id,
	...svgProps
}: { id: GlyphId } & SVGProps<SVGSVGElement>) {
	return <LineIcon {...svgProps}>{GLYPHS[id]}</LineIcon>;
}
