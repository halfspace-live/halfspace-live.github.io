"use client";
import clsx from "clsx";
import { createContext, useContext, useState, type ReactNode } from "react";
import { usePhotoCoverage, usePlayerPhoto, type Photo } from "@/lib/photos";
import { cutoutShare, cutoutSrc, useCutouts, type Cutout } from "@/lib/cutouts";

/**
 * Crop rules that make mixed Wikimedia shots read as one set of headshots.
 * Upright images only reach here; the taller the image, the more of the body it
 * shows, so the crop moves up and zooms in further to land on the face.
 */
export function photoCrop(p: Photo) {
  const r = p.ratio ?? (p.portrait ? 1.35 : 1.1);
  // face: where the face usually sits, as a share of the image height
  if (r < 1.3) return { pos: "50% 22%", scale: 1.12, face: 0.3, r };
  if (r < 1.7) return { pos: "50% 12%", scale: 1.4, face: 0.2, r };
  return { pos: "50% 6%", scale: 1.85, face: 0.12, r };
}

/** Uniform grade so photos from different cameras and decades sit together. */
export const PHOTO_GRADE = "saturate(.85) contrast(1.06) brightness(1.02)";
export const PHOTO_DUOTONE = "grayscale(1) contrast(1.08) brightness(1.04)";

/**
 * How a list of players is drawn, decided once for the whole list:
 *  - "cutout": at least half have a studio-style cutout → cutouts, silhouettes for the rest
 *  - "photo":  otherwise, if enough have a free Wikipedia photo → graded photos
 *  - "none":   every avatar is the same silhouette
 * so a list is never a patchwork of different kinds of image.
 */
export type PhotoMode = "cutout" | "photo" | "none";
const PhotoGroupCtx = createContext<{ mode: PhotoMode | null } | undefined>(undefined);

export function usePhotoMode(players: { id?: string; name: string }[], threshold = 0.6): PhotoMode | null {
  const idx = useCutouts();
  const cut = idx ? cutoutShare(idx, players.map((p) => p.id)) >= 0.5 : null;
  const live = usePhotoCoverage(idx && !cut ? players.map((p) => p.name) : [], threshold);
  if (idx === null) return null;
  if (cut) return "cutout";
  return live === null ? null : live ? "photo" : "none";
}

export function PhotoGroup({ players, threshold = 0.6, children }: { players: { id?: string; name: string }[]; threshold?: number; children: ReactNode }) {
  const mode = usePhotoMode(players, threshold);
  return <PhotoGroupCtx.Provider value={{ mode }}>{children}</PhotoGroupCtx.Provider>;
}

/** A cutout drawn on the team disc; zooms toward the face at small sizes. */
export function CutoutImg({ c, size, alt, onReady }: { c: Cutout; size: number; alt: string; onReady?: () => void }) {
  const zoom = size < 30 ? 1.28 : size < 48 ? 1.14 : 1;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={cutoutSrc(c)}
      alt={alt}
      loading={size >= 64 ? "eager" : "lazy"}
      decoding="async"
      onLoad={onReady}
      className="absolute inset-0 h-full w-full object-cover"
      style={{ transform: `scale(${zoom})`, transformOrigin: "50% 44%" }}
    />
  );
}

/** Neutral head-and-shoulders silhouette for players without a free photo. */
export function Silhouette({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <circle cx="20" cy="15.5" r="7.2" fill="currentColor" />
      <path d="M6 40c0-8.6 6.3-14.2 14-14.2S34 31.4 34 40z" fill="currentColor" />
    </svg>
  );
}

/**
 * Uniform player avatar: team-tinted disc, consistent crop, duotone below 48px,
 * team-colour ring; silhouette (never random initials) when there's no photo.
 */
export function PlayerPhoto({
  id,
  name,
  year,
  size = 36,
  color,
  flag,
  jersey,
  rounded = "full",
  className,
}: {
  id?: string;
  name: string;
  year?: number;
  size?: number;
  color?: string;
  flag?: string;
  jersey?: string;
  rounded?: "full" | "xl";
  className?: string;
}) {
  const group = useContext(PhotoGroupCtx); // undefined: not in a group
  const idx = useCutouts();
  const cut = id && idx ? idx[id] : undefined;
  const mode: PhotoMode | null = group ? group.mode : idx === null ? null : cut ? "cutout" : "photo";
  // In a cutout group, a player without a cutout falls back to their free
  // photo (same crop and grade), and only then to the silhouette.
  const wantPhoto = mode === "photo" || (mode === "cutout" && idx !== null && !cut);
  const looked = usePlayerPhoto(wantPhoto ? name : undefined, year);
  const photo = wantPhoto ? looked : null;
  const cutout = mode === "cutout" ? cut : undefined;
  const [cutReady, setCutReady] = useState(false);
  const [loaded, setLoaded] = useState<string | null>(null);
  const [broken, setBroken] = useState<string | null>(null);
  const src = photo && broken !== photo.src ? photo.src : undefined;
  const c = color ?? "#5e6ad2";
  const r = rounded === "full" ? "rounded-full" : "rounded-2xl";
  const small = size < 48;
  const crop = photo ? photoCrop(photo) : null;
  return (
    <span className={clsx("relative inline-flex shrink-0", className)} style={{ width: size, height: size }} title={name}>
      <span
        className={clsx("absolute inset-0 overflow-hidden", r)}
        style={{
          background: `linear-gradient(145deg, color-mix(in oklab, ${c} 28%, var(--bg-elevated)), var(--bg-elevated))`,
          boxShadow: `0 0 0 1.5px color-mix(in oklab, ${c} 75%, transparent), inset 0 0 0 1px rgb(255 255 255 / .08)`,
        }}
      >
        {cutout && (
          <span className="absolute inset-0" style={{ background: `radial-gradient(80% 70% at 50% 30%, color-mix(in oklab, ${c} 42%, var(--bg-elevated)), color-mix(in oklab, ${c} 14%, var(--bg-elevated)))` }} />
        )}
        {(!cutout || !cutReady) && (!src || loaded !== src) && <Silhouette className="absolute inset-x-[12%] bottom-0 h-[88%] w-[76%] text-fg-4 opacity-50" />}
        {cutout && <CutoutImg c={cutout} size={size} alt={name} onReady={() => setCutReady(true)} />}
        {src && crop && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={src}
            src={src}
            alt={name}
            loading={size >= 64 ? "eager" : "lazy"}
            decoding="async"
            referrerPolicy="no-referrer"
            ref={(el) => {
              if (el?.complete && el.naturalWidth > 0 && loaded !== src) setLoaded(src);
            }}
            onLoad={() => setLoaded(src)}
            onError={() => setBroken(src)}
            className={clsx("absolute inset-0 h-full w-full object-cover transition-opacity duration-300", loaded === src ? "opacity-100" : "opacity-0")}
            style={{
              objectPosition: crop.pos,
              transform: `scale(${crop.scale})`,
              transformOrigin: crop.pos,
              filter: small ? PHOTO_DUOTONE : PHOTO_GRADE,
            }}
          />
        )}
        {src && loaded === src && small && <span className="absolute inset-0" style={{ background: c, mixBlendMode: "soft-light", opacity: 0.4 }} />}
        {src && loaded === src && !small && (
          <span className="absolute inset-0" style={{ background: `linear-gradient(to top, color-mix(in oklab, ${c} 35%, transparent), transparent 45%)`, boxShadow: "inset 0 0 24px rgb(0 0 0 / .3)" }} />
        )}
      </span>
      {jersey && !src && !cutout && (
        <span className="tnum absolute -right-0.5 -bottom-0.5 inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-0.5 text-[8.5px] font-bold" style={{ background: c, color: "#fff" }}>
          {jersey}
        </span>
      )}
      {flag && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`https://a.espncdn.com/combiner/i?img=${new URL(flag).pathname}&w=40&h=40`}
          alt=""
          loading="lazy"
          className="absolute -right-0.5 -bottom-0.5 rounded-full object-cover ring-2 ring-[var(--bg-panel)]"
          style={{ width: Math.max(12, size * 0.36), height: Math.max(12, size * 0.36) }}
        />
      )}
    </span>
  );
}
