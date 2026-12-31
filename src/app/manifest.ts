import type { MetadataRoute } from "next";

export const dynamic = "force-static";

// Installable as an app on phones and desktops ("Add to Home Screen").
export default function manifest(): MetadataRoute.Manifest {
  const base = process.env.BASE_PATH ?? "";
  return {
    name: "Halfspace — Live football",
    short_name: "Halfspace",
    description: "Live football for everyone: real-time scores, match stories, line-ups and ratings.",
    start_url: `${base}/`,
    scope: `${base}/`,
    display: "standalone",
    background_color: "#08090a",
    theme_color: "#08090a",
    icons: [
      { src: `${base}/icon.svg`, sizes: "any", type: "image/svg+xml" },
      { src: `${base}/icon-192.png`, sizes: "192x192", type: "image/png" },
      { src: `${base}/icon-512.png`, sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
