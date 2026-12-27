/* Grundmuster (1.99, Friedrich 22.12.2026, docs/UMBAU-2027.md I): Baustein des Sockels.
   Jedes der acht Grundmuster (patterns.ts) bekommt pro Woche mindestens ein, zwei harte Sätze. Ein harter Satz je Übung
   und Woche hielt Kraft und Muskelmasse bei jüngeren Erwachsenen über Monate (Spiering et al., 2021).
   Lücken kommen zusätzlich ans Ende des Kraftteils am kürzesten geeigneten Tag, zwei Lücken als Superset. Nichts aus dem
   Orden weicht dafür. Schnellkraft, Bestien und Schwert zählen nicht als Sätze eines Musters. */
import type { Block, Focus, Slot } from "../types";
import type { KeepDay } from "./cardiokeep";
import { BASE_PATTERNS, blockSlots, isPatternSlot, PATTERN_NAME, patternOf, secondOf, type PatternId } from "./patterns";
import { isFocused } from "./pools";
import { available } from "./resolve";
import { timedBeast } from "./duration";
import { keepMinutes } from "./slots";

const FILL: Partial<Record<PatternId, Omit<Slot, "id" | "sets" | "note">>> = {
  squat: { name: "KB Goblet Squat", reps: "8-15", prog: "double" } as Slot,
  hinge: { name: "DB Romanian Deadlift", reps: "8-12", prog: "double" } as Slot,
  push_h: { name: "Push-Up (Deficit)", reps: "8-20", prog: "reps" } as Slot,
  push_v: { name: "DB Shoulder Press (Seated)", home: "DB Shoulder Press", reise: "Pike Push-Up", reps: "8-12", prog: "double" } as Slot,
  pull_h: { name: "Cable Row (Seated)", home: "DB Row (Two-Arm)", reise: "Band Row", reps: "8-12", prog: "double" } as Slot,
  pull_v: { name: "Cable Lat Pulldown", home: "Pull-Up", reise: "Band Pulldown", reps: "8-12", prog: "double" } as Slot,
  core: { name: "Jackknife", reps: "8-20", prog: "reps" } as Slot,
  twist: { name: "Cable Woodchopper", home: "KB Russian Twist", reise: "Russian Twist", reps: "10-15/Seite", prog: "double" } as Slot,
};
export const BASE_SETS = 2;
const PATTERN_MUSCLE: Partial<Record<PatternId, string>> = { squat: "Quadrizeps", hinge: "Beinbeuger", push_h: "Brust", push_v: "Schultern", pull_h: "Rücken", pull_v: "Rücken", core: "Rumpf", twist: "Rumpf" };
/** Zwei Lücken, eine Übung (2.0): Übungen mit zwei Aufgaben, ohne Voraussetzung. Das spart die zweite Übung samt Umbau. */
const DUAL: { covers: [PatternId, PatternId]; slots: Omit<Slot, "id" | "sets" | "note">[] }[] = [
  { covers: ["push_v", "twist"], slots: [{ name: "KB Press (Half-Kneeling)", reps: "8-12/Seite", prog: "double" }, { name: "Landmine Press (Half-Kneeling)", reps: "8-12/Seite", prog: "double" }] },
  { covers: ["pull_h", "twist"], slots: [{ name: "Cable Rotational Row", reps: "8-12/Seite", prog: "double" }, { name: "KB Rotational Row", reps: "8-12/Seite", prog: "double" }] },
  { covers: ["squat", "twist"], slots: [{ name: "KB Twisting Lunge", reps: "8-12/Seite", prog: "double" }] },
];
/** In Muskel- und Kraft-Orden erst, wenn der kürzeste Tag mit dem Superset so lang würde (Minuten); sonst sind zwei gezielte Übungen besser */
const DUAL_FROM = 55;

/** Grundmuster, die in dieser Woche keinen harten Satz haben */
export function missingPatterns(f: Focus, roles: string[]): PatternId[] {
  const have = new Set<PatternId | null>();
  for (const r of roles) for (const b of f.roles[r]?.blocks ?? []) for (const s of blockSlots(b)) if (isPatternSlot(s)) {
    have.add(patternOf(s.name));
    // Zweites Muster zählt halb: ab zwei Sätzen ist der eine harte Satz da
    if ((s.sets ?? 3) >= 2) have.add(secondOf(s.name));
  }
  // Festes Reps for Time (2.1) deckt sein Muster ab
  for (const r of roles) { const x = f.roles[r]?.rft; if (x && f.roles[r].blocks.length && !timedBeast(f.roles[r])) have.add(patternOf(x.name)); }
  // Grobe Einheiten von außen (2.9): Welche Übungen laufen, weiß die App nicht; ab zwei geschätzten Sätzen des Hauptmuskels gilt das Muster als versorgt
  const outside: Record<string, number> = {};
  for (const r of roles) for (const [m, n] of Object.entries(f.roles[r]?.own?.sets ?? {})) outside[m] = (outside[m] ?? 0) + n;
  for (const [p, m] of Object.entries(PATTERN_MUSCLE)) if ((outside[m] ?? 0) >= BASE_SETS) have.add(p as PatternId);
  return BASE_PATTERNS.filter((p) => !have.has(p));
}

const endModule = (b: Block) => b.type === "beast" || (b.type === "module" && ["sharpen", "flow", "run"].includes(b.module)) || (b.type === "single" && (b.slot.kind === "timer" || b.slot.kind === "interval"));

export function baseKeepShape(f: Focus, days: KeepDay[]): Focus {
  const roles = days.map((d) => d.role).filter((r, i, a) => a.indexOf(r) === i && f.roles[r] && !f.roles[r].skipped && f.roles[r].blocks.length);
  const ok = roles.filter((r) => days.some((d) => d.role === r && d.eligible));
  const gaps = ok.length ? missingPatterns(f, roles) : [];
  if (!gaps.length) return f;
  const slot = (p: PatternId): Slot => ({ ...FILL[p]!, id: `bk-${p}`, sets: BASE_SETS, rest: 75, note: `Grundmuster ${PATTERN_NAME[p]}: Der Orden trainiert es diese Woche sonst nicht. Zwei harte Sätze halten es.` } as Slot);
  const shortest = (x: Focus) => ok.slice().sort((a, b) => keepMinutes(x.roles[a]) - keepMinutes(x.roles[b]))[0];
  const dual = (rk: string): { slot: Slot; covers: PatternId[] } | null => {
    const at = days.filter((d) => d.role === rk).map((d) => d.profile);
    if (!at.length || at.some((p) => !p)) return null;
    for (const d of DUAL) {
      if (!d.covers.every((p) => gaps.includes(p))) continue;
      const s = d.slots.find((x) => at.every((p) => available(x.name, p!)));
      if (s) return { covers: d.covers, slot: { ...s, id: `bk-${d.covers.join("-")}`, sets: BASE_SETS, rest: 75, note: `Grundmuster ${d.covers.map((p) => PATTERN_NAME[p]).join(" und ")}: Der Orden trainiert beide diese Woche sonst nicht. Eine Übung hält hier zwei Muster und spart Zeit.` } as Slot };
    }
    return null;
  };
  const first = shortest(f), two = dual(first);
  const useTwo = two && (!isFocused(f.goals?.primary) || keepMinutes(f.roles[first]) + 5 >= DUAL_FROM) ? two : null;
  const plain = build(f, gaps, null, first, slot, shortest);
  if (!useTwo) return plain;
  // Nur, wenn der längste Tag dadurch nicht länger wird (die übrigen Lücken können anders fallen)
  const longest = (x: Focus) => Math.max(...roles.map((r) => keepMinutes(x.roles[r])));
  const smart = build(f, gaps, useTwo, first, slot, shortest);
  return longest(smart) <= longest(plain) + 0.5 ? smart : plain;
}

function build(f: Focus, gaps: PatternId[], useTwo: { slot: Slot; covers: PatternId[] } | null, first: string, slot: (p: PatternId) => Slot, shortest: (x: Focus) => string): Focus {
  let out = f;
  const left = useTwo ? gaps.filter((p) => !useTwo.covers.includes(p)) : gaps;
  const adds: Slot[][] = [...(useTwo ? [[useTwo.slot]] : []), ...Array.from({ length: Math.ceil(left.length / 2) }, (_, i) => left.slice(i * 2, i * 2 + 2).map(slot))];
  for (const [i, pair] of adds.entries()) {
    const blk: Block = pair.length > 1 ? { type: "superset", rest: 75, slots: pair, keep: "base" } : { type: "single", slot: pair[0], keep: "base" };
    const rk = i === 0 && useTwo ? first : shortest(out);
    const role = out.roles[rk];
    let at = role.blocks.length;
    while (at > 0 && endModule(role.blocks[at - 1])) at--;
    const grown = { ...role, blocks: [...role.blocks.slice(0, at), blk, ...role.blocks.slice(at)] };
    out = { ...out, roles: { ...out.roles, [rk]: { ...grown, cap: Math.round((role.cap ?? Math.max(role.minutes, f.session_min)) + keepMinutes(grown) - keepMinutes(role)) } } };
  }
  return out;
}
