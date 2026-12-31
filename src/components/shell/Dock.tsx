"use client";
import Link from "next/link";
import clsx from "clsx";
import { usePathname, useSearchParams } from "next/navigation";
import { LayoutGroup, motion } from "motion/react";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { CalendarDays, Menu, Radio, Search, Trophy } from "lucide-react";
import { splitSeason } from "@/lib/paths";
import { useMobileNav, usePalette } from "./Providers";

type Key = "today" | "live" | "leagues" | "search" | "more";

function Item({ k, active, label, icon, href, onClick }: { k: Key; active: boolean; label: string; icon: ReactNode; href?: string; onClick?: () => void }) {
  const inner = (
    <>
      {active && <motion.span layoutId="dock-pill" className="absolute inset-0 rounded-full bg-[color-mix(in_oklab,var(--accent)_22%,transparent)]" transition={{ type: "spring", stiffness: 520, damping: 38 }} />}
      <motion.span className="relative" animate={{ y: active ? -1 : 0, scale: active ? 1.08 : 1 }} transition={{ type: "spring", stiffness: 500, damping: 28 }}>
        {icon}
      </motion.span>
      <span className="relative text-[10px] leading-none font-medium">{label}</span>
    </>
  );
  const cls = clsx(
    "relative flex h-12 min-w-[58px] flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-full transition-colors",
    active ? "text-fg" : "text-fg-3 active:text-fg",
  );
  return href ? (
    <Link href={href} className={cls} aria-current={active ? "page" : undefined} data-dock={k}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls} data-dock={k}>
      {inner}
    </button>
  );
}

/** Floating glass dock: the main destinations one thumb away on phones. Hides while scrolling down. */
function DockInner() {
  const { rest } = splitSeason(usePathname() ?? "/");
  const state = useSearchParams().get("state");
  const palette = usePalette();
  const nav = useMobileNav();
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const el = document.getElementById("scroll-root");
    if (!el) return;
    let last = el.scrollTop;
    const onScroll = () => {
      const y = el.scrollTop;
      if (Math.abs(y - last) < 6) return;
      setHidden(y > last && y > 120);
      last = y;
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);
  const active: Key | null =
    rest === "/" ? "today" : rest.startsWith("/matches") ? (state === "live" ? "live" : "today") : rest.startsWith("/competition") ? "leagues" : null;
  return (
    <motion.nav
      aria-label="Quick navigation"
      className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(12px,env(safe-area-inset-bottom))] md:hidden"
      initial={false}
      animate={{ y: hidden ? 96 : 0, opacity: hidden ? 0 : 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 36 }}
    >
      <LayoutGroup id="dock">
        <div className="flex w-full max-w-[420px] items-center gap-0.5 rounded-full bg-[color-mix(in_oklab,var(--bg-elevated)_82%,transparent)] p-1 shadow-modal ring-1 ring-[var(--border-strong)] backdrop-blur-xl">
          <Item k="today" href="/" active={active === "today"} label="Today" icon={<CalendarDays size={18} />} />
          <Item k="live" href="/matches?state=live" active={active === "live"} label="Live" icon={<Radio size={18} />} />
          <Item k="leagues" href="/competitions" active={active === "leagues"} label="Leagues" icon={<Trophy size={18} />} />
          <Item k="search" active={false} label="Search" icon={<Search size={18} />} onClick={() => palette.setOpen(true)} />
          <Item k="more" active={false} label="More" icon={<Menu size={18} />} onClick={() => nav.setOpen(true)} />
        </div>
      </LayoutGroup>
    </motion.nav>
  );
}

export function Dock() {
  return (
    <Suspense>
      <DockInner />
    </Suspense>
  );
}
