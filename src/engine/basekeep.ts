/* Grundmuster (1.99, Friedrich 22.12.2026, docs/UMBAU-2027.md I): Baustein des Sockels.
   Jedes der acht Grundmuster (patterns.ts) bekommt pro Woche mindestens ein, zwei harte Sätze. Ein harter Satz je Übung
   und Woche hielt Kraft und Muskelmasse bei jüngeren Erwachsenen über Monate (Spiering et al., 2021).
   Lücken kommen zusätzlich ans Ende des Kraftteils am kürzesten geeigneten Tag, zwei Lücken als Superset. Nichts aus dem
   Orden weicht dafür. Schnellkraft, Bestien und Schwert zählen nicht als Sätze eines Musters. */
import type { Block, Focus, Slot } from "../types";
import type { KeepDay } from "./cardiokeep";
import { BASE_PATTERNS, blockSlots, isPatternSlot, PATTERN_NAME, patternOf, type PatternId } from "./patterns";
import { planMinutes } from "./slots";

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

/** Grundmuster, die in dieser Woche keinen harten Satz haben */
export function missingPatterns(f: Focus, roles: string[]): PatternId[] {
  const have = new Set<PatternId | null>();
  for (const r of roles) for (const b of f.roles[r]?.blocks ?? []) for (const s of blockSlots(b)) if (isPatternSlot(s)) have.add(patternOf(s.name));
  return BASE_PATTERNS.filter((p) => !have.has(p));
}

const endModule = (b: Block) => b.type === "beast" || (b.type === "module" && ["sharpen", "flow", "run"].includes(b.module)) || (b.type === "single" && (b.slot.kind === "timer" || b.slot.kind === "interval"));

export function baseKeepShape(f: Focus, days: KeepDay[]): Focus {
  const roles = days.map((d) => d.role).filter((r, i, a) => a.indexOf(r) === i && f.roles[r] && !f.roles[r].skipped && f.roles[r].blocks.length);
  const ok = roles.filter((r) => days.some((d) => d.role === r && d.eligible));
  const gaps = ok.length ? missingPatterns(f, roles) : [];
  if (!gaps.length) return f;
  const slot = (p: PatternId): Slot => ({ ...FILL[p]!, id: `bk-${p}`, sets: BASE_SETS, rest: 75, note: `Grundmuster ${PATTERN_NAME[p]}: Der Orden trainiert es diese Woche sonst nicht. Zwei harte Sätze halten es.` } as Slot);
  let out = f;
  for (let i = 0; i < gaps.length; i += 2) {
    const pair = gaps.slice(i, i + 2).map(slot);
    const blk: Block = pair.length > 1 ? { type: "superset", rest: 75, slots: pair, keep: "base" } : { type: "single", slot: pair[0], keep: "base" };
    const rk = ok.slice().sort((a, b) => planMinutes(out.roles[a]) - planMinutes(out.roles[b]))[0];
    const role = out.roles[rk];
    let at = role.blocks.length;
    while (at > 0 && endModule(role.blocks[at - 1])) at--;
    const grown = { ...role, blocks: [...role.blocks.slice(0, at), blk, ...role.blocks.slice(at)] };
    out = { ...out, roles: { ...out.roles, [rk]: { ...grown, cap: Math.round((role.cap ?? Math.max(role.minutes, f.session_min)) + planMinutes(grown) - planMinutes(role)) } } };
  }
  return out;
}
