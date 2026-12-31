"use client";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { commonsUrl, cutoutSrc, useCutouts } from "@/lib/cutouts";
import { Panel } from "@/components/ui/Panel";

/** Every player photo used on the site, with its author and licence. */
export function CreditsView() {
  const idx = useCutouts();
  const [q, setQ] = useState("");
  const rows = useMemo(
    () =>
      Object.entries(idx ?? {})
        .map(([id, c]) => ({ id, ...c }))
        .filter((r) => !q || `${r.n} ${r.a}`.toLowerCase().includes(q.toLowerCase()))
        .sort((a, b) => (a.n ?? "").localeCompare(b.n ?? "")),
    [idx, q],
  );
  const total = Object.keys(idx ?? {}).length;
  return (
    <div className="mx-auto max-w-[860px] space-y-5">
      <header>
        <h1 className="display text-[26px] leading-8">Photo credits</h1>
        <p className="mt-2 max-w-[66ch] text-sm leading-6 text-fg-2">
          Player photos come from Wikipedia and Wikimedia Commons under free licences. Halfspace cuts each one out, lines up the face and evens the colour, so the
          set looks consistent. Edited versions of CC BY-SA photos are shared under the same licence. Players without a free photo show a silhouette.
        </p>
      </header>
      <Panel pad={false}>
        <div className="flex items-center gap-2 border-b px-4 py-2.5">
          <Search size={14} className="text-fg-4" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Search ${total} photos by player or author`}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-fg-4"
            aria-label="Search photo credits"
          />
        </div>
        {idx === null ? (
          <p className="px-4 py-8 text-center text-sm text-fg-4">Loading…</p>
        ) : !rows.length ? (
          <p className="px-4 py-8 text-center text-sm text-fg-4">{total ? "No matches." : "No cutouts published yet."}</p>
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)]">
            {rows.slice(0, 400).map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-4 py-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cutoutSrc(r)} alt="" loading="lazy" className="h-8 w-8 shrink-0 rounded-full bg-[var(--bg-elevated)] object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{r.n}</span>
                  <span className="block truncate text-2xs text-fg-4">{r.a ? `by ${r.a}` : "Author on source page"}</span>
                </span>
                <span className="shrink-0 text-2xs text-fg-3">
                  {r.lu ? (
                    <a href={r.lu} target="_blank" rel="noreferrer" className="hover:underline">
                      {r.l || "Licence"}
                    </a>
                  ) : (
                    r.l || "Free licence"
                  )}
                </span>
                <a href={commonsUrl(r)} target="_blank" rel="noreferrer" className="shrink-0 text-2xs text-accent-text hover:underline">
                  Source
                </a>
              </li>
            ))}
          </ul>
        )}
        {rows.length > 400 && <p className="border-t px-4 py-2 text-2xs text-fg-4">Showing 400 of {rows.length}. Search to find a player.</p>}
      </Panel>
    </div>
  );
}
