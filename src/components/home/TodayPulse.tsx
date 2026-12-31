"use client";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CalendarDays, Flag, Medal, Radio, Shirt, Star, Timer, Trophy, type LucideIcon } from "lucide-react";

/** Counts up to `value` once, then follows changes smoothly. */
function CountUp({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);
  const from = useRef(0);
  useEffect(() => {
    if (reduce) return setShown(value);
    const start = performance.now();
    const a = from.current;
    const dur = 900;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      setShown(Math.round(a + (value - a) * e));
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduce]);
  return <span className="tnum">{shown}</span>;
}

const FLOATERS: { Icon: LucideIcon; x: string; y: string; d: number; r: number }[] = [
  { Icon: Trophy, x: "62%", y: "14%", d: 7, r: -8 },
  { Icon: Shirt, x: "78%", y: "58%", d: 9, r: 10 },
  { Icon: Timer, x: "90%", y: "18%", d: 8, r: -6 },
  { Icon: Flag, x: "70%", y: "72%", d: 10, r: 6 },
  { Icon: Star, x: "84%", y: "36%", d: 6.5, r: 14 },
  { Icon: Medal, x: "96%", y: "66%", d: 11, r: -12 },
];

const ARC = "M 40 150 C 160 10, 330 0, 452 74";

/** Decorative pitch: faint lines, a curling shot that loops into the net, floating icons. */
function Backdrop() {
  const reduce = useReducedMotion();
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      <svg
        viewBox="0 0 520 180"
        preserveAspectRatio="xMaxYMid slice"
        className="absolute inset-y-0 right-0 h-full w-[78%] text-[var(--accent)] sm:w-[58%]"
        style={{ maskImage: "linear-gradient(to right, transparent, #000 30%)", WebkitMaskImage: "linear-gradient(to right, transparent, #000 30%)" }}
      >
        <g fill="none" stroke="currentColor" strokeOpacity=".16" strokeWidth="1.2">
          <path d="M 300 -10 V 190" />
          <circle cx="300" cy="90" r="46" />
          <rect x="452" y="40" width="80" height="100" rx="2" />
          <rect x="492" y="66" width="40" height="48" rx="2" />
        </g>
        {/* the net */}
        <g stroke="currentColor" strokeOpacity=".22" strokeWidth=".8">
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={`v${i}`} d={`M ${500 + i * 5} 70 V 108`} />
          ))}
          {[0, 1, 2, 3].map((i) => (
            <path key={`h${i}`} d={`M 500 ${72 + i * 11} H 520`} />
          ))}
        </g>
        <path d={ARC} fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="1.4" strokeDasharray="3 6" strokeLinecap="round" />
        {!reduce && (
          <motion.path
            d={ARC}
            fill="none"
            stroke="currentColor"
            strokeOpacity=".7"
            strokeWidth="1.6"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: [0, 1, 1], opacity: [0, 0.9, 0] }}
            transition={{ duration: 3.2, times: [0, 0.6, 1], repeat: Infinity, repeatDelay: 2.6, ease: "easeInOut" }}
          />
        )}
        <g>
          <circle r="6" fill="var(--text-primary)" fillOpacity=".9" />
          <path d="M0 -3.2l2.6 1.9-1 3H-1.6l-1-3z" fill="var(--bg-app)" fillOpacity=".75" />
          {reduce ? (
            <animateMotion dur="1s" fill="freeze" keyPoints="1;1" keyTimes="0;1" calcMode="linear" path={ARC} />
          ) : (
            <animateMotion dur="5.8s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;0.33;1" keySplines="0.4 0 0.2 1;0 0 1 1" calcMode="spline" path={ARC} rotate="auto" />
          )}
        </g>
      </svg>
      {FLOATERS.map(({ Icon, x, y, d, r }, i) => (
        <motion.span
          key={i}
          className="absolute hidden text-fg-4 sm:block"
          style={{ left: x, top: y }}
          initial={{ opacity: 0 }}
          animate={reduce ? { opacity: 0.35 } : { opacity: [0.18, 0.4, 0.18], y: [0, -10, 0], rotate: [0, r, 0] }}
          transition={reduce ? undefined : { duration: d, repeat: Infinity, ease: "easeInOut", delay: i * 0.4 }}
        >
          <Icon size={18} strokeWidth={1.6} />
        </motion.span>
      ))}
    </div>
  );
}

function Stat({ icon: Icon, value, label, live }: { icon: LucideIcon | "ball"; value: number; label: string; live?: boolean }) {
  return (
    <span className="flex items-center gap-1.5 rounded-full bg-[color-mix(in_oklab,var(--bg-app)_55%,transparent)] px-2.5 py-1 text-xs text-fg-2 shadow-ring backdrop-blur-sm">
      {Icon === "ball" ? (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
          <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M8 4.6l2.4 1.7-.9 2.8H6.5l-.9-2.8z" fill="currentColor" />
        </svg>
      ) : (
        <Icon size={13} className={live ? "text-live" : undefined} aria-hidden />
      )}
      <span className="font-semibold text-fg">
        <CountUp value={value} />
      </span>
      {label}
    </span>
  );
}

/** Page header for Today: what's happening right now, in one glance. */
export function TodayPulse({
  title,
  subtitle,
  sentence,
  stats,
  aside,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  sentence?: ReactNode;
  stats: { live: number; goals: number; matches: number; comps: number } | null;
  aside?: ReactNode;
}) {
  return (
    <motion.header
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-2xl px-5 py-5 shadow-ring md:px-6"
      style={{ background: "radial-gradient(120% 140% at 100% 0%, color-mix(in oklab, var(--accent) 16%, transparent), transparent 60%), var(--bg-panel)" }}
    >
      <Backdrop />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="display text-[28px] leading-8">{title}</h1>
          {subtitle && <div className="mt-0.5 text-sm text-fg-3">{subtitle}</div>}
        </div>
        {aside}
      </div>
      {sentence && <p className="relative mt-3 max-w-[56ch] text-[15px] leading-6 text-fg-2">{sentence}</p>}
      {stats && (
        <div className="relative mt-4 flex flex-wrap gap-2">
          {stats.live > 0 && <Stat icon={Radio} value={stats.live} label="live now" live />}
          <Stat icon="ball" value={stats.goals} label={stats.goals === 1 ? "goal" : "goals"} />
          <Stat icon={CalendarDays} value={stats.matches} label="matches" />
          <Stat icon={Trophy} value={stats.comps} label="competitions" />
        </div>
      )}
    </motion.header>
  );
}
