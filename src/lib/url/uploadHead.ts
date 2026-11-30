import { SITE_NAME, siteUrl } from "./site.ts";

const UPLOAD_PATH = "/custom";

const UPLOAD_TITLE = `Compare two archives | ${SITE_NAME}`;

const UPLOAD_DESCRIPTION =
	"Compare two package archives from your own disk. They are read and diffed in your browser and never leave it.";

const UPLOAD_URL = siteUrl(UPLOAD_PATH);

export function uploadHead() {
	return {
		meta: [
			{ title: UPLOAD_TITLE },
			{ name: "description", content: UPLOAD_DESCRIPTION },
			{ property: "og:url", content: UPLOAD_URL },
			{ property: "og:title", content: UPLOAD_TITLE },
			{ property: "og:description", content: UPLOAD_DESCRIPTION },
			{ property: "twitter:url", content: UPLOAD_URL },
			{ property: "twitter:title", content: UPLOAD_TITLE },
			{ property: "twitter:description", content: UPLOAD_DESCRIPTION },
		],
		links: [{ rel: "canonical", href: UPLOAD_URL }],
	};
}
