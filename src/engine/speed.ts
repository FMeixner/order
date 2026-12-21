import type { AppState, Block, EquipmentProfile, Feedback, PlanBlock, SpeedDomain, SpeedMode, SpeedResult, SpeedRotationState } from "../types";
import { addDays, isoDate, mondayOf } from "./plan";
import { callView, type CallView } from "./call";
import { SPEED_DOMAINS, SPEED_PACE_GAPS, speedDomainLabel, speedModeFor, speedPaceKey, speedProtocol, speedUnavailableReason } from "./speedProtocol";

export const emptySpeedRotation = (): SpeedRotationState => ({ completions: [], results: {}, pace: { sword: 0, direction: 0 } });
const rotationOf = (state: AppState): SpeedRotationState => state.speedRotation ?? emptySpeedRotation();
const domainAt = (n: number): SpeedDomain => SPEED_DOMAINS[((n % SPEED_DOMAINS.length) + SPEED_DOMAINS.length) % SPEED_DOMAINS.length].id;
const paceLevel = (n: number | undefined) => Math.max(0, Math.min(SPEED_PACE_GAPS.length - 1, Math.round(n ?? 0)));

/** Montag der Kalenderwoche, nicht die Woche innerhalb einer Ordensphase. */
export function speedWeekKey(b: PlanBlock, week: number): string {
  return addDays(mondayOf(b.start), (Math.max(1, week) - 1) * 7);
}

/**
 * Domäne einer Kalenderwoche. Vergangene und aktuelle Wochen folgen ausschließlich echten Abschlüssen;
 * eine Pause verbraucht deshalb keine Domäne. Nur die Zukunftsprojektion darf offene Wochen als geplant zählen.
 */
export function speedDomainFor(state: AppState, weekKey: string, today = isoDate(new Date())): SpeedDomain {
  const completions = rotationOf(state).completions ?? [];
  const own = completions.filter((c) => c.weekKey === weekKey).sort((a, b) => a.date.localeCompare(b.date) || a.sessionId.localeCompare(b.sessionId))[0];
  // Innerhalb einer Woche bleibt die Domäne stabil, auch nach dem Abschluss und bei einem zweiten Orden.
  if (own) return own.domain;
  const currentWeek = mondayOf(today);
  if (weekKey > currentWeek) {
    const actualWeeks = new Set(completions.filter((c) => c.weekKey < weekKey && c.weekKey <= currentWeek).map((c) => c.weekKey));
    let count = actualWeeks.size;
    // Vorschau: ab der aktuellen Woche je offene Woche ein geplanter Abschluss. Nichts davon wird gespeichert.
    for (let w = currentWeek, guard = 0; w < weekKey && guard < 520; w = addDays(w, 7), guard++) {
      if (!completions.some((c) => c.weekKey === w)) count++;
    }
    return domainAt(count);
  }
  const priorWeeks = new Set(completions.filter((c) => c.weekKey < weekKey).map((c) => c.weekKey));
  return domainAt(priorWeeks.size);
}

/** Rohwert speichern; die Domäne wird aus dem globalen Ereignisprotokoll bestimmt. */
export function saveSpeedResult(state: AppState, result: SpeedResult, today = isoDate(new Date())): AppState {
  const sr = rotationOf(state);
  const domain = speedDomainFor(state, result.weekKey, today);
  return { ...state, speedRotation: { ...sr, results: { ...sr.results, [result.sessionId]: { ...result, domain } } } };
}

/** Pace-Regel: Überforderung regressiert, schwere Runde hält, sonst nur sauber und verständlich progressieren. */
export function nextSpeedPace(pace: number, feedback: Feedback, clean: boolean, understood: boolean): number {
  const current = paceLevel(pace);
  if (feedback === "zuschwer") return Math.max(0, current - 1);
  if (feedback === "schwer" || !clean || !understood) return current;
  return Math.min(SPEED_PACE_GAPS.length - 1, current + 1);
}

export interface SpeedRoundInput {
  sessionId: string;
  date: string;
  weekKey: string;
  domain: SpeedDomain;
  mode: "swordCalls" | "directionCalls";
  round: number;
  feedback: Feedback;
  clean: boolean;
  understood: boolean;
}

/** Eine Runde wird nur beim ersten Speichern für die Pace gewertet. Korrekturen verändern nicht noch einmal das Level. */
export function saveSpeedRoundFeedback(state: AppState, input: SpeedRoundInput, today = isoDate(new Date())): AppState {
  const sr = rotationOf(state);
  const key = speedPaceKey(input.mode)!;
  const currentPace = paceLevel(sr.pace?.[key]);
  const stored = sr.results[input.sessionId];
  const previous = stored?.mode === input.mode ? stored : undefined;
  const roundKey = String(input.round);
  const old = previous?.rounds?.[roundKey];
  const paceAfter = old ? old.paceAfter : nextSpeedPace(currentPace, input.feedback, input.clean, input.understood);
  const domain = speedDomainFor(state, input.weekKey, today);
  const result: SpeedResult = {
    ...(previous ?? {}),
    sessionId: input.sessionId,
    date: input.date,
    weekKey: input.weekKey,
    domain,
    mode: input.mode,
    startPace: previous?.startPace ?? currentPace,
    rounds: {
      ...(previous?.rounds ?? {}),
      [roundKey]: {
        feedback: input.feedback,
        clean: input.clean,
        understood: input.understood,
        paceBefore: old?.paceBefore ?? currentPace,
        paceAfter,
      },
    },
  };
  return {
    ...state,
    speedRotation: {
      ...sr,
      results: { ...sr.results, [input.sessionId]: result },
      pace: { ...sr.pace, [key]: old ? paceLevel(sr.pace?.[key]) : paceAfter },
    },
  };
}

export interface SpeedCardView {
  sessionId: string;
  weekKey: string;
  domain: SpeedDomain;
  mode: SpeedMode | null;
  title: string;
  dose: string;
  how: string;
  note: string;
  fallback: boolean;
  reduced: boolean;
  unit: "s" | "W" | "rpm" | null;
  higherBetter: boolean;
  valueLabel: string;
  rounds: number;
  callKey?: string;
  call?: CallView;
  result?: SpeedResult;
}

/** Sichtbare Karte aus Domäne, Equipment und Tagesform. Falls kein sicherer Modus existiert, bleibt mode null. */
export function speedCardView(
  state: AppState,
  b: PlanBlock,
  week: number,
  roleKey: string,
  block: Extract<Block, { type: "module" }>,
  profile: EquipmentProfile,
  reduced: boolean,
  date: string,
): SpeedCardView | null {
  const domain = block.speedDomain;
  if (!domain) return null;
  const sessionId = `${b.id}:${week}:${roleKey}`;
  const weekKey = speedWeekKey(b, week);
  const mode = speedModeFor(domain, profile);
  const protocol = speedProtocol(domain, mode, reduced);
  const stored = rotationOf(state).results[sessionId];
  const previous = stored?.mode === mode ? stored : undefined;
  let call: CallView | undefined;
  if (domain === "reactive" && protocol?.callVariant) {
    const synthetic: Block = { type: "module", module: "call", variant: protocol.callVariant, ...(reduced ? { short: true as const } : {}) };
    const view = callView(synthetic, state.user, week, profile, { short: reduced });
    if (view) {
      const key = speedPaceKey(mode!)!;
      const pace = paceLevel(rotationOf(state).pace?.[key]);
      call = { ...view, gap: SPEED_PACE_GAPS[pace], speed: { mode: key, pace, sessionId, weekKey, domain } };
    }
  }
  return {
    sessionId,
    weekKey,
    domain,
    mode,
    title: protocol?.title ?? speedDomainLabel(domain),
    dose: protocol?.dose ?? "Maximalreiz entfällt",
    how: protocol?.how ?? "",
    note: protocol ? protocol.note : speedUnavailableReason(domain, profile),
    fallback: protocol?.fallback ?? false,
    reduced,
    unit: previous?.unit ?? protocol?.unit ?? null,
    higherBetter: protocol?.higherBetter ?? false,
    valueLabel: protocol?.valueLabel ?? "",
    rounds: call?.rounds ?? protocol?.reps ?? 0,
    callKey: call ? `ca:${call.variant}` : undefined,
    call,
    result: previous,
  };
}

/** Erst ein vollständiger manueller Nachweis macht die Speed-Leistung für den Rotationsabschluss zulässig. */
export function speedResultComplete(result: SpeedResult | undefined, view: SpeedCardView, done: boolean[]): boolean {
  if (!result || !view.mode || result.mode !== view.mode || result.domain !== view.domain || result.weekKey !== view.weekKey) return false;
  if (view.domain === "reactive") {
    if (!view.callKey || view.rounds < 1) return false;
    for (let i = 0; i < view.rounds; i++) if (!done[i] || !result.rounds?.[String(i)]) return false;
    return true;
  }
  if (!result.clean || result.value == null || !Number.isFinite(result.value) || result.value <= 0) return false;
  if (view.domain === "directionChange" && result.startSide !== "links" && result.startSide !== "rechts") return false;
  return true;
}

/** Idempotenter Abschluss: nur erledigte Einheit, vollständiger Nachweis, keine Zukunft und nie zwei Wochenabschlüsse. */
export function completeSpeedRotation(
  state: AppState,
  result: SpeedResult | undefined,
  view: SpeedCardView,
  done: boolean[],
  today = isoDate(new Date()),
): AppState {
  if (!speedResultComplete(result, view, done) || !result || result.date > today) return state;
  if (!state.sessions.some((s) => s.id === result.sessionId && s.done)) return state;
  const sr = rotationOf(state);
  if (sr.completions.some((c) => c.weekKey === result.weekKey)) return state;
  const domain = speedDomainFor(state, result.weekKey, today);
  if (domain !== result.domain) return state;
  return {
    ...state,
    speedRotation: {
      ...sr,
      completions: [...sr.completions, { sessionId: result.sessionId, date: result.date, weekKey: result.weekKey, domain }],
    },
  };
}

/** Nur abgeschlossene Leistungen desselben Modus und derselben Einheit erscheinen im Vergleichsverlauf. */
export function speedHistory(state: AppState, domain: SpeedDomain, mode: SpeedMode, unit?: "s" | "W" | "rpm"): SpeedResult[] {
  const done = new Set(rotationOf(state).completions.map((c) => c.sessionId));
  return Object.values(rotationOf(state).results)
    .filter((r) => done.has(r.sessionId) && r.domain === domain && r.mode === mode && (unit == null || r.unit === unit || (r.unit == null && unit === "s")))
    .sort((a, b) => a.date.localeCompare(b.date) || a.sessionId.localeCompare(b.sessionId));
}
