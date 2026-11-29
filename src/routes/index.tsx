import { createFileRoute } from "@tanstack/react-router";
import { Band } from "#/components/landing/Band/Band.tsx";
import { DiffStack } from "#/components/landing/DiffStack/DiffStack.tsx";
import { FactStrip } from "#/components/landing/FactStrip/FactStrip.tsx";
import { Hero } from "#/components/landing/Hero/Hero.tsx";
import { OutputAnatomy } from "#/components/landing/OutputAnatomy/OutputAnatomy.tsx";
import { RegistryCells } from "#/components/landing/RegistryCells/RegistryCells.tsx";
import { SiteFooter } from "#/components/landing/SiteFooter/SiteFooter.tsx";
import { SiteHeader } from "#/components/landing/SiteHeader/SiteHeader.tsx";
import { homeHead } from "#/lib/url/homeHead.ts";

export const Route = createFileRoute("/")({
	head: homeHead,
	component: Home,
});

function Home() {
	return (
		<>
			<SiteHeader />
			<main>
				<Hero />
				<Band
					tone="stage"
					id="how-it-works"
					label="01 / How it works"
					title="Two tarballs in. One diff out."
					lead="Both versions are fetched, unpacked and compared by a Rust engine compiled to WebAssembly, right here in your tab."
				>
					<DiffStack />
				</Band>
				<Band
					id="what-you-get"
					label="02 / What you get"
					title="Read the change, not the noise."
					lead="A file tree with every addition, removal and rename, a split or unified view with the changed words marked, and the advisories the upgrade fixes."
				>
					<OutputAnatomy />
				</Band>
				<Band
					id="sources"
					label="03 / Sources"
					title="Five registries. Or your own files."
				>
					<RegistryCells />
				</Band>
				<Band id="facts" label="04 / Under the hood">
					<FactStrip />
				</Band>
			</main>
			<SiteFooter />
		</>
	);
}
