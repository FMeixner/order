/* Reps for Time (1.99, ausgebaut 2.0; Friedrich 22./23.12.2026): offene Sätze der Woche als kurzes, schnelles Ende des letzten
   passenden Tages. Offen heißt: Wochenziel je Muskel minus Erledigtes und Geplantes; was ausgefallen ist, fehlt also.
   - Übungen und Stufen stehen in data/modules/rft.json (leicht, mittel, schwer). Eine Übung kommt erst, wenn sie sitzt (geloggt oder Häkchen).
   - Stufe nach Ziel des Ordens: Kraft und Skill die schwerste, die sitzt; Muskel, Schnellkraft und die übrigen die mittlere;
     Kondition, Ausdauer und Fettverlust die leichte mit vielen Wiederholungen. Hohe Alltagslast: eine Stufe leichter.
   - Menge: offene Sätze × eigene Portion am Stück, auf eine runde Zahl.
   - Abwechslung: Was in den letzten vier Reps for Time dran war, pausiert, solange etwas anderes passt.
   Höchstens eine pro Woche, nie nach einer Bestie auf Zeit (die ist das schon), nicht an Tagen über einer guten Stunde. */
import rftJson from "../../data/modules/rft.json";
import { EXERCISES, FOCUS_BY_ID } from "../data";
import type { AppState, EquipmentProfile, PlanBlock, Weekday } from "../types";
import { packetSize } from "./dose";
import { timedBeast } from "./duration";
import { addDays, dayRoleMap, doseAt, mondayOf, plannedRoles } from "./plan";
import { bestReps } from "./pools";
import { available } from "./resolve";
import { allRuns } from "./runs";
import { beastSets, musclesOf } from "./volume";
import { WEEKDAYS } from "../types";
import { weekLoad } from "./weekload";
import { focusForCached } from "./weekplan";

export interface Rft { name: string; reps: number; sets: number; /** Päckchen: so viele gehen am Stück (nur im Hintergrund) */ packet: number; muscle: string; /** Seiten im Wechsel */ side?: boolean; /** im Orden festgelegt (2.1) */ fixed?: boolean; /** Kettlebell (kg) */ kg?: number }
export const RFT_MIN = 2;
/** So lang darf der Tag davor höchstens sein (Minuten) */
export const RFT_MAX_DAY = 62;
interface RftEx { name: string; min?: number; skill?: string; packet?: number; side?: boolean; /** Last: Kettlebell */ load?: "kb" }
export const RFT_GROUPS = (rftJson as unknown as { groups: { id: string; muscle: string; levels: RftEx[][] }[] }).groups;
export const RFT_NAMES = new Set(RFT_GROUPS.flatMap((g) => g.levels.flat().map((x) => x.name)));
export const forTime = (name: string) => RFT_NAMES.has(name);
export const rftKey = (x: Pick<Rft, "name" | "reps">) => `${x.name}:${x.reps}`;
const ROUND = [10, 15, 20, 25, 30, 40, 50, 60, 75, 100];
const CAP = [100, 75, 30];
const RECENT = 4;

/** Stufe 0–2 nach dem Hauptziel des Ordens */
export function rftLevel(goal: string | undefined, high: boolean): number {
  const l = goal === "strength" || goal === "skill" ? 2 : goal === "conditioning" || goal === "endurance" || goal === "fatloss" ? 0 : 1;
  return high ? Math.max(0, l - 1) : l;
}

/** So viele Sätze aus der Lücke des Ordens zählen höchstens; was diese Woche ausgefallen ist, kommt ganz dazu */
const GAP_MAX = 4;
/** Offene Sätze je Muskel in dieser Woche, aus Sicht von `date` (die Einheit `role` zählt immer als geplant) */
export function openSets(state: AppState, b: PlanBlock, week: number, role: string, date: string): Record<string, number> {
  const dose = doseAt(state, b, week), f = focusForCached(state, b, week);
  if (!dose || !f) return {};
  const mo = addDays(mondayOf(b.start), (week - 1) * 7);
  const planned = new Map(plannedRoles(state, b, week).map((r) => [r.role, r.sets]));
  const have: Record<string, number> = {}, lost: Record<string, number> = {};
  const add = (x: Record<string, number>, k = 1) => { for (const [m, v] of Object.entries(x)) have[m] = (have[m] ?? 0) + v * k; };
  for (const d of dayRoleMap(state, b, f, week)) {
    const s = state.sessions.find((x) => x.blockId === b.id && x.week === week && x.role === d.role && x.done);
    if (d.role !== role && s) {
      for (const e of Object.values(s.entries)) if (e.prog !== "none") add(musclesOf(e.name), e.sets.filter((q) => q.done).length);
      for (const r of allRuns(s).filter((q) => !!q.seconds)) add(beastSets(r.id, state.user, state));
    } else if (d.role === role || addDays(mo, WEEKDAYS.indexOf(d.day)) >= date) add(planned.get(d.role) ?? {});
    else for (const [m, v] of Object.entries(planned.get(d.role) ?? {})) lost[m] = (lost[m] ?? 0) + v;
  }
  return Object.fromEntries(Object.entries(dose.muscle).map(([m, t]) => [m, Math.min(Math.max(0, t - (have[m] ?? 0)), GAP_MAX + (lost[m] ?? 0))]));
}

/** Der Tag, der die Reps for Time trägt: der letzte offene ohne Bestie auf Zeit */
export function rftDay(state: AppState, b: PlanBlock, week: number, skip: (role: string, day: Weekday) => boolean): string | null {
  const f = focusForCached(state, b, week);
  if (!f) return null;
  const days = dayRoleMap(state, b, f, week).filter((d) => {
    const r = f.roles[d.role];
    return r && !r.skipped && !r.twoForm && !skip(d.role, d.day) && !timedBeast(r);
  });
  return days[days.length - 1]?.role ?? null;
}

/* Päckchen und Last (2.2, Friedrich 23.12.2026): Ein Päckchen ist, was am Stück geht, und soll zwischen 5 und 30 Wiederholungen
   liegen, sonst ist es kein harter Satz mehr (Schoenfeld et al., 2017). Nach dem Reps for Time fragt die App, wie oft abgesetzt
   wurde. Mehr als 30 am Stück heißt: zu leicht. Dann steigt die Last oder es kommt die nächstschwerere Übung, nicht mehr Sätze.
   Die Menge ist immer offene Sätze × Päckchen. */
export const PACKET_MIN = 5, PACKET_MAX = 30;
export interface RftSeen { reps: number; breaks: number; kg?: number; /** Wiederholungen je Anlauf */ run: number }
/** Letztes Mal mit Antwort auf „Wie oft abgesetzt?“ */
export function lastRun(state: AppState, name: string, before: string): RftSeen | null {
  const s = state.sessions.filter((x) => x.rft?.name === name && x.rft.breaks != null && x.date < before).sort((a, b) => b.date.localeCompare(a.date))[0];
  return s ? { reps: s.rft!.reps, breaks: s.rft!.breaks!, kg: s.rft!.kg, run: s.rft!.reps / (s.rft!.breaks! + 1) } : null;
}
const packetFor = (state: AppState, x: RftEx, best: Map<string, number>, date: string): number => {
  const logged = best.get(x.name), seen = lastRun(state, x.name, date);
  const base = state.packets?.[x.name] ?? x.packet ?? packetSize(x.name, state.user, state);
  // Ohne Absetzen geschafft: Es war noch Luft. Über 30 trägt die Last den Rest, dann beginnt das Päckchen wieder beim Ausgangswert
  const raw = seen ? (seen.run > PACKET_MAX && x.load ? base : seen.breaks ? seen.run : seen.run * 1.2) : logged ? Math.max(base, logged * 0.6) : base;
  const n = Math.max(PACKET_MIN, Math.min(seen ? PACKET_MAX : 25, Math.round(raw)));
  return x.side && n % 2 ? n + 1 : n;
};
/** Ohne Kettlebell am Ort geht eine Kurzhantel (wie in `available`) */
const weights = (p: EquipmentProfile) => [...new Set(p.kettlebells.length ? p.kettlebells : p.dumbbells)].sort((a, b) => a - b);
/** Gewicht für Übungen mit Kettlebell: zuletzt benutztes, nach „zu leicht“ die nächste Stufe darüber, nach „zu schwer“ darunter */
export function rftKg(state: AppState, x: RftEx, p: EquipmentProfile, before: string): number | undefined {
  const list = weights(p);
  if (x.load !== "kb" || !list.length) return undefined;
  const seen = lastRun(state, x.name, before);
  const log = state.sessions.filter((s) => s.done && s.date < before).sort((a, b) => b.date.localeCompare(a.date)).flatMap((s) => Object.values(s.entries)).find((e) => e.name === x.name)?.sets.find((q) => q.done && q.weight)?.weight;
  const last = seen?.kg ?? log;
  if (last == null) return list.find((k) => k >= 8) ?? list[list.length - 1];
  if (seen && seen.run > PACKET_MAX) return list.find((k) => k > last) ?? list[list.length - 1];
  if (seen && seen.run < PACKET_MIN) return [...list].reverse().find((k) => k < last) ?? list[0];
  return list.reduce((a, k) => (Math.abs(k - last) < Math.abs(a - last) ? k : a), list[0]);
}
/** Zu leicht: über 30 am Stück, und ein schwereres Gewicht gibt es hier nicht */
const outgrown = (state: AppState, x: RftEx, p: EquipmentProfile, before: string): boolean => {
  const seen = lastRun(state, x.name, before);
  return !!seen && seen.run > PACKET_MAX && (x.load !== "kb" || !weights(p).some((k) => k > (seen.kg ?? 0)));
};
const round = (goal: number) => ROUND.reduce((a, r) => (Math.abs(r - goal) < Math.abs(a - goal) || (r > a && Math.abs(r - goal) === Math.abs(a - goal)) ? r : a), ROUND[0]);
const sitsWith = (state: AppState, best: Map<string, number>) => { const ticks = new Set(state.user.skills ?? []); return (x: RftEx) => !x.min || (best.get(x.name) ?? 0) >= x.min || (!!x.skill && ticks.has(x.skill)); };

/** Festes Reps for Time eines Tages (2.1, Kensei): Übung und Menge stehen im Orden. Sind mehr Sätze offen, wächst die Menge bis auf
    drei Päckchen; ist die Übung zu leicht geworden, kommt die nächstschwerere, die sitzt und am Ort geht (2.2). */
export function fixedRft(state: AppState, r: { name: string; reps: number }, p: EquipmentProfile, date: string, open: Record<string, number> = {}): Rft {
  const g = RFT_GROUPS.find((q) => q.levels.flat().some((x) => x.name === r.name))!, all = g.levels.flat(), at = all.findIndex((q) => q.name === r.name);
  const best = bestReps({ sessions: state.sessions.filter((s) => s.date < date) }), sits = sitsWith(state, best);
  const x = !outgrown(state, all[at], p, date) ? all[at] : all.slice(at + 1).find((q) => available(q.name, p) && !(p.quiet && EXERCISES[q.name]?.loud) && sits(q) && !outgrown(state, q, p, date)) ?? all[at];
  const packet = packetFor(state, x, best, date), base = Math.max(1, Math.round(r.reps / 25));
  const sets = Math.max(base, Math.min(3, Math.round(open[g.muscle] ?? 0)));
  const reps = x === all[at] && sets === base && !lastRun(state, x.name, date) ? r.reps : round(sets * packet), kg = rftKg(state, x, p, date);
  return { name: x.name, reps, sets: Math.max(1, Math.round(reps / packet)), packet: Math.min(reps, packet), muscle: g.muscle, ...(x.side ? { side: true } : {}), ...(kg != null ? { kg } : {}), fixed: true };
}

export function rftFor(state: AppState, b: PlanBlock, week: number, role: string, p: EquipmentProfile, date: string): Rft | null {
  const open = openSets(state, b, week, role, date);
  const past = state.sessions.filter((s) => s.done && s.rft && s.date < date).sort((x, y) => y.date.localeCompare(x.date)).map((s) => s.rft!.name);
  const recent = past.slice(0, RECENT);
  // Können vor dieser Einheit: Was heute geloggt wird, ändert die Karte nicht mehr
  const best = bestReps({ sessions: state.sessions.filter((s) => s.date < date) });
  const fits = sitsWith(state, best), sits = (x: RftEx) => fits(x) && !outgrown(state, x, p, date);
  const want = rftLevel(FOCUS_BY_ID[b.focusId]?.goals?.primary, weekLoad(state.sections, b, week) === "high");
  const cand = RFT_GROUPS.flatMap((g) => {
    const n = open[g.muscle] ?? 0;
    if (n < RFT_MIN) return [];
    // Zielstufe, sonst leichter, sonst schwerer
    const order = [want, want - 1, want - 2, want + 1, want + 2].filter((l) => l >= 0 && l < g.levels.length);
    const l = order.find((k) => g.levels[k].some((x) => available(x.name, p) && !(p.quiet && EXERCISES[x.name]?.loud) && sits(x)));
    return l === undefined ? [] : g.levels[l].filter((x) => available(x.name, p) && !(p.quiet && EXERCISES[x.name]?.loud) && sits(x)).map((x) => ({ x, l, n, muscle: g.muscle }));
  });
  // Neues vor Bekanntem: zuletzt Gemachtes hinten, dann der größte Rückstand, dann am längsten nicht (oder nie) dran
  const ago = (name: string) => { const i = past.indexOf(name); return i < 0 ? 999 : i; };
  const hit = cand.map((c, i) => ({ ...c, i })).sort((a, z) => Number(recent.includes(a.x.name)) - Number(recent.includes(z.x.name)) || Math.abs(a.l - want) - Math.abs(z.l - want) || z.n - a.n || ago(z.x.name) - ago(a.x.name) || a.i - z.i)[0];
  if (!hit) return null;
  const packet = packetFor(state, hit.x, best, date), kg = rftKg(state, hit.x, p, date);
  const goal = Math.min(hit.l === 2 ? Math.max(CAP[2], 3 * packet) : CAP[hit.l], hit.n * packet);
  const reps = round(goal);
  return { name: hit.x.name, reps, sets: Math.max(1, Math.round(reps / packet)), packet: Math.min(reps, packet), muscle: hit.muscle, ...(hit.x.side ? { side: true } : {}), ...(kg != null ? { kg } : {}) };
}
