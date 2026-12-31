// Plain-language "story" tags for a match, so someone who doesn't follow
// football can tell at a glance why a game is worth a look.
import type { MatchCard } from "./normalize";
import { isBig } from "./importance";

export type StoryKey = "final" | "semi" | "comeback" | "late" | "thriller" | "upset" | "pens" | "red" | "nailbiter" | "rout";

export interface Story {
  key: StoryKey;
  label: string;
  hint: string; // one-line explanation for tooltips / screen readers
}

const LABELS: Record<StoryKey, [string, string]> = {
  final: ["Final", "A trophy is decided in this match"],
  semi: ["Semi-final", "The winner goes through to the final"],
  comeback: ["Comeback", "A team came from behind"],
  late: ["Late drama", "A goal in the last minutes changed the result"],
  thriller: ["Goal fest", "Five or more goals"],
  upset: ["Upset", "The underdog is beating a big team"],
  pens: ["Penalties", "Settled by a penalty shoot-out"],
  red: ["Red card", "A player was sent off"],
  nailbiter: ["Nail-biter", "One goal in it, late on"],
  rout: ["Rout", "Won by four goals or more"],
};

const mk = (key: StoryKey): Story => ({ key, label: LABELS[key][0], hint: LABELS[key][1] });
const minuteNum = (m: string) => {
  const [base, extra] = m.replace(/'/g, "").split("+");
  return (parseInt(base, 10) || 0) + (parseInt(extra ?? "0", 10) || 0) / 100;
};

/** Up to `max` tags, most interesting first. Pre-match games only get stage tags. */
export function storiesOf(m: MatchCard, max = 2): Story[] {
  const out: Story[] = [];
  const note = (m.note ?? "").toLowerCase();
  if (/semi/.test(note)) out.push(mk("semi"));
  else if (/\bfinal\b/.test(note) && !/quarter|round/.test(note)) out.push(mk("final"));
  if (m.state === "pre") return out.slice(0, max);

  const hs = m.home.score ?? 0;
  const as = m.away.score ?? 0;
  const goals = m.events
    .filter((e) => e.type === "goal" || e.type === "penalty" || e.type === "own-goal")
    .sort((a, b) => minuteNum(a.minute) - minuteNum(b.minute));

  // Replay the score to spot comebacks and late swings.
  let h = 0;
  let a = 0;
  let trailedHome = false;
  let trailedAway = false;
  let lateSwing = false;
  for (const g of goals) {
    const before = Math.sign(h - a);
    if (g.team === "home") h++;
    else a++;
    if (h < a) trailedHome = true;
    if (a < h) trailedAway = true;
    if (minuteNum(g.minute) >= 85 && Math.sign(h - a) !== before) lateSwing = true;
  }
  const replayOk = h === hs && a === as; // events can be incomplete; only trust a full replay
  if (m.home.shootout != null || m.away.shootout != null) out.push(mk("pens"));
  if (replayOk && ((trailedHome && hs > as) || (trailedAway && as > hs))) out.push(mk("comeback"));
  if (replayOk && lateSwing) out.push(mk("late"));
  if (hs + as >= 5) out.push(mk("thriller"));
  else if (Math.abs(hs - as) >= 4) out.push(mk("rout"));
  const homeBig = isBig(m.home);
  const awayBig = isBig(m.away);
  if ((homeBig && !awayBig && as > hs) || (awayBig && !homeBig && hs > as)) out.push(mk("upset"));
  if (m.events.some((e) => e.type === "red")) out.push(mk("red"));
  const minute = parseInt(m.status, 10) || 0;
  if (m.state === "in" && minute >= 75 && Math.abs(hs - as) <= 1 && !lateSwing) out.push(mk("nailbiter"));
  return out.slice(0, max);
}
