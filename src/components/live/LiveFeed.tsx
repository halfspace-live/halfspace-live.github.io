"use client";
import Link from "next/link";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef } from "react";
import { Flag, Play, Radio } from "lucide-react";
import type { MatchCard } from "@/lib/espn/normalize";
import { compLabel } from "@/lib/espn/competitions";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { espnMatchHref } from "./LiveMatchRow";

type Kind = "goal" | "red" | "ko" | "ft";
interface Item {
  key: string;
  kind: Kind;
  at: number; // approximate wall-clock time, only used for ordering
  m: MatchCard;
  side?: "home" | "away";
  title: string;
  detail: string;
}

const minuteNum = (m: string) => {
  const [base, extra] = m.replace(/'/g, "").split("+");
  return (parseInt(base, 10) || 0) + (parseInt(extra ?? "0", 10) || 0);
};
// Kick-off + match minute + the half-time break once past 45'.
const approxAt = (m: MatchCard, minute: number) => Date.parse(m.date) + (minute + (minute > 45 ? 15 : 0)) * 60_000;

function buildFeed(matches: MatchCard[]): Item[] {
  const items: Item[] = [];
  for (const m of matches) {
    if (m.state === "pre") continue;
    const vs = `${m.home.short} v ${m.away.short}`;
    // Kick-offs only matter while the match is on; afterwards the result says it all.
    if (m.state === "in") items.push({ key: `${m.id}-ko`, kind: "ko", at: Date.parse(m.date), m, title: "Kick-off", detail: vs });
    let h = 0;
    let a = 0;
    const evs = [...m.events].sort((x, y) => minuteNum(x.minute) - minuteNum(y.minute));
    evs.forEach((e, i) => {
      if (e.type === "yellow") return;
      const team = m[e.team];
      if (e.type === "red") {
        items.push({ key: `${m.id}-r${i}`, kind: "red", at: approxAt(m, minuteNum(e.minute)), m, side: e.team, title: `Red card · ${team.short}`, detail: `${e.player ?? "Player"} sent off ${e.minute}` });
        return;
      }
      if (e.team === "home") h++;
      else a++;
      items.push({
        key: `${m.id}-g${i}`,
        kind: "goal",
        at: approxAt(m, minuteNum(e.minute)),
        m,
        side: e.team,
        title: `Goal · ${team.short}`,
        detail: `${e.player ?? "Goal"} ${e.minute}${e.type === "penalty" ? " (pen)" : e.type === "own-goal" ? " (og)" : ""} · ${m.home.abbr} ${h}–${a} ${m.away.abbr}`,
      });
    });
    if (m.state === "post" && m.completed) {
      items.push({ key: `${m.id}-ft`, kind: "ft", at: approxAt(m, 95) + 60_000, m, title: "Full time", detail: `${m.home.short} ${m.home.score ?? 0}–${m.away.score ?? 0} ${m.away.short}` });
    }
  }
  return items.sort((x, y) => y.at - x.at);
}

function Glyph({ kind }: { kind: Kind }) {
  if (kind === "goal")
    return (
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
        <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M8 4.6l2.4 1.7-.9 2.8H6.5l-.9-2.8z" fill="currentColor" />
      </svg>
    );
  if (kind === "red") return <span className="inline-block h-3 w-2.5 rounded-[2px] bg-[#E5484D]" aria-hidden />;
  if (kind === "ft") return <Flag size={13} aria-hidden />;
  return <Play size={12} aria-hidden />;
}

const TONE: Record<Kind, string> = { goal: "text-win", red: "text-loss", ft: "text-fg-3", ko: "text-fg-3" };

/** A running, real-time feed of what just happened across the day's top matches. */
export function LiveFeed({ matches, limit = 10, className, idleLabel = "Today so far" }: { matches: MatchCard[]; limit?: number; className?: string; idleLabel?: string }) {
  const items = useMemo(() => buildFeed(matches).slice(0, limit), [matches, limit]);
  const seen = useRef<Set<string> | null>(null);
  const fresh = new Set<string>();
  if (seen.current) for (const it of items) if (!seen.current.has(it.key)) fresh.add(it.key);
  useEffect(() => {
    seen.current = new Set(items.map((i) => i.key));
  }, [items]);
  const anyLive = matches.some((m) => m.state === "in");
  return (
    <section className={clsx("panel overflow-hidden", className)} aria-label="Real-time feed">
      <header className="flex items-center gap-2 border-b px-4 py-3">
        <Radio size={14} className={anyLive ? "text-live" : "text-fg-4"} />
        <h2 className="text-sm font-medium">Live feed</h2>
        <span className="ml-auto text-2xs text-fg-4">{anyLive ? "Updating live" : idleLabel}</span>
      </header>
      {!items.length ? (
        <p className="px-4 py-8 text-center text-sm text-fg-4">Goals, red cards and results will appear here as they happen.</p>
      ) : (
        <ol className="relative px-2 py-2">
          <span className="absolute top-4 bottom-4 left-[23px] w-px bg-line" aria-hidden />
          <AnimatePresence initial={false}>
            {items.map((it) => (
              <motion.li
                key={it.key}
                layout
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
              >
                <Link href={espnMatchHref(it.m.id)} className={clsx("relative flex items-start gap-3 rounded-md px-2 py-2 hover:bg-hover", fresh.has(it.key) && "feed-fresh")}>
                  <span className={clsx("relative z-[1] mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-panel shadow-ring", TONE[it.kind])}>
                    <Glyph kind={it.kind} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[13px] font-medium">
                      {it.side && <TeamLogo src={it.m[it.side].logo} abbr={it.m[it.side].abbr} size={14} />}
                      <span className="truncate">{it.title}</span>
                    </span>
                    <span className="block truncate text-xs text-fg-3">{it.detail}</span>
                    <span className="block truncate text-[10.5px] text-fg-4">{compLabel(it.m.league)}</span>
                  </span>
                </Link>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      )}
    </section>
  );
}
