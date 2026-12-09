import { createFileRoute } from "@tanstack/react-router";
import { CareApp } from "@/features/caretrack/app";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "CareTrack | Quarantine & Treatment Management" },
    { name: "description", content: "CareTrack connects daily patient monitoring, doctor consultations and administrative discharge in a fictional healthcare demonstration." },
    { property: "og:title", content: "CareTrack | Quarantine & Treatment Management" },
    { property: "og:description", content: "A shared care workspace for nurses, doctors and facility administrators." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: CareApp,
});
