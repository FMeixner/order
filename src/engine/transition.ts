/* Ordenswechsel: gemeinsamer Heute-Anker, Vorplanung des nächsten Ordens und ausdrückliche Entscheidung bei offenen Einheiten. */
import type { AppState, PlanBlock, Weekday } from "../types";
import { WEEKDAYS } from "../types";
import { addDays, blockAt, blockWeeks, daysBetween, dayRoleMap, freezeStartedWeek, isTestBlock, mondayOf, scheduleFor, trainingDays, weekInBlock } from "./plan";
import { resizeBlock } from "./stack";
import { focusFor } from "./weekplan";
import { weekDone } from "./who5";

export type TransitionDecision = "start" | "extend";

export interface TransitionInfo {
  /** Phasen-Id und konkrete Datumsgrenze; nach einer Verlängerung entsteht ein neuer Schlüssel. */
  key: string;
  previous: PlanBlock;
  next: PlanBlock;
  week: number;
  openRoles: string[];
  earlyDone: number;
}

export interface WeekTransitionWindow {
  anchor: string;
  current: PlanBlock | null;
  next: PlanBlock | null;
  defaultBlock: PlanBlock | null;
  show: boolean;
}

const byStart = (plan: PlanBlock[]) => [...plan].sort((a, b) => a.start.localeCompare(b.start));
const ownSchedule = (b: PlanBlock | null | undefined) => !!b?.schedule && Object.values(b.schedule).some(Boolean);

/** Wochen, die vollständig erledigt oder ausgefallen sind, lassen Heute auf die erste offene Woche vorrücken. */
export function todayAnchor(state: AppState, today: string): string {
  let anchor = today;
  for (let guard = 0; guard < 60; guard++) {
    const block = blockAt(state.plan, anchor);
    if (!block || isTestBlock(block)) break;
    if (!weekDone(state, block, weekInBlock(block, anchor))) break;
    const next = addDays(mondayOf(anchor), 7);
    if (!blockAt(state.plan, next)) break;
    anchor = next;
  }
  return anchor;
}

/** Auswahlrahmen für Setup › Deine Woche: nur aktuelle und unmittelbar nächste Ordensphase. */
export function weekTransitionWindow(state: AppState, today: string): WeekTransitionWindow {
  const anchor = todayAnchor(state, today);
  const at = blockAt(state.plan, today);
  const current = at && !isTestBlock(at) ? at : null;
  const next = byStart(state.plan).find((b) => b.start > today && !isTestBlock(b)) ?? null;
  const anchored = blockAt(state.plan, anchor);
  const earlyNext = anchor !== today && !!next && anchored?.id === next.id;
  const soon = !!next && daysBetween(today, next.start) <= 7;
  const show = !!current && !!next && (earlyNext || soon);
  const defaultBlock = earlyNext ? next : current;
  return { anchor, current, next, defaultBlock, show };
}

/** Verbindlicher Schlüssel einer Ordensgrenze. Datum statt nur Block-Id erlaubt die erneute Nachfrage nach einer Verlängerung. */
export function transitionKey(previous: PlanBlock, next: PlanBlock): string {
  return `${previous.id}:${previous.end}:${next.id}:${next.start}`;
}

/** Offener Übergang am kalendarischen Start des neuen Ordens. Ältere Wochen und Testwochen dazwischen lösen nichts aus. */
export function pendingTransition(state: AppState, today: string): TransitionInfo | null {
  const plan = byStart(state.plan);
  const started = plan.filter((b) => b.start <= today && !isTestBlock(b));
  const next = started[started.length - 1];
  if (!next) return null;
  // Nach einer Verlängerung ist der alte Orden wieder die letzte gestartete Phase. Sein bereits entschiedener
  // Ausgang darf dann nicht einen noch älteren Übergang davor wieder öffnen.
  if (Object.keys(state.transitionDecisions ?? {}).some((key) => key.startsWith(`${next.id}:`))) return null;
  const index = plan.findIndex((b) => b.id === next.id);
  const previous = index > 0 ? plan[index - 1] : undefined;
  if (!previous || isTestBlock(previous) || previous.end !== addDays(next.start, -1)) return null;
  const key = transitionKey(previous, next);
  if (state.transitionDecisions?.[key]) return null;
  const week = blockWeeks(previous);
  const focus = focusFor(state, previous, week);
  if (!focus) return null;
  const days = dayRoleMap(state, previous, focus, week);
  const done = new Set(state.sessions.filter((s) => s.blockId === previous.id && s.week === week && s.done).map((s) => s.role));
  const openRoles = days.filter((d) => !done.has(d.role) && !focus.roles[d.role]?.skipped).map((d) => d.role);
  if (!openRoles.length) return null;
  const earlyDone = state.sessions.filter((s) => s.blockId === next.id && s.done).length;
  return { key, previous, next, week, openRoles, earlyDone };
}

/** Beim ersten Eingriff in die Vorplanung wird der aktuell wirksame Wochenplan vollständig kopiert. */
export function snapshotWeekPlan(state: AppState, target: PlanBlock, source: PlanBlock | null): AppState {
  // Beim Update immer den neuesten Block aus dem State lesen, nicht eine möglicherweise veraltete Render-Referenz.
  const currentTarget = state.plan.find((b) => b.id === target.id) ?? target;
  const currentSource = source ? state.plan.find((b) => b.id === source.id) ?? source : null;
  if (!currentSource || target.id === currentSource.id || ownSchedule(currentTarget)) return state;
  const effective = scheduleFor(state, currentSource);
  const schedule = Object.fromEntries(WEEKDAYS.map((day) => [day, effective[day] ?? null])) as PlanBlock["schedule"];
  return { ...state, plan: state.plan.map((b) => b.id === target.id ? { ...b, schedule } : b) };
}

/** Ort setzen: globale Änderung nur für die aktuelle Phase ohne eigenen Plan, sonst phaseneigener Ort. */
export function setWeekPlace(state: AppState, target: PlanBlock, source: PlanBlock | null, day: Weekday, pid: string): AppState {
  const prepared = snapshotWeekPlan(state, target, source);
  const current = prepared.plan.find((b) => b.id === target.id) ?? target;
  const phaseOwn = (!!source && target.id !== source.id) || ownSchedule(current);
  if (!phaseOwn) return { ...prepared, schedule: { ...prepared.schedule, [day]: pid || null } };
  return { ...prepared, plan: prepared.plan.map((b) => b.id === target.id ? { ...b, schedule: { ...b.schedule, [day]: pid || null } } : b) };
}

/** Schlüssel der gewünschten Tageszahl (1.88): eigener Plan der Phase → Block-Id, sonst der allgemeine Wochenplan */
export function dayTargetKey(state: AppState, target: PlanBlock, source: PlanBlock | null): string {
  const current = state.plan.find((b) => b.id === target.id) ?? target;
  return (!!source && target.id !== source.id) || ownSchedule(current) ? target.id : "*";
}

/** Gewünschte Tageszahl, sonst die Zahl der Tage mit Ort */
export function dayTargetOf(state: AppState, target: PlanBlock, source: PlanBlock | null): number {
  return state.dayTarget?.[dayTargetKey(state, target, source)] ?? trainingDays(state, target).length;
}

/** Band im Setup (1.88): Die Zahl führt. Weniger Tage: die spätesten Tage der Woche verlieren ihren Ort, bis es passt. Mehr Tage: nur die Zahl wird gemerkt, die Tage wählt der Nutzer. Eine angebrochene Woche
    wird vorher eingefroren und bleibt, wie sie geplant war. */
export function setDayCount(state: AppState, target: PlanBlock, source: PlanBlock | null, n: number, today: string): AppState {
  let st = freezeStartedWeek(state, source, today);
  const key = dayTargetKey(st, target, source);
  st = { ...st, dayTarget: { ...(st.dayTarget ?? {}), [key]: n } };
  const days = trainingDays(st, target);
  if (days.length <= n) return st;
  const drop = [...days].reverse().slice(0, days.length - n);
  for (const d of drop) st = setWeekPlace(st, target, source, d, "");
  return st;
}

/** Entscheidung anwenden. „Start“ verändert keine Trainingsdaten; „Extend“ verschiebt nur Plangrenzen um sieben Tage. */
export function applyTransitionDecision(state: AppState, info: TransitionInfo, decision: TransitionDecision, today: string): AppState {
  const transitionDecisions = { ...(state.transitionDecisions ?? {}), [info.key]: decision };
  if (decision === "start") return { ...state, transitionDecisions };
  const plan = resizeBlock(state.plan, info.previous.id, 1, today, true);
  return plan === state.plan ? state : { ...state, plan, transitionDecisions };
}
