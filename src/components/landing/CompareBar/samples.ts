import type { ComparisonSample } from "./useCompareDraft.ts";

export const SAMPLES: readonly ComparisonSample[] = [
	{ registry: "npm", package: "react", from: "18.3.1", to: "19.0.0" },
	{ registry: "crates", package: "serde", from: "1.0.210", to: "1.0.215" },
	{ registry: "pypi", package: "requests", from: "2.31.0", to: "2.32.3" },
	{
		registry: "go",
		package: "golang.org/x/net",
		from: "v0.30.0",
		to: "v0.31.0",
	},
	{
		registry: "composer",
		package: "laravel/framework",
		from: "v11.0.0",
		to: "v11.1.0",
	},
];
