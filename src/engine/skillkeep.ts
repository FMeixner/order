/* Skill-Erhalt (1.99, Friedrich 22.12.2026, docs/UMBAU-2027.md I): Baustein des Sockels.
   Einmal pro Woche ein Satz aus jeder Stern-Domäne (Drücken, Ziehen, Beine, Körperbeherrschung), auf der aktuellen Stufe
   der Leiter — zusammen etwa fünf Minuten, frisch am Anfang eines Tages. Eine Domäne entfällt, wenn der Orden sie als
   Skill-Karte übt, eine Übung dieser Stufe ohnehin im Plan steht oder sie zuletzt in einer Bestie dran war.
   Das Kurzschwert-Modul zählt nicht dazu und bleibt, wie es ist. */
import type { AppState, Block, EquipmentProfile, Focus, PlanBlock, Slot } from "../types";
import { keepRank, type KeepDay } from "./cardiokeep";
import { addDays, beastById } from "./plan";
import { blockSlots } from "./patterns";
import { POWER_KEEP_IDS } from "./powerkeep";
import { slotsFor } from "./sharpen";
import { keepMinutes } from "./slots";
import { critMet, maxStar, pathOf, practiceFor, STAR_DIMS, starLevels, starLog, STARS, weakestDims, type StarCrit, type StarDim } from "./stars";
import { available } from "./resolve";
import { EXERCISES } from "../data";
import { allRuns } from "./runs";
import { dirtySkills } from "./technique";

/** Übungen in Bestien, die eine Domäne auf Skill-Niveau halten */
const IN_BEAST: Record<StarDim, RegExp> = {
  push: /hspu|handstand push|archer push|ring dip/i, pull: /muscle-?up|archer (ring )?(row|pull)|c2b|chest-to-bar/i,
  legs: /pistol|shrimp/i, control: /l-sit|handstand (hold|walk)|front lever/i,
};
const LOOKBACK = 14;

/** Der eine Satz einer Domäne: der offene Schritt zum nächsten Stern, sonst die höchste geschaffte Übung, die am Ort geht */
export function keepStep(d: StarDim, level: number, p: EquipmentProfile, ctx: { log: ReturnType<typeof starLog>; ticks: Set<string>; dirty: Set<string> }): StarCrit | null {
  const open = practiceFor(d, level, p, ctx.log, ctx.ticks, ctx.dirty)?.step;
  if (open) return open;
  const ok = (c: StarCrit) => !!EXERCISES[c.name] && available(c.name, p);
  for (let i = Math.min(level, maxStar(d)) - 1; i >= 0; i--) {
    const c = STARS[d][i].flatMap((x) => [x, ...(x.alt ? [x.alt] : [])]).find((x) => ok(x) && critMet(x, ctx.log, ctx.ticks));
    if (c) return c;
  }
  return null;
}

const slotOf = (d: StarDim, c: StarCrit): Slot => ({
  id: `sk-${d}`, name: c.name, sets: 1, rest: 60,
  ...(c.seconds != null ? { kind: "hold", hold: c.seconds, prog: "hold", max: c.seconds } : { reps: "AMRAP", prog: "reps", note: `Ein Satz, so viele wie sauber gehen. Ziel: ${c.reps} am Stück.` }),
} as Slot);

/** Vor dem Skill-Satz: Module am Anfang und die frischen Sprünge des Schnellkraft-Erhalts */
const leads = (b: Block) => (b.type === "module" && b.module !== "run" && b.module !== "call") || (b.type === "single" && POWER_KEEP_IDS.includes(b.slot.id));

export function skillKeepShape(state: AppState, b: PlanBlock, week: number, f: Focus, days: KeepDay[]): Focus {
  const roles = days.map((d) => d.role).filter((r, i, a) => a.indexOf(r) === i && f.roles[r] && !f.roles[r].skipped && f.roles[r].blocks.length);
  const ok = days.filter((d) => d.eligible && d.profile && roles.includes(d.role));
  if (!ok.length || slotsFor(b).s1.domain === "skill" || slotsFor(b).s2.domain === "skill") return f;
  // Was in der gezeigten Woche geloggt wird, zählt erst danach: Die Karte springt nicht um (wie die Skill-Karte, 1.51.3)
  const prefix = `${b.id}:${week}:`;
  const before = { ...state, sessions: state.sessions.filter((s) => !s.id.startsWith(prefix)) };
  const log = starLog(before), ticks = new Set(state.user.skills ?? []), lv = starLevels(before);
  const dirty = dirtySkills(before, days[0]?.date ?? b.start);
  const covered = new Set<StarDim>();
  const names = new Set<string>();
  for (const r of roles) for (const x of f.roles[r].blocks) {
    if (x.type === "module" && x.module === "sharpen" && x.variant === "skill") (f.roles[r].skillDims?.length ? f.roles[r].skillDims! : weakestDims(lv, week).slice(0, 1)).forEach((d) => covered.add(d));
    for (const s of blockSlots(x)) { names.add(s.name); if (typeof s.home === "string") names.add(s.home); s.ladder?.forEach((n) => names.add(n)); }
  }
  const recent = state.sessions.filter((s) => s.done && !s.id.startsWith(prefix) && s.date >= addDays(days[0]?.date ?? b.start, -LOOKBACK)).flatMap((s) => allRuns(s)).map((r) => { const x = beastById(r.id); return x ? [x.work, ...(x.parts?.map((q) => q.work) ?? [])].join(" ") : ""; });
  for (const d of STAR_DIMS) {
    if (recent.some((w) => IN_BEAST[d].test(w))) covered.add(d);
    const now = [...(STARS[d][lv[d]] ?? []), ...(STARS[d][lv[d] - 1] ?? [])].flatMap((c) => (c === undefined ? [] : [c, ...(STARS[d][lv[d]]?.includes(c) ? pathOf(c) : [])]));
    if (lv[d] > 0 && now.some((c) => names.has(c.name))) covered.add(d);
  }
  const dims = STAR_DIMS.filter((d) => !covered.has(d));
  if (!dims.length) return f;
  const rank = keepRank(f, days);
  const cand = ok.map((d) => ({ role: d.role, slots: dims.flatMap((x) => { const c = keepStep(x, lv[x], d.profile!, { log, ticks, dirty }); return c ? [slotOf(x, c)] : []; }), min: rank(d.role) }))
    .filter((x) => x.slots.length).sort((x, y) => y.slots.length - x.slots.length || x.min - y.min)[0];
  if (!cand) return f;
  const role = f.roles[cand.role];
  let i = 0;
  while (i < role.blocks.length && leads(role.blocks[i])) i++;
  const blk: Block = cand.slots.length > 1 ? { type: "superset", rest: 60, slots: cand.slots, own: true, keep: "skill" } : { type: "single", slot: cand.slots[0], keep: "skill" };
  const grown = { ...role, blocks: [...role.blocks.slice(0, i), blk, ...role.blocks.slice(i)] };
  return { ...f, roles: { ...f.roles, [cand.role]: { ...grown, cap: Math.round((role.cap ?? Math.max(role.minutes, f.session_min)) + keepMinutes(grown) - keepMinutes(role)) } } };
}
