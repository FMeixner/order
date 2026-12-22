/* Orden mittendrin wechseln (1.99, Friedrich 22.12.2026, docs/UMBAU-2027.md G):
   Der neue Orden ordnet sich in die laufende Klammer („Fokus“) ein. Fest bleiben Vergangenes, die Grenzen der Klammern und
   alles, was von Hand gesetzt ist. Der neue Orden bekommt seine empfohlene Länge, höchstens bis zum Ende der Klammer; bleiben
   danach mindestens vier Wochen, folgt ein passender zweiter, sonst läuft der neue bis zum Klammerende.
   Trägt der neue Orden das Ziel der Klammer nicht, geht der Fokus für den Rest der Klammer mit. Spätere Klammern und Orden
   werden neu bewertet; geändert wird nur, was deutlich besser passt, damit das Jahr ruhig bleibt. */
import { FOCUS_BY_ID, KLAMMER_BY_ID, KLAMMERN } from "../data";
import type { AppState, KlammerId, PlanBlock } from "../types";
import { aimsOf, bindOf, effectiveLoads, gymDaysOf, kcalOfKlammer, kindScore, klammernOf, leadKlammer, rankInKlammer, shapeDev, type KindCtx } from "./klammer";
import { addDays, daysBetween, isTestBlock, mondayOf } from "./plan";
import type { Aim, DeficitWeights } from "./sequence";
import { loadOfWindow, travelOfWindow } from "./stack";

export type SwitchWhen = "next" | "now";
export interface SwitchOpts { aim: Aim; deficits: DeficitWeights; steer: DeficitWeights }
/** Mindestlänge eines Folgeordens in Wochen */
export const TAIL_MIN = 4;
/** Übliche Länge, begrenzt durch die Empfehlung des Ordens */
const TYPICAL = 6;
/** So viel besser muss ein späterer Orden bzw. Fokus passen, damit er den bisherigen ablöst */
const ORDER_EDGE = 1.5, KIND_EDGE = 1;

const byStart = (p: PlanBlock[]) => [...p].sort((a, b) => a.start.localeCompare(b.start));

/** Erster Tag des neuen Ordens: nächster Montag, oder heute (morgen, wenn heute schon trainiert wurde) */
export function switchDate(state: AppState, b: PlanBlock, when: SwitchWhen, today: string): string {
  if (when === "next") return addDays(mondayOf(today), 7);
  return state.sessions.some((s) => s.done && s.date === today) ? addDays(today, 1) : today < b.start ? b.start : today;
}

/** Länge des neuen Ordens bei `rest` Wochen bis zum Klammerende */
export function partWeeks(focusId: string, rest: number): number {
  const f = FOCUS_BY_ID[focusId];
  const want = Math.min(Math.max(TYPICAL, f?.weeks.min ?? 0), f?.weeks.max ?? 99);
  return rest - want < TAIL_MIN ? rest : want;
}

/** Neuer Plan nach dem Wechsel; null, wenn in der Klammer keine Woche mehr bleibt */
export function switchOrder(state: AppState, blockId: string, focusId: string, when: SwitchWhen, today: string, newId: () => string, opts: SwitchOpts): PlanBlock[] | null {
  const b = state.plan.find((x) => x.id === blockId);
  if (!b || !FOCUS_BY_ID[focusId]) return null;
  const cut = switchDate(state, b, when, today), mo = mondayOf(cut);
  const mates = byStart(state.plan.filter((x) => !isTestBlock(x) && (x.id === b.id || (!!b.meso && x.meso === b.meso))));
  const later = mates.filter((x) => x.start > b.start);
  // Von Hand gesetzte Teile der Klammer bleiben: Der neue Orden endet davor
  const pinned = later.find((x) => x.pin?.focus && x.start > cut);
  const end = pinned ? addDays(pinned.start, -1) : mates[mates.length - 1].end;
  const rest = Math.floor((daysBetween(mo, end) + 1) / 7);
  if (rest < 1) return null;
  const free = new Set(later.filter((x) => !pinned || x.start < pinned.start).map((x) => x.id));
  let plan = state.plan.filter((x) => !free.has(x.id) && !(x.id === b.id && cut <= b.start)).map((x) => (x.id === b.id ? { ...x, end: addDays(cut, -1) } : x));

  // Fokus: bleibt, wenn der neue Orden sein Ziel trägt; sonst geht er mit
  const f = FOCUS_BY_ID[focusId];
  const old = b.klammer ? KLAMMER_BY_ID[b.klammer] : undefined;
  const moves = !old || bindOf(f, old) === "none";
  const own = leadKlammer(focusId);
  const carries = (x: KlammerId | undefined, want: "lead" | "accept") => !!x && bindOf(f, KLAMMER_BY_ID[x]) === want;
  const kind: KlammerId | undefined = !moves ? b.klammer
    : carries(own, "lead") ? own : KLAMMERN.find((x) => carries(x.id, "lead"))?.id ?? (carries(own, "accept") ? own : KLAMMERN.find((x) => carries(x.id, "accept"))?.id) ?? own ?? b.klammer;
  const meso = moves || !b.meso ? newId() : b.meso;
  const eff = effectiveLoads(state.sections);
  const part = (start: string, stop: string, id: string, focus: string, pin?: PlanBlock["pin"]): PlanBlock => {
    const secs = state.sections;
    const load = secs?.length ? loadOfWindow(secs, start, stop) : b.load, travel = secs?.length ? travelOfWindow(secs, start, stop) : b.travel;
    const kcal = moves && kind ? kcalOfKlammer(KLAMMER_BY_ID[kind], start, stop, eff, load, travel).mode : b.kcal;
    return { id, focusId: focus, label: "", start, end: stop, load, travel, meso, ...(kind ? { klammer: kind, accent: KLAMMER_BY_ID[kind].axes[0] } : {}), ...(kcal ? { kcal } : {}), ...(b.schedule ? { schedule: b.schedule } : {}), ...(pin ? { pin } : {}) };
  };
  const w = partWeeks(focusId, rest);
  const first = part(cut, addDays(mo, 7 * w - 1), newId(), focusId, { focus: true });
  plan.push(first);

  const aims = aimsOf(opts.aim, state.yearAims), dev = shapeDev(state.yearShape), gym = gymDaysOf(state), elan = state.yearElan ? 1 : 0, pool = state.user.pool;
  const rank = (p: PlanBlock[], id: string) => rankInKlammer(p, id, pool, opts.steer, aims, gym, dev, elan);
  /** Bester Orden, der das Ziel trägt und kein direkter Nachbar ist */
  const best = (p: PlanBlock[], id: string) => {
    const s = byStart(p.filter((x) => !isTestBlock(x))), i = s.findIndex((x) => x.id === id);
    const near = new Set([s[i - 1]?.focusId, s[i + 1]?.pin?.focus ? s[i + 1].focusId : undefined]);
    const r = rank(p, id).filter((x) => !near.has(x.f.id));
    return r.find((x) => x.bind !== "none") ?? r[0];
  };
  // Rest der Klammer: ein Folgeorden, ab neun Wochen zwei
  let at = addDays(first.end, 1), left = rest - w;
  while (left >= TAIL_MIN) {
    const n = left > 8 ? Math.ceil(left / 2) : left;
    const p = part(at, addDays(at, 7 * n - 1), newId(), "");
    plan.push(p);
    const top = best(plan, p.id);
    plan = plan.map((x) => (x.id === p.id ? { ...x, focusId: top?.f.id ?? b.focusId } : x));
    at = addDays(at, 7 * n); left -= n;
  }

  // Das weitere Jahr: Klammer für Klammer neu bewerten, Fenster bleiben
  const ks = klammernOf(plan);
  const ctx: KindCtx = { aim: opts.aim, deficits: opts.deficits, steer: opts.steer, prev: kind, used: ks.filter((k) => k.start <= first.start).map((k) => k.kind), pool, aims: state.yearAims, dev };
  for (const k of ks.filter((x) => x.start > end)) {
    let nk = k.kind;
    const load = loadOfWindow(state.sections, k.start, k.end), travel = travelOfWindow(state.sections, k.start, k.end), win = { start: k.start, end: k.end };
    if (moves && state.sections?.length && !k.parts.some((p) => p.pin?.klammer || p.pin?.focus)) {
      const sc = (id: KlammerId) => kindScore(KLAMMER_BY_ID[id], load, travel, win, ctx);
      const top = KLAMMERN.map((x) => x.id).filter((x) => x !== "regeneration").sort((x, y) => sc(y) - sc(x))[0];
      if (sc(top) > sc(nk) + KIND_EDGE) {
        nk = top;
        const kc = kcalOfKlammer(KLAMMER_BY_ID[nk], k.start, k.end, eff, load, travel).mode;
        plan = plan.map((x) => (x.meso === k.meso && !isTestBlock(x) ? { ...x, klammer: nk, accent: KLAMMER_BY_ID[nk].axes[0], ...(x.pin?.kcal ? {} : { kcal: kc }) } : x));
      }
    }
    for (const p of k.parts) {
      if (p.pin?.focus) continue;
      const cur = plan.find((x) => x.id === p.id)!;
      const s = byStart(plan.filter((x) => !isTestBlock(x))), i = s.findIndex((x) => x.id === p.id);
      const doubled = s[i - 1]?.focusId === cur.focusId, own = rank(plan, p.id).find((x) => x.f.id === cur.focusId), top = best(plan, p.id);
      if (top && (doubled || !own || own.bind === "none" || top.score > own.score + ORDER_EDGE)) plan = plan.map((x) => (x.id === p.id ? { ...x, focusId: top.f.id } : x));
    }
    ctx.prev = nk; ctx.used.push(nk);
  }
  return byStart(plan);
}

export interface SwitchRow { start: string; end: string; focusId: string; klammer?: KlammerId; changed: boolean }
/** Vorschau ab dem Wechsel: neue Folge, mit Kennzeichen, was sich gegenüber dem alten Plan ändert */
export function switchRows(before: PlanBlock[], after: PlanBlock[], today: string): { before: SwitchRow[]; after: SwitchRow[] } {
  const rows = (p: PlanBlock[], o: PlanBlock[]): SwitchRow[] => byStart(p).filter((x) => x.end >= today && !isTestBlock(x)).map((x) => ({ start: x.start, end: x.end, focusId: x.focusId, klammer: x.klammer, changed: !o.some((y) => y.focusId === x.focusId && y.start === x.start && y.end === x.end && y.klammer === x.klammer) }));
  return { before: rows(before, after), after: rows(after, before) };
}
/** Wie oft in den letzten zwölf Monaten gewechselt wurde */
export const switchCount = (state: Pick<AppState, "orderSwitches">, today: string): number => (state.orderSwitches ?? []).filter((x) => x.date > addDays(today, -365)).length;
