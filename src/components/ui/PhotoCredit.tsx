import type { Photo } from "@/lib/photos";
import { fileUrl } from "@/lib/photos";
import { commonsUrl, type Cutout } from "@/lib/cutouts";

/** Attribution for Wikimedia photos (free licences require credit). */
export function PhotoCredit({ photo, cutout, compact }: { photo?: Photo | null; cutout?: Cutout | null; compact?: boolean }) {
  const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  if (compact) {
    return (
      <a href={`${BASE}/credits/`} className="underline-offset-2 hover:text-fg-3 hover:underline">
        Photo credits
      </a>
    );
  }
  if (cutout) {
    return (
      <span>
        <a href={commonsUrl(cutout)} target="_blank" rel="noreferrer" className="underline-offset-2 hover:text-fg-3 hover:underline">
          Photo{cutout.a ? `: ${cutout.a}` : ""}
        </a>
        {cutout.l && (
          <>
            {" · "}
            {cutout.lu ? (
              <a href={cutout.lu} target="_blank" rel="noreferrer" className="underline-offset-2 hover:text-fg-3 hover:underline">
                {cutout.l}
              </a>
            ) : (
              cutout.l
            )}
          </>
        )}
        {" · "}
        <a href={`${BASE}/credits/`} className="underline-offset-2 hover:text-fg-3 hover:underline">
          cut out by Halfspace
        </a>
      </span>
    );
  }
  if (photo) {
    return (
      <a href={fileUrl(photo)} target="_blank" rel="noreferrer" className="text-fg-4 underline-offset-2 hover:text-fg-3 hover:underline">
        Photo: Wikimedia Commons
      </a>
    );
  }
  return (
    <span>
      Player photos from{" "}
      <a href="https://commons.wikimedia.org/" target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
        Wikimedia Commons
      </a>{" "}
      (free licences); a silhouette where no free photo exists.{" "}
      <a href={`${BASE}/credits/`} className="underline-offset-2 hover:underline">
        Photo credits
      </a>
    </span>
  );
}
