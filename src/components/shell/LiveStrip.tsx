"use client";
// The top bar's live strip: a pulsing "N live" chip and a gently scrolling
// ticker of live scores; when nothing is live, a countdown to the biggest
// match still to come. Shares the home page's cached scoreboard requests.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "motion/react";
import clsx from "clsx";
import { CircleCheck, Clock3, Radio } from "lucide-react";
import { useBrowserTz } from "@/lib/clientData";
import { localDayOf, useDayMatches } from "@/lib/espn/useDay";
import { rankMatches } from "@/lib/espn/importance";
import type { MatchCard } from "@/lib/espn/normalize";
import { useFollowedTeams } from "@/lib/follow";
import { espnMatchHref } from "@/components/live/LiveMatchRow";
import { TeamLogo } from "@/components/ui/TeamLogo";

function useNow(ms: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

function until(ms: number) {
  const m = Math.max(0, Math.round(ms / 60_000));
  if (m < 1) return "now";
  if (m < 60) return `in ${m}m`;
  const h = Math.floor(m / 60);
  return `in ${h}h ${m % 60}m`;
}

function TickerItem({ m }: { m: MatchCard }) {
  const ht = m.status === "HT";
  return (
    <Link
      href={espnMatchHref(m.id)}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs text-fg-2 transition-colors hover:bg-hover hover:text-fg"
    >
      <TeamLogo src={m.home.logo} abbr={m.home.abbr} color={m.home.color} size={14} />
      <span className="font-medium">{m.home.abbr}</span>
      <span className="tnum font-semibold text-fg">
        {m.home.score ?? 0}–{m.away.score ?? 0}
      </span>
      <span className="font-medium">{m.away.abbr}</span>
      <TeamLogo src={m.away.logo} abbr={m.away.abbr} color={m.away.color} size={14} />
      <span className="tnum text-[10.5px] font-semibold text-live">{ht ? "HT" : m.status}</span>
    </Link>
  );
}

export function LiveStrip() {
  const tz = useBrowserTz();
  const now = useNow(30_000);
  const today = tz ? localDayOf(now, tz) : null;
  const { matches } = useDayMatches(today, tz);
  const followed = useFollowedTeams();
  const reduce = useReducedMotion();
  const ranked = useMemo(() => rankMatches(matches, followed.ids).map((r) => r.m), [matches, followed.ids]);
  const live = ranked.filter((m) => m.state === "in").slice(0, 10);
  const next = ranked.find((m) => m.state === "pre" && Date.parse(m.date) > now - 10 * 60_000);

  if (!tz || !matches.length) return <div className="flex-1" />;

  if (!live.length && !next) {
    const done = matches.filter((m) => m.state === "post");
    const goals = done.reduce((n, m) => n + (m.home.score ?? 0) + (m.away.score ?? 0), 0);
    return (
      <div className="flex min-w-0 flex-1 justify-center" data-live-strip="done">
        <Link
          href="/matches/?state=finished"
          className="hidden items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-panel/60 px-3 py-1 text-xs text-fg-3 transition-colors hover:text-fg md:inline-flex"
        >
          <CircleCheck size={13} className="shrink-0 text-win" />
          <span className="font-medium text-fg-2">Today</span>
          <span className="tnum">
            {done.length} results · {goals} goals
          </span>
        </Link>
      </div>
    );
  }

  if (!live.length && next) {
    return (
      <div className="flex min-w-0 flex-1 justify-center" data-live-strip="next">
        <Link
          href={espnMatchHref(next.id)}
          className="hidden min-w-0 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-panel/60 px-3 py-1 text-xs text-fg-3 transition-colors hover:text-fg md:inline-flex"
        >
          <Clock3 size={13} className="shrink-0 text-accent-text" />
          <span className="shrink-0 font-medium text-fg-2">Next up</span>
          <TeamLogo src={next.home.logo} abbr={next.home.abbr} color={next.home.color} size={14} />
          <span className="truncate">
            {next.home.short} v {next.away.short}
          </span>
          <TeamLogo src={next.away.logo} abbr={next.away.abbr} color={next.away.color} size={14} />
          <span className="tnum shrink-0 text-fg-2">{until(Date.parse(next.date) - now)}</span>
        </Link>
      </div>
    );
  }

  const scroll = live.length > 2 && !reduce;
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2" data-live-strip="live">
      <Link
        href="/matches/?state=live"
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-live/12 px-2.5 py-1 text-xs font-semibold text-live ring-1 ring-live/25 transition-colors hover:bg-live/20"
        aria-label={`${live.length} matches live`}
      >
        <span className="live-dot" />
        <span className="tnum">{live.length}</span> live
      </Link>
      <div
        className="ticker relative hidden min-w-0 flex-1 overflow-hidden md:block"
        style={{ maskImage: "linear-gradient(to right, transparent, #000 24px, #000 calc(100% - 40px), transparent)" }}
      >
        <div className={clsx("flex w-max items-center gap-1", scroll && "ticker-track")} style={scroll ? { animationDuration: `${live.length * 7}s` } : undefined}>
          {live.map((m) => (
            <TickerItem key={m.id} m={m} />
          ))}
          {scroll && (
            <span aria-hidden className="contents">
              <Radio size={12} className="mx-2 shrink-0 text-fg-4" />
              {live.map((m) => (
                <TickerItem key={`dup-${m.id}`} m={m} />
              ))}
              <Radio size={12} className="mx-2 shrink-0 text-fg-4" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
