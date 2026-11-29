import { createFileRoute } from "@tanstack/react-router";
import { UploadPage } from "#/components/upload/UploadPage/UploadPage.tsx";
import { uploadHead } from "#/lib/url/uploadHead.ts";

export const Route = createFileRoute("/upload")({
	head: uploadHead,
	component: UploadPage,
});
