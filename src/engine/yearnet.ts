/* Jahresnetz (1.60, Friedrich): Das Netz ist Setzung, die Messpunkte sind Wirkung. Es zeigt leistungsunabhängig, wohin das
   Jahr gewachsen ist: Jede erledigte Einheit zahlt einen Wochen-Anteil (1 / Trainingstage) nach dem Inhaltsprofil ihres
   Ordens ein (`orderProfile`). Ausfälle ziehen nichts ab — das Netz wächst nur. Ein Ring je Orden (kumuliert), außen das
   Jahresbild: dieselbe Rechnung mit allen geplanten Wochen. Wachstumssprache: gewachsen, wächst gerade, noch Raum.
   Hintergrund: informierendes statt kontrollierendes Feedback (Ryan & Deci, 2000). */
import { FOCI, FOCUS_BY_ID } from "../data";
import type { AppState, AxisId, Focus, PlanBlock } from "../types";
import { AXIS_ORDER, orderProfile, roleAxes, type AxisShares } from "./axes";
import { blockFocus, blockWeeks, dayRoleMap, isTestBlock, trainingDays } from "./plan";
import { yearWindow } from "./yearview";

const zero = (): AxisShares => Object.fromEntries(AXIS_ORDER.map((a) => [a, 0])) as AxisShares;
const add = (x: AxisShares, y: AxisShares, k = 1) => { for (const a of AXIS_ORDER) x[a] += y[a] * k; };
const sum = (x: AxisShares) => AXIS_ORDER.reduce((t, a) => t + x[a], 0);
const norm = (x: AxisShares): AxisShares => { const t = sum(x) || 1; const o = zero(); for (const a of AXIS_ORDER) o[a] = x[a] / t; return o; };

export interface NetRing { blockId: string; focusId: string; name: string; main: AxisId; weeks: number; /** kumuliert bis einschließlich dieses Ordens */ cum: AxisShares; running: boolean }
export interface YearNet { start: string; end: string; trained: AxisShares; plan: AxisShares; rings: NetRing[]; trainedWeeks: number; planWeeks: number }

const mainOf = (p: AxisShares): AxisId => AXIS_ORDER.reduce((m, a) => (p[a] > p[m] ? a : m), AXIS_ORDER[0]);
/** Profil als Anteile (0..1); Harlequin und Testwochen haben keins */
export function shareOf(f: Focus | null | undefined): AxisShares | null {
  if (!f || f.medley?.length) return null;
  return norm(orderProfile(f));
}

/** Profil einer Phase so, wie ihre Woche läuft (1.61.2): Rollen der Trainingstage, also auch der Grundlage-Tag */
export function blockShare(state: AppState, b: PlanBlock): AxisShares | null {
  const f = blockFocus(b);
  if (!f || f.medley?.length) return null;
  const roles = dayRoleMap(state, b, f).map((d) => f.roles[d.role]).filter(Boolean);
  if (!roles.length) return shareOf(f);
  const out = zero();
  for (const r of roles) add(out, norm(roleAxes(r!)), 1 / roles.length);
  return sum(out) ? out : shareOf(f);
}

/** Wochen je Achse, die ein Block bisher eingezahlt hat: jede erledigte Einheit 1/Trainingstage nach ihrem Inhalt
    (1.61.2: nach der Rolle, wie sie lief – ein Grundlage-Tag zahlt auf Ausdauer, nicht aufs Ordensprofil) */
export function blockTrained(state: AppState, b: PlanBlock): AxisShares {
  const out = zero();
  const n = Math.max(1, trainingDays(state, b).length);
  for (const s of state.sessions) {
    if (!s.done || s.blockId !== b.id) continue;
    const r = s.plan ?? FOCUS_BY_ID[s.focusId]?.roles[s.role];
    if (!r) continue;
    const x = roleAxes(r);
    if (!sum(x)) continue;
    add(out, norm(x), 1 / n);
  }
  return out;
}

export function yearNet(state: AppState, today: string, plan: PlanBlock[] = state.plan): YearNet {
  const win = yearWindow(plan, state.sections, today);
  const blocks = plan.filter((b) => !isTestBlock(b) && b.end >= win.start && b.start <= win.end).sort((a, b) => a.start.localeCompare(b.start));
  const trained = zero(), planned = zero();
  const rings: NetRing[] = [];
  for (const b of blocks) {
    const f = blockFocus(b);
    const p = blockShare(state, b);
    if (p) add(planned, p, blockWeeks(b));
    if (b.start > today) continue;
    const t = blockTrained(state, b);
    if (!sum(t)) continue;
    add(trained, t);
    rings.push({ blockId: b.id, focusId: b.focusId, name: f?.name ?? b.label ?? b.focusId, main: mainOf(p ?? t), weeks: sum(t), cum: { ...trained }, running: b.end >= today });
  }
  return { start: win.start, end: win.end, trained, plan: planned, rings, trainedWeeks: sum(trained), planWeeks: sum(planned) };
}

const fmt1 = (x: number) => String(Math.round(x * 10) / 10).replace(".", ",");
export const weeksLabel = (x: number) => `${fmt1(x)} ${Math.round(x * 10) === 10 ? "Woche" : "Wochen"}`;

/* ---------- Wunschform: Ordensfolgen für den Rest des Jahres ---------- */

export interface ShapeSuggestion { picks: { blockId: string; focusId: string }[]; result: AxisShares; error: number }

/** Künftige, noch nicht begonnene Phasen, die neu besetzt werden dürfen (keine angeheftete, kein Test) */
export function openBlocks(plan: PlanBlock[], today: string, end: string): PlanBlock[] {
  return plan.filter((b) => b.start > today && b.start <= end && !isTestBlock(b) && !b.pin).sort((a, b) => a.start.localeCompare(b.start));
}

/** Wählbare Orden: alle mit eigenem Profil (kein Harlequin) */
export function candidateOrders(): Focus[] {
  return FOCI.filter((f) => !f.manual && !f.medley?.length && sum(orderProfile(f)) > 0);
}

/** Bis zu drei Ordensfolgen, deren Netz der Wunschform am nächsten kommt (Strahlsuche über die offenen Phasen).
    Fehler = Abstand der Anteile (Form, nicht Größe), so zählt nur die Gestalt des Jahres. */
export function suggestShapes(state: AppState, today: string, wish: AxisShares, plan: PlanBlock[] = state.plan): ShapeSuggestion[] {
  const net = yearNet(state, today, plan);
  const open = openBlocks(plan, today, net.end);
  if (!open.length) return [];
  const fixed = zero();
  for (const b of plan) {
    if (isTestBlock(b) || b.end < net.start || b.start > net.end || open.includes(b)) continue;
    const p = blockShare(state, b);
    if (p) add(fixed, p, blockWeeks(b));
  }
  const w = norm(wish);
  const cands = candidateOrders().map((f) => ({ f, p: shareOf(f)! }));
  const err = (x: AxisShares) => { const n = norm(x); return Math.sqrt(AXIS_ORDER.reduce((t, a) => t + (n[a] - w[a]) ** 2, 0)); };
  type State = { picks: { blockId: string; focusId: string }[]; acc: AxisShares };
  let beam: State[] = [{ picks: [], acc: { ...fixed } }];
  for (const b of open) {
    const wk = blockWeeks(b);
    const next: (State & { e: number })[] = [];
    for (const s of beam) for (const c of cands) {
      // keinen Orden direkt zweimal hintereinander
      if (s.picks[s.picks.length - 1]?.focusId === c.f.id) continue;
      const acc = { ...s.acc }; add(acc, c.p, wk);
      next.push({ picks: [...s.picks, { blockId: b.id, focusId: c.f.id }], acc, e: err(acc) });
    }
    next.sort((x, y) => x.e - y.e);
    beam = next.slice(0, 12);
  }
  const seen = new Set<string>();
  const out: ShapeSuggestion[] = [];
  for (const s of beam) {
    const key = s.picks.map((p) => p.focusId).join(",");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ picks: s.picks, result: s.acc, error: err(s.acc) });
    if (out.length === 3) break;
  }
  return out;
}

/** Vorschlag übernehmen: nur der Orden der offenen Phasen wechselt, Daten und Länge bleiben */
export function applyShape(state: AppState, s: ShapeSuggestion): AppState {
  const by = new Map(s.picks.map((p) => [p.blockId, p.focusId]));
  return { ...state, plan: state.plan.map((b) => (by.has(b.id) && by.get(b.id) !== b.focusId ? { ...b, focusId: by.get(b.id)!, label: FOCUS_BY_ID[by.get(b.id)!]?.name ?? b.label, frozen: undefined, pin: { ...b.pin, focus: true } } : b)) };
}

/* ---------- Ordensabschluss ---------- */

export interface Closing { block: PlanBlock; name: string; weeks: number; grew: AxisId[]; room: AxisId | null; next?: PlanBlock; nextName?: string; swap?: Focus }

/** Zuletzt beendeter Orden (innerhalb von 21 Tagen): wo gewachsen, wo im Jahresbild noch Raum, und – nur bei deutlicher
    Abweichung – ein Orden für die nächste Phase, der dort mehr mitnimmt und die Hauptachse des geplanten behält. */
export function closingOf(state: AppState, today: string): Closing | null {
  const done = state.plan.filter((b) => !isTestBlock(b) && b.end < today && b.end >= addDaysLocal(today, -21)).sort((a, b) => b.end.localeCompare(a.end))[0];
  if (!done || state.closingSeen?.includes(done.id)) return null;
  const t = blockTrained(state, done);
  const weeks = sum(t);
  if (!weeks) return null;
  const grew = AXIS_ORDER.filter((a) => t[a] > 0).sort((a, b) => t[b] - t[a]).slice(0, 2);
  const net = yearNet(state, today);
  const tn = norm(net.trained), pn = norm(net.plan);
  const gap = AXIS_ORDER.map((a) => [a, pn[a] - tn[a]] as const).sort((x, y) => y[1] - x[1])[0];
  const room = gap && gap[1] >= 0.08 ? gap[0] : null;
  const next = state.plan.filter((b) => !isTestBlock(b) && b.start > done.end && !b.pin).sort((a, b) => a.start.localeCompare(b.start))[0];
  const nf = next ? blockFocus(next) : null;
  const np = shareOf(nf);
  let swap: Focus | undefined;
  if (room && np && next && next.start > today) {
    const main = mainOf(np);
    swap = candidateOrders().filter((f) => f.id !== nf!.id && mainOf(shareOf(f)!) === main && shareOf(f)![room] > np[room] + 0.08)
      .sort((x, y) => shareOf(y)![room] - shareOf(x)![room])[0];
  }
  return { block: done, name: blockFocus(done)?.name ?? done.label, weeks, grew, room, next, nextName: nf?.name, swap };
}

function addDaysLocal(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/* ---------- Wunschform im Assistenten (1.63) ----------
   Die Form wird als Radius je Achse gespeichert (0..1, wie gezeichnet). Fläche zählt: Anteil ∝ r². Aus der Form werden die
   Jahresziele: Achsen deutlich über dem Mittel (≥ 1,3 × 1/7 des Anteils), höchstens drei, größte zuerst. Flach → Allround. */
export type WishShape = Record<AxisId, number>;
export const flatShape = (r = 0.7): WishShape => Object.fromEntries(AXIS_ORDER.map((a) => [a, r])) as WishShape;
export function aimsFromShape(shape: WishShape): { aim: AxisId; prio: 1 | 2 | 3 }[] {
  const sh = norm(Object.fromEntries(AXIS_ORDER.map((a) => [a, Math.max(0, shape[a]) ** 2])) as AxisShares);
  return AXIS_ORDER.filter((a) => sh[a] >= 1.3 / AXIS_ORDER.length)
    .sort((a, b) => sh[b] - sh[a]).slice(0, 3)
    .map((aim, i) => ({ aim, prio: (i + 1) as 1 | 2 | 3 }));
}
/** Startform: gespeicherte Form, sonst aus den Zielen (1: voll, 2: 0,85, 3: 0,75, Rest 0,45), sonst flach */
export function shapeOf(saved: Partial<WishShape> | undefined, aims: { aim: AxisId; prio: number }[] | undefined): WishShape {
  if (saved && AXIS_ORDER.every((a) => typeof saved[a] === "number")) return saved as WishShape;
  if (!aims?.length) return flatShape();
  const r: Record<number, number> = { 1: 1, 2: 0.85, 3: 0.75 };
  return Object.fromEntries(AXIS_ORDER.map((a) => [a, r[aims.find((x) => x.aim === a)?.prio ?? 0] ?? 0.45])) as WishShape;
}
