import type { SVGProps } from "react";
import { LineIcon } from "#/components/ui/icons.tsx";
import type { RegistryId } from "#/lib/registries/types.ts";
import { BRAND_MARKS } from "./registryMarks.ts";

const CUSTOM_STAR =
	"M8 1.25 9.3 5.75l4.55-1.12L10.6 8l3.25 3.38-4.55-1.13L8 14.75l-1.3-4.5-4.55 1.13L5.4 8 2.15 4.62 6.7 5.75Z";

export function RegistryGlyph({
	id,
	...svgProps
}: { id: RegistryId | "custom" } & SVGProps<SVGSVGElement>) {
	if (id === "custom") {
		return (
			<LineIcon {...svgProps}>
				<path d={CUSTOM_STAR} />
			</LineIcon>
		);
	}

	return (
		<svg
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="currentColor"
			aria-hidden="true"
			{...svgProps}
		>
			<path d={BRAND_MARKS[id]} />
		</svg>
	);
}
