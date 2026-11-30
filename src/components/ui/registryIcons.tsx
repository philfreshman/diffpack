import type { SVGProps } from "react";
import { LineIcon } from "#/components/ui/icons.tsx";
import type { RegistryId } from "#/lib/registries/types.ts";
import { BRAND_MARKS } from "./registryMarks.ts";
import styles from "./registryIcons.module.css";

const UPLOAD = "M8 10.25v-8M4.75 5.5 8 2.25l3.25 3.25M2.25 10v3.75h11.5V10";

export function RegistryGlyph({
	id,
	className,
	...props
}: { id: RegistryId | "custom" } & SVGProps<SVGSVGElement>) {
	const svgProps = {
		...props,
		className: className ? `${styles.glyph} ${className}` : styles.glyph,
		"data-registry": id,
	};

	if (id === "custom") {
		return (
			<LineIcon {...svgProps}>
				<path d={UPLOAD} />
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
			{BRAND_MARKS[id].map((layer) => (
				<path
					key={layer.d}
					d={layer.d}
					className={layer.tone ? styles[layer.tone] : undefined}
				/>
			))}
		</svg>
	);
}
