import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/shell/Providers";
import { Shell } from "@/components/shell/Shell";
import { CommandMenu, type SearchTeam } from "@/components/shell/CommandMenu";
import { getAllLeagues } from "@/lib/data/repo";
import { CURRENT_SEASON } from "@/lib/data/leagues";
import { teamBySlug } from "@/lib/data/teams";

const SITE_URL = process.env.SITE_URL || "https://prateekbharadwaj1998.github.io/dashboard";
const BASE = process.env.BASE_PATH ?? "";
const DESCRIPTION = "Live football for everyone: real-time scores from 220+ competitions, the story of every match in plain words, line-ups, player ratings and free stream overlays.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL.endsWith("/") ? SITE_URL : `${SITE_URL}/`),
  title: { default: "Halfspace — Live football, made for everyone", template: "%s · Halfspace" },
  description: DESCRIPTION,
  applicationName: "Halfspace",
  keywords: ["live football", "live scores", "soccer", "match centre", "line-ups", "player ratings", "stream overlay"],
  manifest: `${BASE}/manifest.webmanifest`,
  icons: { icon: `${BASE}/icon.svg`, apple: `${BASE}/apple-touch-icon.png` },
  openGraph: {
    type: "website",
    siteName: "Halfspace",
    title: "Halfspace — Live football, made for everyone",
    description: DESCRIPTION,
    url: "./",
    images: [{ url: "og.png", width: 1200, height: 630, alt: "Halfspace: live football dashboard" }],
  },
  twitter: { card: "summary_large_image", title: "Halfspace — Live football, made for everyone", description: DESCRIPTION, images: ["og.png"] },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#08090a" },
    { media: "(prefers-color-scheme: light)", color: "#f7f8f9" },
  ],
};

// Runs before paint so the stored theme never flashes.
const themeScript = `try{var t=localStorage.getItem("halfspace:theme");if(t!=="light")t="dark";document.documentElement.dataset.theme=t}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const leagues = await getAllLeagues(CURRENT_SEASON);
  const teams: SearchTeam[] = leagues
    .flatMap((ls) => ls.teams.map((slug) => ({ slug, league: ls.league })))
    .sort((a, b) => (teamBySlug(a.slug)?.short ?? "").localeCompare(teamBySlug(b.slug)?.short ?? ""));

  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers>
          <Shell>{children}</Shell>
          <CommandMenu teams={teams} />
        </Providers>
      </body>
    </html>
  );
}
