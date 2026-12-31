"use client";
import clsx from "clsx";
import { Activity, Flame, Medal, RotateCcw, Target, Timer, TrendingUp, Trophy, Zap, type LucideIcon } from "lucide-react";
import type { Story, StoryKey } from "@/lib/espn/stories";

const ICON: Record<StoryKey, LucideIcon | null> = {
  final: Trophy,
  semi: Medal,
  comeback: RotateCcw,
  late: Timer,
  thriller: Flame,
  upset: Zap,
  pens: Target,
  red: null, // drawn as a card
  nailbiter: Activity,
  rout: TrendingUp,
};

// One hue per kind of story, used at low strength so tags never shout.
const TONE: Record<StoryKey, string> = {
  final: "#E2B340",
  semi: "#E2B340",
  comeback: "#4CB782",
  late: "#F2994A",
  thriller: "#F2994A",
  upset: "#A78BFA",
  pens: "#5E9BEF",
  red: "#E5484D",
  nailbiter: "#F2994A",
  rout: "#4CB782",
};

export function StoryChip({ s, size = "sm" }: { s: Story; size?: "sm" | "md" }) {
  const Icon = ICON[s.key];
  const c = TONE[s.key];
  return (
    <span
      title={s.hint}
      className={clsx(
        "inline-flex shrink-0 items-center gap-1 rounded-full font-medium whitespace-nowrap",
        size === "sm" ? "h-[18px] px-1.5 text-[10.5px]" : "h-6 px-2 text-xs",
      )}
      style={{ background: `color-mix(in oklab, ${c} 14%, transparent)`, color: `color-mix(in oklab, ${c} 80%, var(--text-primary))` }}
    >
      {Icon ? <Icon size={size === "sm" ? 11 : 13} strokeWidth={2.2} aria-hidden /> : <span className="inline-block h-[9px] w-[7px] rounded-[1.5px]" style={{ background: c }} aria-hidden />}
      {s.label}
    </span>
  );
}

export function StoryChips({ stories, size }: { stories: Story[]; size?: "sm" | "md" }) {
  if (!stories.length) return null;
  return (
    <span className="flex flex-wrap items-center gap-1">
      {stories.map((s) => (
        <StoryChip key={s.key} s={s} size={size} />
      ))}
    </span>
  );
}
