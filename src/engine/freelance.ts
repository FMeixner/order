/* Freelancer (2.5, Friedrich 23.12.2026; docs/UMBAU-2027.md F; seit 2.9 mit Interview): Orden um alles herum, was von außen kommt,
   etwa ein Plan aus einer anderen App, Personal Training, Reha oder Vereinssport. Eine Quelle (`Source`) hat einen Namen, Tage und eine
   von drei Genauigkeiten: grob (Dauer und Schwerpunkt), mit Übungen und einem Haken, mit Übungen zum Loggen. Gespeichert wird je Tag
   eine Einheit (`OwnUnit`). Einheiten von außen verändert die App nie (`Role.own`), sie zählen aber voll in Volumen und Achsen.
   Die freien Tage baut die App aus den Übungspools: Je Muskel zählt, was bis zum Ziel der Woche noch offen ist. Grundübungen zuerst.
   Was ein Nachbartag stark belastet, rückt nach hinten. Dazu kommen Bausteine für die Ziele (Sprung, Skill, Lauf, Bestie, Flow).
   Den Sockel (Ausdauer, Grundmuster, Skill, Schwert) legt `focusFor` wie bei jedem Orden darüber, nur auf die freien Tage.
   Zielsätze und Gewichte sind Setzungen; der Richtwert von 12 Sätzen je Fokusmuskel folgt Baz-Valle et al. (2022). */
import { EXERCISES, FOCUS_BY_ID } from "../data";
import { WEEKDAYS, type AppState, type PlanBlock, type AxisId, type Block, type Focus, type Goal, type OrderClass, type OwnPlan, type OwnUnit, type Role, type Slot, type Weekday } from "../types";
import { fillFor, POOLS } from "./pools";
import { musclesOf } from "./muscles";
import { roleAxes } from "./axes";
import { SPORT_AXES } from "./own";

export const FREELANCER = "freelancer";
export const FREE_GOALS: { id: AxisId; name: string }[] = [
  { id: "muskel", name: "Muskelaufbau" }, { id: "kraft", name: "Kraft" }, { id: "schnellkraft", name: "Schnellkraft" }, { id: "kondition", name: "Kondition" },
  { id: "ausdauer", name: "Ausdauer" }, { id: "skill", name: "Skill" }, { id: "beweglichkeit", name: "Beweglichkeit" },
];
const GOAL: Record<AxisId, Goal> = { muskel: "hypertrophy", kraft: "strength", schnellkraft: "power", kondition: "conditioning", ausdauer: "endurance", skill: "skill", beweglichkeit: "mobility" };
const CLASS: Record<AxisId, OrderClass> = { muskel: "muskel", kraft: "kraft", schnellkraft: "athletik", kondition: "kondition", ausdauer: "ausdauer", skill: "skill", beweglichkeit: "beweglichkeit" };
/** Übliche Tage, wenn der Wochenplan eine andere Zahl hat als beim Einrichten */
const SPREAD: Record<number, Weekday[]> = { 1: ["Mo"], 2: ["Mo", "Do"], 3: ["Mo", "Mi", "Fr"], 4: ["Mo", "Di", "Do", "Fr"], 5: ["Mo", "Di", "Mi", "Fr", "Sa"], 6: ["Mo", "Di", "Mi", "Do", "Fr", "Sa"], 7: [...WEEKDAYS] };

const COMPOUND = ["squat", "hinge", "press_flat", "row", "press_vertical", "pull_vertical", "single_leg", "hip_thrust"];
const SMALL = ["leg_curl", "lateral_raise", "rear_delt", "biceps", "triceps", "abs", "calves", "fly", "anti_rotation"];
/** Führende Übung, wo die erste des Pools für einen Vorschlag zu speziell ist */
const LEAD: Record<string, string> = { single_leg: "DB Bulgarian Split Squat" };
/** Als Vorschlag zu speziell; über ⇄ bleiben sie wählbar */
const RARE = new Set(["BB Good Morning", "BB Zercher Squat", "KB Cossack Squat"]);
const BIG = new Set(["Brust", "Rücken", "Schultern", "Quadrizeps", "Beinbeuger"]);
const HALF: Record<string, "oben" | "unten"> = { squat: "unten", hinge: "unten", single_leg: "unten", hip_thrust: "unten", leg_curl: "unten", calves: "unten", press_flat: "oben", press_vertical: "oben", row: "oben", pull_vertical: "oben", lateral_raise: "oben", rear_delt: "oben", biceps: "oben", triceps: "oben", fly: "oben" };

const mapOf = (u: OwnUnit): Record<string, number> => u.muscles ?? musclesOf(u.name);
const axesOf = (u: OwnUnit): Partial<Record<AxisId, number>> => u.axes ?? SPORT_AXES[u.effort ?? 2];
/** Grobe Einheit: Minuten je Satz samt Pause, und wie viele Muskeln ein Satz im Schnitt trifft. Beides Setzungen (2.9). */
const SET_MIN = 3, PER_SET = 2;
/** Sätze je Muskel einer Einheit von außen. Grob: aus Dauer, Anteil von Muskelaufbau und Kraft und der Körperkarte geschätzt, bei Sport also null */
export function unitSets(u: OwnUnit): Record<string, number> {
  const out: Record<string, number> = {};
  if (u.kind === "sport") {
    const x = axesOf(u), tot = Object.values(x).reduce((t, v) => t + (v ?? 0), 0), map = mapOf(u), sum = Object.values(map).reduce((t, v) => t + v, 0);
    const work = tot && sum ? ((u.minutes ?? 60) * ((x.muskel ?? 0) + (x.kraft ?? 0))) / tot / SET_MIN : 0;
    if (work) for (const [m, v] of Object.entries(map)) out[m] = Math.min(work, (work * PER_SET * v) / sum);
    return out;
  }
  for (const x of u.items) for (const [m, v] of Object.entries(musclesOf(x.name))) out[m] = (out[m] ?? 0) + v * x.sets;
  return out;
}
/** Belastung für die Nachbartage, 0 bis 1 je Muskel */
function strain(u: OwnUnit): Record<string, number> {
  if (u.kind === "sport") return Object.fromEntries(Object.entries(mapOf(u)).map(([m, v]) => [m, v * ([0.4, 0.8, 1][(u.effort ?? 2) - 1])]));
  return Object.fromEntries(Object.entries(unitSets(u)).map(([m, n]) => [m, Math.min(1, n / 4)]));
}
export function fixedSets(units: OwnUnit[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const u of units) for (const [m, n] of Object.entries(unitSets(u))) out[m] = (out[m] ?? 0) + n;
  return out;
}

/** Feste Einheiten und Ziele einer Phase setzen. Läuft sie schon, wird die Rangliste der Pools neu gebildet; Erledigtes bleibt. */
export function withOwn(b: PlanBlock, own: OwnPlan, state: Pick<AppState, "sessions">): PlanBlock {
  return { ...b, own, ...(b.frozen ? { fill: fillFor(freelanceFocus(own), state, b.start) } : {}) };
}
/** Hat sich der Wochenplan geändert, gelten für den Vorschlag die neuen Tage; null, wenn nichts zu tun ist */
export function syncOwn(plan: PlanBlock[], daysOf: (b: PlanBlock) => Weekday[], today: string, state: Pick<AppState, "sessions">): PlanBlock[] | null {
  let changed = false;
  const out = plan.map((b) => {
    if (!b.own || b.end < today) return b;
    const days = daysOf(b);
    if (!days.length || days.join() === b.own.days.join()) return b;
    changed = true;
    return withOwn(b, { ...b.own, days }, state);
  });
  return changed ? out : null;
}

/** `plan_<n>` stammt aus 2.8 (fremder Plan); so behalten abgehakte Einheiten ihren Platz */
export const unitKey = (u: OwnUnit) => (/^plan_\d$/.test(u.id) ? u.id : `fest_${u.id}`);
/** Geschätzte Minuten einer festen Einheit ohne Aufgefülltes */
export const unitMinutes = (u: OwnUnit): number => (u.kind === "sport" ? u.minutes ?? 60 : Math.max(10, Math.round((10 + u.items.reduce((t, x) => t + (x.sets * ((x.hold ?? 40) + (x.rest ?? 90))) / 60, 0)) / 5) * 5));
const slotMinutes = (s: Slot): number => ((s.sets ?? 3) * ((s.hold ?? 40) + (s.rest ?? 75))) / 60;
function unitRole(u: OwnUnit, extra: Slot[] = [], label = u.name): Role {
  const slot = (x: OwnUnit["items"][number], i: number): Slot => {
    const base = { id: `own-${u.id}-${x.id ?? i}`, name: x.name, sets: x.sets, rest: x.rest ?? 90, fixed: true, ...(x.progress ? {} : { steady: true }), ...(x.note ? { note: x.note } : {}) } as Slot;
    if (x.hold) return { ...base, kind: "hold", hold: x.hold, prog: "hold" };
    const eq = EXERCISES[x.name]?.equip;
    return { ...base, reps: x.reps || "8-12", prog: !eq || ["bodyweight", "none", "band", "skill", "cardio", "other"].includes(eq) ? "reps" : "double" };
  };
  const rough = u.kind === "sport", sets = rough ? unitSets(u) : {};
  const blocks: Block[] = [
    ...(rough ? [{ type: "single", slot: { id: `own-${u.id}`, name: u.name, kind: "timer", minutes: u.minutes ?? 60, prog: "none", fixed: true } } as Block] : u.items.map((x, i): Block => ({ type: "single", slot: slot(x, i) }))),
    ...extra.map((s): Block => ({ type: "single", slot: s })),
  ];
  const minutes = unitMinutes(u) + Math.round(extra.reduce((t, s) => t + slotMinutes(s), 0));
  const tick = rough || !!u.tick, prep = tick ? false : u.prep ?? true;
  return { name: label, location: "gym", minutes, cap: tick ? minutes : Math.max(minutes, 60), warmup: prep ? ["auto"] : [], cooldown: prep ? ["cd_general"] : [], own: { prep, ...(tick ? { tick: true as const } : {}), ...(rough ? { axes: axesOf(u) } : {}), ...(Object.keys(sets).length ? { sets } : {}) }, blocks };
}

/** Wochentage bei n Trainingstagen: die eigenen, wenn die Zahl stimmt, sonst die üblichen samt den Tagen der festen Einheiten */
function daysFor(p: OwnPlan, n: number): Weekday[] {
  if (p.days.length === n) return p.days;
  const must = p.units.map((u) => u.day).filter((d, i, a) => a.indexOf(d) === i).slice(0, n);
  const rest = SPREAD[n].filter((d) => !must.includes(d));
  const more = WEEKDAYS.filter((d) => !must.includes(d) && !rest.includes(d));
  return [...must, ...[...rest, ...more].slice(0, n - must.length)].sort((a, b) => WEEKDAYS.indexOf(a) - WEEKDAYS.indexOf(b));
}
/** Welche feste Einheit an welchem Trainingstag liegt: am eigenen Tag, sonst am nächsten freien */
export function placeUnits(units: OwnUnit[], days: Weekday[]): (OwnUnit | null)[] {
  const out: (OwnUnit | null)[] = days.map(() => null);
  const late: OwnUnit[] = [];
  for (const u of units) { const i = days.indexOf(u.day); if (i >= 0 && !out[i]) out[i] = u; else late.push(u); }
  for (const u of late) { const i = out.findIndex((x) => !x); if (i >= 0) out[i] = u; }
  return out;
}

interface Ctx { goals: AxisId[]; free: number; names: Set<string> }
/** Wochenziel je Muskel. Startwerte der Staffel (2.6, ladder.ts): Muskelaufbau als Ziel 1 mit 12 und 8 Sätzen, als Ziel 2 mit 8 und 5; Kraft als Ziel 1 mit 9 und 5 */
const targetOf = (goals: AxisId[]) => (m: string): number => { const [big, small] = goals[0] === "muskel" ? [12, 8] : goals[0] === "kraft" ? [9, 5] : goals.includes("muskel") ? [8, 5] : [6, 4]; return BIG.has(m) ? big : small; };

/** Einheiten von außen auffüllen (2.8, seit 2.9 auch grobe): höchstens zwei Übungen je Einheit, nur wo `fill` gesetzt ist.
    Es zählt, was der Woche zum Ziel noch fehlt. Kein Bewegungsmuster doppelt, und was die Einheit oder ein Nachbartag stark belastet, rückt nach hinten.
    Eingetragenes bleibt, wie es ist. Zwei Übungen als Grenze sind eine Setzung. */
export const FILL_MAX = 2;
export function fillUnits(p: OwnPlan): Record<string, Slot[]> {
  const out: Record<string, Slot[]> = {};
  const goals = p.goals.length ? p.goals : (["muskel"] as AxisId[]), target = targetOf(goals);
  const sets = fixedSets(p.units), used = new Map<string, number>();
  const ctx: Ctx = { goals, free: 0, names: new Set(p.units.flatMap((u) => u.items.map((x) => x.name))) };
  const load = new Map(p.units.map((u) => [u.id, strain(u)]));
  const near = (u: OwnUnit, m: string) => Math.max(0, ...p.units.map((x) => { const gap = Math.abs(WEEKDAYS.indexOf(x.day) - WEEKDAYS.indexOf(u.day)); return x.id !== u.id && Math.min(gap, 7 - gap) === 1 ? load.get(x.id)![m] ?? 0 : 0; }));
  for (const u of [...p.units].sort((a, b) => WEEKDAYS.indexOf(a.day) - WEEKDAYS.indexOf(b.day))) {
    if (!u.fill) continue;
    let room = u.fill - unitMinutes(u);
    const here = unitSets(u), taken = new Set(Object.keys(POOLS).filter((id) => POOLS[id].members.some((m) => u.items.some((x) => x.name === m.name))));
    const list: Slot[] = [];
    while (list.length < FILL_MAX) {
      let best: { id: string; slot: Slot } | null = null, top = 0;
      for (const id of [...COMPOUND, ...SMALL]) {
        if (taken.has(id)) continue;
        const small = SMALL.includes(id), nth = used.get(id) ?? 0, slot = poolSlot(id, leadOf(id, ctx, nth), nth, small, goals.includes("kraft"), goals.includes("muskel"));
        if (slotMinutes(slot) > room) continue;
        const sh = musclesOf(slot.name);
        let s = 0;
        for (const [m, v] of Object.entries(sh)) s += v * Math.max(0, target(m) - (sets[m] ?? 0)) * (1 - 0.5 * Math.min(1, (here[m] ?? 0) / 6));
        s *= 1 - 0.9 * Math.max(0, ...Object.entries(sh).filter(([, v]) => v >= 1).map(([m]) => near(u, m)));
        s /= 1 + 0.4 * nth;
        if (s > top) { top = s; best = { id, slot }; }
      }
      if (!best) break;
      const { id, slot } = best;
      list.push({ ...slot, id: `fl-fill-${u.id}-${id}`, note: "Von der App ergänzt, um die Einheit zu füllen." });
      room -= slotMinutes(slot); taken.add(id); used.set(id, (used.get(id) ?? 0) + 1);
      for (const [m, v] of Object.entries(musclesOf(slot.name))) { const n = v * (slot.sets ?? 3); sets[m] = (sets[m] ?? 0) + n; here[m] = (here[m] ?? 0) + n; }
    }
    if (list.length) out[u.id] = list;
    load.set(u.id, Object.fromEntries(Object.entries(here).map(([m, n]) => [m, Math.min(1, n / 4)])));
  }
  return out;
}

function buildFree(p: OwnPlan, n: number, fills: Record<string, Slot[]> = {}): Role[] {
  const at = placeUnits(p.units, daysFor(p, n)), days = daysFor(p, n);
  const goals = p.goals.length ? p.goals : (["muskel"] as AxisId[]);
  const has = (g: AxisId) => goals.includes(g), lead = goals[0];
  const free = at.map((u, i) => (u ? -1 : i)).filter((i) => i >= 0);
  const sets = fixedSets(at.filter((u): u is OwnUnit => !!u));
  const load: Record<string, number>[] = at.map((u) => (u ? strain(u) : {}));
  const used = new Map<string, number>();
  // Aufgefülltes (2.8) zählt für die Woche und den Nachbartag mit
  at.forEach((u, i) => { for (const s of (u && fills[u.id]) || []) {
    if (s.pool) used.set(s.pool, (used.get(s.pool) ?? 0) + 1);
    for (const [m, v] of Object.entries(musclesOf(s.name))) { const k = v * (s.sets ?? 3); sets[m] = (sets[m] ?? 0) + k; load[i][m] = Math.min(1, (load[i][m] ?? 0) + k / 4); }
  } });
  const ctx: Ctx = { goals, free: free.length, names: new Set(p.units.flatMap((u) => u.items.map((x) => x.name))) };
  const lifting = lead === "muskel" || lead === "kraft";
  const target = targetOf(goals);
  const near = (i: number, m: string) => Math.max(0, ...at.map((_u, j) => { const gap = Math.abs(WEEKDAYS.indexOf(days[i]) - WEEKDAYS.indexOf(days[j])); return j !== i && Math.min(gap, 7 - gap) === 1 ? load[j][m] ?? 0 : 0; }));
  /** Anteil des Wochenziels, den die Einheiten von außen offen lassen */
  const tracked = [...BIG, "Gesäß", "Bizeps", "Trizeps", "Waden", "Rumpf"], open = tracked.reduce((t, m) => t + Math.max(0, target(m) - (sets[m] ?? 0)), 0) / tracked.reduce((t, m) => t + target(m), 0);
  // Bausteine für die Ziele auf die freien Tage verteilen
  const extras: Block[][] = free.map(() => []), fronts: Block[][] = free.map(() => []);
  free.forEach((_i, k) => {
    if (has("skill")) fronts[k].push({ type: "module", module: "sharpen", variant: "skill" });
    if (has("schnellkraft") && k < 3) {
      const pool = k % 2 ? "swing" : "jump", name = k % 2 ? "KB Swing" : "Box Jump";
      fronts[k].push({ type: "single", slot: { id: `fl-${pool}`, pool, name, sets: 4, reps: k % 2 ? "6" : "3", prog: k % 2 ? "double" : "reps", rest: 120, core: true, note: "Frisch und so schnell wie möglich. Hör auf, wenn du langsamer wirst." } });
    }
    // Ohne langen Lauf (2.6): Er machte den Krafttag jede vierte Woche bis zu 99 Minuten lang
    if (has("ausdauer") && k < 2) extras[k].push({ type: "module", module: "run", variant: k ? "grundlage" : "hart" });
    if (has("kondition") && (k < 2 || lead === "kondition") && !extras[k].length) extras[k].push({ type: "beast", id: `fl-bst-${k}`, classes: ["bestie"] });
    if (has("beweglichkeit") && (goals.length === 1 || free.length > 2 || k === free.length - 1)) extras[k].push({ type: "module", module: "flow", variant: k % 2 ? "slow" : "mobility" });
  });
  return free.map((i, k) => {
    const busy = fronts[k].length + extras[k].length * 2;
    // Deckt die Woche von außen schon fast alles (2.9), gehört der Tag dem Ziel: dann nur noch wenige oder keine Kraftübungen
    const floor = lifting || open > 0.4 ? 3 : open > 0.15 || !busy ? 2 : 0;
    const max = floor < 3 ? floor : Math.max(2, (lifting ? (lead === "kraft" && !has("muskel") ? 5 : 6) : 5) - busy - (free.length === 1 && n <= 3 ? 2 : free.length === 1 || (free.length === 2 && busy > 2) ? 1 : 0));
    const bigs = Math.min(max, max >= 5 ? 3 : 2);
    const today = new Set<string>(), blocks: Block[] = [];
    // Das Wochenziel verteilt sich auf die freien Tage; drei Übungen hat jeder Tag, auch wenn alles gedeckt ist
    const need = (m: string) => Math.max(0, (target(m) * (k + 1)) / free.length - (sets[m] ?? 0)) + (blocks.length < floor ? target(m) / (8 + (sets[m] ?? 0)) : 0);
    const muscles: Record<string, number> = {};
    const pick = (list: string[], small: boolean) => {
      let best = "", top = 0;
      for (const id of list) {
        if (today.has(id)) continue;
        const name = leadOf(id, ctx, used.get(id) ?? 0), sh = musclesOf(name);
        let s = 0;
        for (const [m, v] of Object.entries(sh)) s += v * need(m) * (1 - 0.35 * Math.min(1, (muscles[m] ?? 0) / 6));
        // Hauptmuskel gestern oder morgen stark belastet: nach hinten
        s *= 1 - 0.9 * Math.max(0, ...Object.entries(sh).filter(([, v]) => v >= 1).map(([m]) => near(i, m)));
        // Grundübungen gleichmäßig auf oben und unten, solange die Woche es braucht
        const half = HALF[id];
        if (!small && half && blocks.length && ![...today].some((x) => HALF[x] !== half)) s *= 0.75;
        s /= 1 + 0.4 * (used.get(id) ?? 0);
        if (s > top) { top = s; best = id; }
      }
      return best;
    };
    const add = (id: string, small: boolean) => {
      const nth = used.get(id) ?? 0, slot = poolSlot(id, leadOf(id, ctx, nth), nth, small, has("kraft"), has("muskel"));
      used.set(id, nth + 1); today.add(id);
      for (const [m, v] of Object.entries(musclesOf(slot.name))) { sets[m] = (sets[m] ?? 0) + v * (slot.sets ?? 3); muscles[m] = (muscles[m] ?? 0) + v * (slot.sets ?? 3); }
      blocks.push({ type: "single", slot });
    };
    for (let j = 0; j < bigs; j++) { const id = pick(COMPOUND, false); if (id) add(id, false); }
    for (let j = bigs; j < max; j++) { const id = pick(SMALL, true) || pick(COMPOUND, false); if (id) add(id, SMALL.includes(id)); }
    load[i] = Object.fromEntries(Object.entries(muscles).map(([m, v]) => [m, Math.min(1, v / 6)]));
    const all = [...fronts[k], ...blocks, ...extras[k]];
    const halves = new Set([...today].filter((x) => COMPOUND.includes(x)).map((x) => HALF[x]));
    const name = halves.size > 1 ? "Ganzkörper" : halves.has("unten") ? "Unterkörper" : halves.has("oben") ? "Oberkörper" : FREE_GOALS.find((g) => g.id === lead)!.name;
    return { name, location: "gym", minutes: 45, warmup: ["auto"], cooldown: ["cd_general"], blocks: all } as Role;
  });
}
/** Erste Übung des Pools, die nicht schon in einer festen Einheit steht; beim zweiten Mal in der Woche die nächste */
function leadOf(pool: string, ctx: Ctx, nth: number): string {
  const ms = POOLS[pool].members.filter((m) => !m.need && !RARE.has(m.name) && !ctx.names.has(m.name) && ["barbell", "dumbbell", "cable", "machine", "kettlebell", "bodyweight"].includes(m.group));
  const own = LEAD[pool] && !ctx.names.has(LEAD[pool]) ? ms.findIndex((m) => m.name === LEAD[pool]) : -1;
  if (own > 0) ms.unshift(...ms.splice(own, 1));
  return (ms[nth] ?? ms[0] ?? POOLS[pool].members[0]).name;
}
function poolSlot(pool: string, name: string, nth: number, small: boolean, heavy: boolean, muscle: boolean): Slot {
  const form = POOLS[pool].members.find((m) => m.name === name)?.form, loaded = !["bodyweight", "none"].includes(EXERCISES[name]?.equip ?? "bodyweight");
  const id = `fl-${pool}${nth ? `-${nth + 1}` : ""}`;
  if (form?.kind === "hold") return { id, pool, name, sets: 3, kind: "hold", hold: form.hold ?? 30, prog: "hold", rest: 60 };
  const strong = heavy && !small && nth === 0;
  const reps = form?.reps ?? (strong ? (loaded ? "4-6" : "5-8") : small ? "10-15" : muscle ? "6-10" : "8-12");
  return { id, pool, name, sets: strong ? 4 : 3, reps: `${reps}${/\/|m$|Schritte/.test(reps) || !EXERCISES[name]?.perSide ? "" : "/Seite"}`, prog: form?.prog ?? (loaded ? "double" : "reps"), rest: strong ? 150 : small ? 60 : 105, ...(small ? {} : { core: true }) };
}

/* ---------- Woche von außen: Achsen, Ziele, Name ---------- */

/** Minuten je Achse aller Einheiten von außen */
function unitAxes(units: OwnUnit[]): Record<AxisId, number> {
  const out = Object.fromEntries(FREE_GOALS.map((g) => [g.id, 0])) as Record<AxisId, number>;
  for (const u of units) for (const [a, m] of Object.entries(roleAxes(unitRole(u)))) out[a as AxisId] += m;
  return out;
}
/** Die ein oder zwei Achsen, die von außen am meisten trainiert werden */
export function topAxes(units: OwnUnit[]): AxisId[] {
  const x = unitAxes(units), list = (Object.keys(x) as AxisId[]).filter((a) => x[a] > 0).sort((a, b) => x[b] - x[a]);
  return list.filter((a, i) => !i || x[a] >= x[list[0]] * 0.4).slice(0, 2);
}
/** Ausgewogene Woche als Maßstab fürs Ausgleichen (2.9). Eine Setzung, keine Empfehlung aus Studien */
const EVEN: Record<AxisId, number> = { muskel: 0.24, kraft: 0.18, schnellkraft: 0.08, kondition: 0.14, ausdauer: 0.18, skill: 0.1, beweglichkeit: 0.08 };
/** Was neben den Einheiten von außen am meisten zu kurz kommt; ohne Einheiten Muskelaufbau und Kraft */
export function balanceGoals(units: OwnUnit[]): AxisId[] {
  const x = unitAxes(units), tot = Object.values(x).reduce((t, v) => t + v, 0);
  if (!tot) return ["muskel", "kraft"];
  return (Object.keys(EVEN) as AxisId[]).map((a) => ({ a, gap: EVEN[a] - x[a] / tot })).filter((y) => y.gap > 0.02).sort((p, q) => q.gap - p.gap).slice(0, 2).map((y) => y.a);
}
/** Prägt eine einzige Quelle mindestens die halbe Woche, trägt die Phase ihren Namen */
export function sourceName(p: OwnPlan): string | null {
  const ids = new Set(p.units.map((u) => u.group ?? u.id));
  return ids.size === 1 && p.units.length > 1 && p.units.length * 2 >= p.days.length ? p.units[0].name : null;
}

/* ---------- Quellen: so fragt das Interview (2.9) ---------- */

export type Detail = "grob" | "haken" | "log";
export interface Source {
  id: string; name: string; days: Weekday[]; detail: Detail; minutes: number; effort: 1 | 2 | 3;
  axes: Partial<Record<AxisId, number>>; muscles: Record<string, number>;
  /** Übungen je Tag */ items: Partial<Record<Weekday, OwnUnit["items"]>>; prep: boolean; fill?: number;
  /** Kennungen schon gespeicherter Einheiten: Daran hängen Haken und Gewichte */ ids: Partial<Record<Weekday, string>>;
}
const byDay = <T extends { day: Weekday }>(xs: T[]) => [...xs].sort((a, b) => WEEKDAYS.indexOf(a.day) - WEEKDAYS.indexOf(b.day));
export function sourcesOf(units: OwnUnit[]): Source[] {
  const out = new Map<string, Source>();
  for (const u of byDay(units)) {
    const id = u.group ?? u.id, detail: Detail = u.kind === "sport" ? "grob" : u.tick ? "haken" : "log";
    const s = out.get(id) ?? { id, name: u.name, days: [], detail, minutes: u.minutes ?? 60, effort: u.effort ?? 2, axes: detail === "grob" ? axesOf(u) : {}, muscles: detail === "grob" ? { ...mapOf(u) } : {}, items: {}, prep: u.prep ?? detail === "log", ...(u.fill ? { fill: u.fill } : {}), ids: {} };
    s.days.push(u.day); s.ids[u.day] = u.id;
    if (detail !== "grob") s.items[u.day] = u.items;
    out.set(id, s);
  }
  return [...out.values()];
}
export function unitsOf(sources: Source[]): OwnUnit[] {
  return byDay(sources.flatMap((s) => s.days.map((day): OwnUnit => {
    const base = { id: s.ids[day] ?? `${s.id}-${day}`, group: s.id, name: s.name.trim(), day, ...(s.fill ? { fill: s.fill } : {}) };
    return s.detail === "grob"
      ? { ...base, kind: "sport", items: [], minutes: s.minutes, effort: s.effort, axes: s.axes, muscles: s.muscles, prep: false }
      : { ...base, kind: "training", items: (s.items[day] ?? []).map((x) => (x.hold ? { ...x, reps: undefined } : { ...x, reps: (x.reps ?? "").replace(/\s/g, "").replace("–", "-") })), ...(s.detail === "haken" ? { tick: true as const, prep: false } : { prep: s.prep }) };
  })));
}

const memo = new WeakMap<OwnPlan, Focus>();
/** Der Orden einer Freelancer-Phase, für jede Zahl von Trainingstagen */
export function freelanceFocus(p: OwnPlan): Focus {
  let hit = memo.get(p);
  if (hit) return hit;
  const base = FOCUS_BY_ID[FREELANCER], goals = p.goals.length ? p.goals : (["muskel"] as AxisId[]);
  const roles: Focus["roles"] = {}, byDays: Record<number, string[]> = {};
  const fills = fillUnits(p);
  for (const u of byDay(p.units)) {
    const same = byDay(p.units.filter((x) => (x.group ?? x.id) === (u.group ?? u.id)));
    roles[unitKey(u)] = unitRole(u, fills[u.id], same.length > 1 ? `${u.name} · Einheit ${same.indexOf(u) + 1}` : u.name);
  }
  for (let n = 1; n <= 7; n++) {
    const at = placeUnits(p.units, daysFor(p, n)), free = buildFree(p, n, fills);
    const twice = (x: string) => free.filter((r) => r.name === x).length > 1;
    const seen: Record<string, number> = {};
    let k = 0;
    byDays[n] = at.map((u) => {
      if (u) return unitKey(u);
      const r = free[k], key = `frei_${n}_${++k}`;
      seen[r.name] = (seen[r.name] ?? 0) + 1;
      roles[key] = twice(r.name) ? { ...r, name: `${r.name} ${"ABCDEFG"[seen[r.name] - 1]}` } : r;
      return key;
    });
  }
  const n = Math.min(7, Math.max(1, p.days.length || 4));
  // Einordnung im Jahr: Prägen Einheiten von außen die Woche, zählt, was sie trainieren (2.9)
  const outer = p.units.length * 2 >= n ? topAxes(p.units) : [], cls = outer.length ? outer : goals, name = sourceName(p);
  hit = { ...base, ...(name ? { name, name_w: undefined, tagline: "Ein Plan von außen. Order hält das Jahr zusammen." } : {}),
    goals: { primary: GOAL[goals[0]], secondary: goals.slice(1).map((g) => GOAL[g]) }, class: { primary: CLASS[cls[0]], ...(cls[1] ? { secondary: CLASS[cls[1]] } : {}) },
    ...(outer.length && !goals.includes("muskel") ? { dose: { ...base.dose, muscle: "maintain" as const } } : {}), ...(goals.includes("skill") ? { sword_star: true as const } : {}),
    roles, byDays, week_4: byDays[n], week_3: byDays[3] };
  memo.set(p, hit);
  return hit;
}
/** Rollen in der Reihenfolge der Trainingstage: feste Einheiten an ihrem Tag, die freien der Reihe nach */
export function freelanceRoles(f: Focus, p: OwnPlan, days: Weekday[]): string[] {
  const list = f.byDays?.[days.length] ?? [], free = list.filter((k) => !f.roles[k].own);
  return placeUnits(p.units, days).map((u) => (u ? unitKey(u) : free.shift()!)).filter(Boolean);
}
