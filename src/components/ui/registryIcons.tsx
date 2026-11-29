import type { ReactNode, SVGProps } from "react";
import { LineIcon } from "#/components/ui/icons.tsx";
import type { RegistryId } from "#/lib/registries/types.ts";
import { BRAND_MARKS, type BrandMarkId } from "./registryMarks.ts";

type GlyphId = RegistryId | "custom";

type LineGlyphId = Exclude<GlyphId, BrandMarkId>;

const LINE_GLYPHS: Record<LineGlyphId, ReactNode> = {
	pypi: (
		<path d="M2.75 10.25v-4h7.5v-3.5h-5v3.5M13.25 5.75v4h-7.5v3.5h5v-3.5" />
	),
	custom: (
		<path d="M8 1.25 9.3 5.75l4.55-1.12L10.6 8l3.25 3.38-4.55-1.13L8 14.75l-1.3-4.5-4.55 1.13L5.4 8 2.15 4.62 6.7 5.75Z" />
	),
};

export function RegistryGlyph({
	id,
	...svgProps
}: { id: GlyphId } & SVGProps<SVGSVGElement>) {
	if (isBrandMark(id))
		return <BrandMark mark={BRAND_MARKS[id]} {...svgProps} />;
	return <LineIcon {...svgProps}>{LINE_GLYPHS[id]}</LineIcon>;
}

function isBrandMark(id: GlyphId): id is BrandMarkId {
	return id in BRAND_MARKS;
}

function BrandMark({
	mark,
	...svgProps
}: { mark: string } & SVGProps<SVGSVGElement>) {
	return (
		<svg
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="currentColor"
			aria-hidden="true"
			{...svgProps}
		>
			<path d={mark} />
		</svg>
	);
}
