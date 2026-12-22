/* Reps for Time (1.99, Friedrich 22.12.2026, docs/UMBAU-2027.md C): offene Sätze der Woche als kurzes, schnelles Ende des letzten
   passenden Tages. Offen heißt: Wochenziel je Muskel minus Erledigtes und Geplantes; was ausgefallen ist, fehlt also.
   Menge: etwa 12 Wiederholungen je offenem Satz, aufgerundet auf 25 / 50, nach ausgefallenen Tagen bis 100 (Setzung).
   Nur Übungen mit `forTime` in exercises.json: unter Ermüdung sicher und sinnvoll schnell. Höchstens eine pro Woche, nie nach
   einer Bestie auf Zeit (die ist das schon), nicht an Tagen über einer guten Stunde. */
import { EXERCISES } from "../data";
import type { AppState, EquipmentProfile, PlanBlock, Weekday } from "../types";
import { packetSize } from "./dose";
import { addDays, dayRoleMap, doseAt, mondayOf, plannedRoles } from "./plan";
import { available } from "./resolve";
import { allRuns } from "./runs";
import { beastSets, musclesOf } from "./volume";
import { WEEKDAYS } from "../types";
import { focusForCached } from "./weekplan";

export interface Rft { name: string; reps: number; sets: number; /** Portionen, in denen es am Stück geht */ packet: number; muscle: string }
export const RFT_MIN = 2;
/** So lang darf der Tag davor höchstens sein (Minuten) */
export const RFT_MAX_DAY = 62;
const PICK: { muscle: string; names: string[]; cap: number }[] = [
  { muscle: "Rumpf", names: ["Jackknife", "Sit-Up"], cap: 100 },
  { muscle: "Brust", names: ["Push-Up", "Push-Up (Kneeling)"], cap: 100 },
  { muscle: "Rücken", names: ["Ring Row"], cap: 50 },
  { muscle: "Quadrizeps", names: ["Bodyweight Squat"], cap: 100 },
  { muscle: "Gesäß", names: ["KB Swing"], cap: 100 },
];
export const forTime = (name: string) => !!EXERCISES[name]?.forTime;
export const rftKey = (x: Pick<Rft, "name" | "reps">) => `${x.name}:${x.reps}`;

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
    return r && !r.skipped && !r.twoForm && !skip(d.role, d.day) && !r.blocks.some((x) => x.type === "beast" && !x.cardioKeep && x.pace !== "easy");
  });
  return days[days.length - 1]?.role ?? null;
}

export function rftFor(state: AppState, b: PlanBlock, week: number, role: string, p: EquipmentProfile, date: string): Rft | null {
  const open = openSets(state, b, week, role, date);
  // Abwechslung: was zuletzt dran war, kommt nur, wenn sonst nichts offen ist
  const lastName = state.sessions.filter((s) => s.done && s.rft && s.date < date).sort((x, y) => y.date.localeCompare(x.date))[0]?.rft?.name;
  const cand = PICK.map((x) => ({ ...x, n: open[x.muscle] ?? 0, name: x.names.find((n) => forTime(n) && available(n, p) && !(p.quiet && EXERCISES[n]?.loud)) }))
    .filter((x) => x.name && x.n >= RFT_MIN).sort((x, y) => Number(x.name === lastName) - Number(y.name === lastName) || y.n - x.n)[0];
  if (!cand?.name) return null;
  const reps = Math.min(cand.cap, Math.max(25, Math.ceil((cand.n * 12.5 - 1) / 25) * 25));
  return { name: cand.name, reps, sets: Math.max(1, Math.round(reps / 12.5)), packet: Math.max(5, Math.min(reps, packetSize(cand.name, state.user, state))), muscle: cand.muscle };
}
