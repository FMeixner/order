/* „Diese Woche: 2 · 3 · 4 Tage“ (1.99, Friedrich 22.12.2026, docs/UMBAU-2027.md H): ersetzt „Fällt aus“ und „nur zwei/drei Tage“.
   Die Zahl führt, welche Tage bleiben, lässt sich antippen. Wirkt sofort; Erledigtes zählt mit und bleibt.
   - Zwei Tage, noch nichts erledigt, Orden mit Zwei-Tage-Form: diese Form auf den zwei Tagen, die bleiben (1.73).
   - Sonst: Die Inhalte der wegfallenden Tage werden auf die offenen eingearbeitet (`mergeRoles`, 1.72).
   Gespeichert wie bisher in `dayAdj` (skip mit three bzw. two); ältere Stände mit einfachem „Fällt aus“ wirken weiter. */
import { WEEKDAYS, type AppState, type Focus, type PlanBlock, type Weekday } from "../types";
import { setSkip } from "./dayadj";
import { dayRoleMap } from "./plan";

export interface WeekDay { day: Weekday; role: string; done: boolean; off: boolean }
export function weekDays(state: AppState, b: PlanBlock, f: Focus, week: number): WeekDay[] {
  const done = new Set(state.sessions.filter((x) => x.blockId === b.id && x.week === week && x.done).map((x) => x.role));
  return dayRoleMap(state, b, f, week).filter((d) => f.roles[d.role]).map((d) => ({ day: d.day, role: d.role, done: done.has(d.role), off: !done.has(d.role) && !!f.roles[d.role].skipped }));
}

/** Wählbare Tageszahlen: von zwei (bei kurzen Plänen eins) bis zum vollen Plan, nie weniger als schon erledigt */
export function dayOptions(days: WeekDay[]): number[] {
  const lo = Math.max(days.length >= 3 ? 2 : 1, days.filter((d) => d.done).length);
  return Array.from({ length: Math.max(0, days.length - lo + 1) }, (_, i) => lo + i);
}

function clear(state: AppState, b: PlanBlock, week: number, days: WeekDay[]): AppState {
  return days.filter((d) => !d.done).reduce((st, d) => setSkip(st, b, week, d.role, false), state);
}

/** Diese Tage fallen aus (Rollen); alles andere findet statt */
export function setOffDays(state: AppState, b: PlanBlock, f: Focus, week: number, off: string[]): AppState {
  const days = weekDays(state, b, f, week);
  const st = clear(state, b, week, days);
  const out = days.filter((d) => !d.done && off.includes(d.role));
  const stay = days.filter((d) => !out.includes(d));
  // Zwei-Tage-Form: alle wegfallenden Tage tragen sie, übrig bleiben genau die zwei gewählten
  if (stay.length === 2 && !days.some((d) => d.done && !f.roles[d.role].note?.startsWith("Diese Woche nur zwei Tage")) && f.two_day?.length === 2 && out.length) return out.reduce((x, d) => setSkip(x, b, week, d.role, true, false, false, true), st);
  return out.reduce((x, d) => setSkip(x, b, week, d.role, true, false, stay.some((s) => !s.done), false), st);
}

/** Zahl der Tage setzen. Zuerst fällt der gerade offene Tag weg, dann der, der am engsten zwischen den anderen liegt. */
export function setWeekDays(state: AppState, b: PlanBlock, f: Focus, week: number, n: number, sel?: string): AppState {
  const days = weekDays(state, b, f, week);
  let stay = [...days];
  const at = (d: WeekDay) => WEEKDAYS.indexOf(d.day);
  while (stay.length > n) {
    const open = stay.filter((d) => !d.done);
    if (!open.length) break;
    const gap = (d: WeekDay) => { const i = stay.indexOf(d); return (stay[i + 1] ? at(stay[i + 1]) - at(d) : 7) + (stay[i - 1] ? at(d) - at(stay[i - 1]) : 7); };
    const drop = open.find((d) => d.role === sel) ?? [...open].sort((x, y) => gap(x) - gap(y))[0];
    stay = stay.filter((d) => d !== drop);
  }
  return setOffDays(state, b, f, week, days.filter((d) => !stay.includes(d)).map((d) => d.role));
}
