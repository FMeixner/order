/* Achsenmodell (1.53): Die sieben Achsen (AxisId, seit 1.58 ohne Ruhe) sind die eine Landkarte der Oberfläche. Das Profil
   eines Ordens wird aus seinem Inhalt berechnet — geschätzte Trainingszeit der Woche je Achse —, nicht aus dem Etikett. So kann eine
   Klasse nicht mehr anderes versprechen, als der Orden trainiert. Warm-up und Cool-down zählen nicht. */
import type { AppState, AxisId, Block, Focus, PlanBlock, Role, Slot } from "../types";
import { BEAST_BY_ID, EXERCISES, FOCUS_BY_ID } from "../data";
import { addDays, blockFocus, blockWeeks } from "./plan";
import { parseReps } from "./resolve";
import { easyMinutes } from "./easypace";

export const AXIS_ORDER: AxisId[] = ["muskel", "kraft", "schnellkraft", "kondition", "ausdauer", "skill", "beweglichkeit"];
export type AxisShares = Record<AxisId, number>;
const zero = (): AxisShares => ({ muskel: 0, kraft: 0, schnellkraft: 0, kondition: 0, ausdauer: 0, skill: 0, beweglichkeit: 0 });

const POW = /beschleunig|fliegend|shuttle|medicine|pogo|skater|chest pass|jump|sprung|throw|wurf|sprint|slam|clean|snatch|swing|bound|hop|plyo|toss|broad|push press|jerk|explosiv|reaktiv|reaktion|ansage/i;
const SKILL = /beinarbeit|schatten|technik|handstand|muscle-up|l-sit|planche|lever|pistol|skin the cat|cartwheel|kip|turkish|get-up|juggl|balance|crow|vault|landung|precision|parkour|flow/i;
const MOB = /atg|sissy|pullover|nordic|tibialis|copenhagen|windmill|halo|cossack|spanish|wall sit|german hang|dead hang|external rotation|außenrotation|wrist curl|neck|nacken|side bend|pancake|hüftbeuger|spagat|brücke|jefferson|stretch|dehn|mobil|cars|couch|pigeon|90\/90|yoga/i;
const REST = /atem|atmung|scan|meditat|ruhe/i;
const EASY = /grundlage|zone|locker|gehen|walk|auslauf/i;
const CLASS_MIN: Record<string, number> = { plage: 6, bestie: 12, ungeheuer: 20, uralte: 30, verfluchte: 15 };

/** Zuordnung je Übung (1.68): `axes` in exercises.json schlägt die Stichwortsuche; die Minuten bleiben die der Satzform */
function slotAxis(s: Slot): [AxisId, number][] {
  const ax = EXERCISES[s.name ?? ""]?.axes;
  const raw = slotAxis0(s);
  if (!ax) return raw;
  const m = raw.reduce((t, [, v]) => t + v, 0) || slotAxis0({ ...s, name: "" } as Slot).reduce((t, [, v]) => t + v, 0);
  return (Object.entries(ax) as [AxisId, number][]).map(([a, w]) => [a, m * w]);
}
function slotAxis0(s: Slot): [AxisId, number][] {
  const n = s.name ?? "";
  const kind = s.kind ?? "strength";
  const sets = s.sets ?? 3;
  if (kind === "interval") {
    const i = s.interval ?? { work: 30, rest: 30, rounds: 8 };
    const m = ((i.work + i.rest) * i.rounds) / 60 * Math.max(1, sets);
    if (SKILL.test(n)) return [["skill", m]];
    return [[POW.test(n) && i.work <= 20 ? "schnellkraft" : "kondition", m]];
  }
  if (kind === "timer") {
    const m = (s.minutes ?? 10) * Math.max(1, s.sets ?? 1);
    // 1.58: Ruhe ist keine Achse mehr. Atem, Scan und Meditation bleiben spielbar, zählen aber auf keine Achse.
    if (REST.test(n)) return [];
    return [[EASY.test(n) ? "ausdauer" : MOB.test(n) ? "beweglichkeit" : "kondition", m]];
  }
  const rest = s.rest ?? 75;
  if (kind === "hold") {
    const m = (sets * ((s.hold ?? 30) + rest)) / 60;
    return [[MOB.test(n) ? "beweglichkeit" : SKILL.test(n) ? "skill" : "kraft", m]];
  }
  const m = (sets * (40 + rest)) / 60;
  if (SKILL.test(n)) return [["skill", m]];
  if (POW.test(n)) return [["schnellkraft", m]];
  if (MOB.test(n)) return [["beweglichkeit", m]];
  const hi = /AMRAP/i.test(s.reps ?? "") ? 12 : (parseReps(s.reps ?? "").hi ?? 10);
  if (hi <= 6) return [["kraft", m]];
  if (hi <= 8) return [["kraft", m / 2], ["muskel", m / 2]];
  return [["muskel", m]];
}

function blockAxis(b: Block): [AxisId, number][] {
  switch (b.type) {
    case "single": return slotAxis(b.slot);
    case "superset": return b.slots.flatMap(slotAxis).map(([a, m]) => [a, m * 0.75] as [AxisId, number]);
    case "contrast": { const sets = b.heavy.sets ?? 3, r = b.rest ?? 180; return [["kraft", (sets * (40 + r / 2)) / 60], ["schnellkraft", (sets * (20 + r / 2)) / 60]]; }
    case "beast": {
      const m = b.pool?.length ? b.pool.reduce((a, id) => { const x = BEAST_BY_ID[id]; return a + (!x ? 10 : b.cardioKeep ? easyMinutes(x) : x.minutes); }, 0) / b.pool.length
        : (b.classes ?? ["bestie"]).reduce((a, c) => a + (CLASS_MIN[c] ?? 10), 0) / (b.classes?.length || 1);
      return [[b.pace === "easy" ? "ausdauer" : "kondition", m]];
    }
    case "module": {
      const m = 10;
      if (b.module === "flow") return [["beweglichkeit", m]];
      // Ansage-Drill (1.58): Reaktion auf Zuruf ist Reaktivkraft, der Kern der Schnellkraft (Bührle/Schmidtbleicher) —
      // außer Schattenboxen (Technikfluss) und Stab (ausdrücklich ruhig und genau statt schnell).
      if (b.module === "call") return [[b.variant === "schatten" || b.variant === "stab" ? "skill" : "schnellkraft", m]];
      // Skill-Karte fest im Orden (1.69, Kensei): zählt als Skill; eingeplante Schwerpunkte stehen nicht im Orden-Inhalt
      if (b.module === "sharpen") return b.variant === "skill" ? [["skill", 10]] : [];
      // Lauf (1.64): ruhig und lang ist Ausdauer; Intervalle vor allem Ausdauer (VO₂max), etwas Kondition; kurz mit Antritten
      if (b.module === "run") {
        if (b.variant === "hart") return [["ausdauer", 30], ["kondition", 6]];
        if (b.variant === "kurz") return [["ausdauer", 18], ["schnellkraft", 4]];
        return [["ausdauer", b.variant === "lang" ? 75 : 55]];
      }
      return [["skill", m]];
    }
  }
}

/** Minuten je Achse einer Rolle (Rotationsblöcke halb) */
export function roleAxes(r: Role): AxisShares {
  const out = zero();
  for (const b of r.blocks) {
    const w = b.rotation === "A" || b.rotation === "B" ? 0.5 : 1;
    for (const [a, m] of blockAxis(b)) out[a] += m * w;
  }
  // Festes Reps for Time (2.1): viele Wiederholungen mit eigenem Gewicht, etwa ein Satz je 15
  if (r.rft) for (const [a, m] of slotAxis({ id: "rft", name: r.rft.name, sets: Math.round(r.rft.reps / 15), reps: "15", rest: 20 })) out[a] += m;
  return out;
}

const memo = new WeakMap<Focus, AxisShares>();
/** Profil eines Ordens in Prozent (Basiswoche `week_4`, gerundet, Summe ≈ 100) */
export function orderProfile(f: Focus): AxisShares {
  const hit = memo.get(f);
  if (hit) return hit;
  const sum = zero();
  for (const k of f.week_4) { const r = f.roles[k]; if (!r) continue; const x = roleAxes(r); for (const a of AXIS_ORDER) sum[a] += x[a]; }
  const tot = AXIS_ORDER.reduce((t, a) => t + sum[a], 0) || 1;
  const out = zero();
  for (const a of AXIS_ORDER) out[a] = Math.round((sum[a] / tot) * 100);
  memo.set(f, out);
  return out;
}

/** Achsen einer Einheit, nach Anteil, nur was ≥ 15 % trägt (höchstens drei) */
export function roleMainAxes(r: Role): AxisId[] {
  const x = roleAxes(r);
  const tot = AXIS_ORDER.reduce((t, a) => t + x[a], 0) || 1;
  return AXIS_ORDER.filter((a) => x[a] / tot >= 0.15).sort((a, b) => x[b] - x[a]).slice(0, 3);
}

const pct = (x: AxisShares): AxisShares => {
  const tot = AXIS_ORDER.reduce((t, a) => t + x[a], 0);
  const out = zero();
  if (!tot) return out;
  for (const a of AXIS_ORDER) out[a] = Math.round((x[a] / tot) * 100);
  return out;
};

/** Trainiert: Anteile der erledigten Einheiten der letzten `days` Tage (Plan der Einheit, wie sie lief). Null ohne Einheiten. */
export function trainedShares(state: Pick<AppState, "sessions">, today: string, days = 28): AxisShares | null {
  const from = addDays(today, -days);
  const sum = zero();
  let n = 0;
  for (const s of state.sessions) {
    if (!s.done || s.date < from || s.date > today) continue;
    const r = s.plan ?? FOCUS_BY_ID[s.focusId]?.roles[s.role];
    if (!r) continue;
    const x = roleAxes(r);
    for (const a of AXIS_ORDER) sum[a] += x[a];
    n++;
  }
  return n ? pct(sum) : null;
}

/** Plan: Anteile der Orden im Jahr um heute (ein halbes Jahr zurück, ein halbes voraus), nach Wochen gewichtet */
export function planShares(plan: PlanBlock[], today: string): AxisShares | null {
  const from = addDays(today, -182), to = addDays(today, 182);
  const sum = zero();
  let any = false;
  for (const b of plan) {
    if (b.end < from || b.start > to) continue;
    const f = blockFocus(b);
    if (!f || f.medley?.length) continue;
    const w = blockWeeks(b);
    const p = orderProfile(f);
    for (const a of AXIS_ORDER) sum[a] += p[a] * w;
    any = true;
  }
  return any ? pct(sum) : null;
}

/** Profil einer Phase (für das Farbband im Jahr); Harlequin und Testwoche ohne */
export function blockProfile(b: PlanBlock): AxisShares | null {
  const f = blockFocus(b);
  return f && !f.medley?.length ? orderProfile(f) : null;
}

/** Bisher im Jahr: erledigte Einheiten seit Beginn des Plans (höchstens ein Jahr) */
export function yearSoFar(state: Pick<AppState, "sessions">, today: string): AxisShares | null {
  return trainedShares(state, today, 365);
}
