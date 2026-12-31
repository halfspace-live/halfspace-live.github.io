"use client";
// Studio-style player cutouts built by scripts/photos/build_cutouts.py and
// shipped with the site under /players. Keyed by ESPN athlete id.
import { useEffect, useState } from "react";

export interface Cutout {
  f: string; // file, relative to /players/
  n?: string; // player name
  page?: string; // Wikipedia article
  file?: string; // Commons file name
  a?: string; // author
  l?: string; // licence short name
  lu?: string; // licence URL
}
export type CutoutIndex = Record<string, Cutout>;

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
let index: CutoutIndex | null = null;
let pending: Promise<CutoutIndex> | null = null;

function load(): Promise<CutoutIndex> {
  if (index) return Promise.resolve(index);
  pending ??= fetch(`${BASE}/players/index.json`, { cache: "force-cache" })
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}))
    .then((js: CutoutIndex) => (index = js && typeof js === "object" ? js : {}));
  return pending;
}

/** The cutout index; null until loaded (a missing file loads as empty). */
export function useCutouts(): CutoutIndex | null {
  const [v, setV] = useState<CutoutIndex | null>(index);
  useEffect(() => {
    if (index) return setV(index);
    let live = true;
    load().then((js) => live && setV(js));
    return () => {
      live = false;
    };
  }, []);
  return v;
}

export const cutoutSrc = (c: Cutout) => `${BASE}/players/${c.f}`;

export const commonsUrl = (c: Cutout) =>
  c.file ? `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(c.file)}` : c.page ? `https://en.wikipedia.org/wiki/${encodeURIComponent(c.page)}` : "https://commons.wikimedia.org/";

/** Share of `ids` that have a cutout. */
export function cutoutShare(idx: CutoutIndex | null, ids: (string | undefined)[]) {
  if (!idx || !ids.length) return 0;
  return ids.filter((id) => id && idx[id]).length / ids.length;
}
