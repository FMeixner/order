/* Wochensätze nach Rang des Ziels (2.6, Friedrich 23.12.2026).
   - Rang: Muskelaufbau als Ziel 1 läuft von 12 auf 16 Sätze für große Muskeln (8 auf 10 für Arme), als Ziel 2 von 8 auf 10 (5 auf 6).
     Alles andere erhält (5 und 3,5), auch Kraft: Dafür reichen wenige schwere Sätze (Pelland et al., 2024, Preprint).
   - Einstieg: Schnitt der letzten vier Trainingswochen aus dem Log, ohne Entlastung. Start höchstens 20 % darüber, nie über dem Startwert
     des Ziels. Wer früher schon beim Startwert von Ziel 1 war, beginnt mindestens bei zwei Dritteln davon (8). Ohne Verlauf zählt die
     Trainingserfahrung.
   - Anstieg: gleichmäßig über den Orden, höchstens ein Satz pro Woche; Entlastungswochen zählen nicht mit.
   - Bremse: Fallen bei mindestens zwei Übungen eines Muskels binnen drei Wochen die Wiederholungen beim selben Gewicht, bleibt das Ziel stehen.
   - Wer bisher wenig Volumen hatte (im Schnitt unter 6 Sätzen je großem Muskel), macht in den ersten drei Wochen zwei Sätze je Übung.
   Staffel, 20 %, 1 Satz und drei Wochen sind Setzungen. */
import type { AppState, Block, Focus, PlanBlock, Session, Slot, UserProfile } from "../types";
import { addDays, blockFocus, mondayOf } from "./plan";
import { isDeloaded } from "./deload";
import { musclesOf } from "./muscles";
import { weeklyVolume } from "./volume";

type Share = Record<string, number>;
export const BIG_MUSCLES = ["Brust", "Rücken", "Schultern", "Quadrizeps", "Beinbeuger", "Gesäß"];
const isBig = (mu: string) => BIG_MUSCLES.includes(mu);
/** Kensei bleibt bis zum Rückblick auf den Piloten bei der alten Rechnung (Friedrich, 23.12.2026) */
export const OLD_DOSE = new Set(["kensei"]);
export const RANK1: [number, number] = [12, 16];
const EASE_WEEKS = 3, EASE_BELOW = 6, SPAN = 4, RECENT_DAYS = 56, MORE = 1.2;

/** Rang des Muskelaufbaus im Orden: 1, 2 oder 0 (nur erhalten). Zählt auch die Einordnung des Ordens (`class`). */
export function muscleRank(f: Focus, b?: Pick<PlanBlock, "klammer">): 0 | 1 | 2 {
  const own = f.dose?.muscle;
  if (own === "maintain" || (b?.klammer === "regeneration" && !own)) return 0;
  if (f.goals.primary === "hypertrophy" || f.class?.primary === "muskel") return 1;
  if (own || f.goals.secondary?.includes("hypertrophy") || f.class?.secondary === "muskel") return 2;
  return 0;
}
/** Start und Ende je Muskel. Der eigene Richtwert gilt für Ziel 1 und große Muskeln, der Rest folgt im selben Verhältnis. */
export function ladder(u: Pick<UserProfile, "volumeRange">, rank: 0 | 1 | 2, mu: string): [number, number] {
  const big = isBig(mu), own = u.volumeRange;
  if (!rank) return big ? [5, 5] : [3.5, 3.5];
  if (own) { const k = (rank === 2 ? 2 / 3 : 1) * (big ? 1 : 2 / 3); return [own[0] * k, own[1] * k]; }
  return rank === 1 ? (big ? RANK1 : [8, 10]) : big ? [8, 10] : [5, 6];
}

export interface Before { /** Schnitt der letzten Wochen; null ohne Verlauf */ avg: Share | null; /** bester Schnitt über vier Wochen */ peak: Share }
const beforeMemo = new WeakMap<Session[], Map<string, Before>>();
/** Was vor dem Orden lief, nur aus dem Log */
export function volumeBefore(state: AppState, start: string): Before {
  const mon = mondayOf(start);
  const key = `${mon}|${JSON.stringify(state.deload ?? {})}|${state.user.level ?? ""}`;
  let m = beforeMemo.get(state.sessions);
  if (!m) beforeMemo.set(state.sessions, (m = new Map()));
  const hit = m.get(key);
  if (hit) return hit;
  const light = new Set(state.sessions.filter((s) => { const b = state.plan.find((p) => p.id === s.blockId); return b && isDeloaded(state, b, s.week); }).map((s) => mondayOf(s.date)));
  const weeks = weeklyVolume(state, start).filter((w) => w.monday < mon && !light.has(w.monday) && w.sessions > 0);
  const mean = (ws: typeof weeks): Share => { const o: Share = {}; for (const w of ws) for (const [mu, v] of Object.entries(w.sets)) o[mu] = (o[mu] ?? 0) + v / ws.length; return o; };
  const peak: Share = {};
  for (let i = 0; i + SPAN <= weeks.length; i++) for (const [mu, v] of Object.entries(mean(weeks.slice(i, i + SPAN)))) peak[mu] = Math.max(peak[mu] ?? 0, v);
  const recent = weeks.filter((w) => w.monday >= addDays(mon, -RECENT_DAYS)).slice(0, SPAN);
  // Eine einzelne Woche sagt noch nichts; nach langer Pause beginnt man unten
  const out: Before = { avg: weeks.length < 2 ? null : recent.length < 2 ? {} : mean(recent), peak };
  m.set(key, out);
  return out;
}

/** Startwert eines Muskels in diesem Orden */
export function startSets(state: AppState, start: string, rank: 0 | 1 | 2, mu: string): number {
  const [lo] = ladder(state.user, rank, mu);
  if (!rank) return lo;
  const top = ladder(state.user, 1, mu)[0], keep = ladder(state.user, 0, mu)[0] * MORE;
  const { avg, peak } = volumeBefore(state, start);
  if (!avg) return Math.min(lo, top * (state.user.level === "einsteiger" ? 0.5 : state.user.level === "erfahren" ? 1 : 5 / 6));
  return Math.min(lo, Math.max((avg[mu] ?? 0) * MORE, keep, (peak[mu] ?? 0) >= top ? (top * 2) / 3 : 0));
}

const topSet = (s: Session, name: string): { kg: number; reps: number } | null => {
  let best: { kg: number; reps: number } | null = null;
  for (const e of Object.values(s.entries)) if (e.name === name && e.prog !== "none") for (const x of e.sets) {
    if (!x.done || !x.reps) continue;
    const kg = x.weight ?? 0;
    if (!best || kg > best.kg || (kg === best.kg && x.reps > best.reps)) best = { kg, reps: x.reps };
  }
  return best;
};
const tiredMemo = new WeakMap<Session[], Map<string, Set<string>>>();
/** Muskeln, deren Übungen vor diesem Montag drei Wochen lang nachgeben: gleiches Gewicht, mindestens zwei Wiederholungen weniger */
export function tiredMuscles(sessions: Session[], monday: string): Set<string> {
  let m = tiredMemo.get(sessions);
  if (!m) tiredMemo.set(sessions, (m = new Map()));
  const hit = m.get(monday);
  if (hit) return hit;
  const list = sessions.filter((s) => s.done && s.date < monday && s.date >= addDays(monday, -21)).sort((a, b) => a.date.localeCompare(b.date));
  const down: Share = {}, seen: Share = {};
  for (const name of new Set(list.flatMap((s) => Object.values(s.entries).map((e) => e.name)))) {
    const runs = list.flatMap((s) => { const t = topSet(s, name); return t ? [{ ...t, date: s.date }] : []; });
    const last = runs[runs.length - 1], first = runs.find((r) => r.kg === last?.kg);
    if (!last || !first || addDays(first.date, 7) > last.date) continue;
    for (const [mu, v] of Object.entries(musclesOf(name))) if (v >= 1) { seen[mu] = (seen[mu] ?? 0) + 1; if (last.reps <= first.reps - 2) down[mu] = (down[mu] ?? 0) + 1; }
  }
  const out = new Set(Object.keys(down).filter((mu) => down[mu] >= 2 && down[mu] * 2 >= seen[mu]));
  m.set(monday, out);
  return out;
}

/** Ziel je Woche eines Muskels über den ganzen Orden (ohne Entlastung zu halbieren) */
export function ladderWeeks(state: AppState, pb: PlanBlock, rank: 0 | 1 | 2, mu: string, deload: boolean[]): number[] {
  const start = startSets(state, pb.start, rank, mu), top = Math.max(start, ladder(state.user, rank, mu)[1]);
  const steps = deload.filter((d) => !d).length - 1, max = isBig(mu) ? 1 : 2 / 3;
  const step = steps > 0 ? Math.min(max, (top - start) / steps) : 0;
  let now = start, first = true;
  return deload.map((d, i) => {
    if (d) return now;
    if (!first && !tiredMuscles(state.sessions, addDays(mondayOf(pb.start), 7 * i)).has(mu)) now = Math.min(top, now + step);
    first = false;
    return now;
  });
}

/** Bisher wenig Volumen: im Schnitt unter 6 Sätzen je großem Muskel und nie deutlich mehr; ohne Verlauf nur Einsteiger */
export function newToVolume(state: AppState, start: string): boolean {
  const { avg, peak } = volumeBefore(state, start), mean = (s: Share) => BIG_MUSCLES.reduce((n, mu) => n + (s[mu] ?? 0), 0) / BIG_MUSCLES.length;
  return avg ? mean(avg) < EASE_BELOW && mean(peak) < EASE_BELOW * 1.5 : state.user.level === "einsteiger";
}
const two = (s: Slot): Slot => {
  if (s.fixed || s.stages || s.amrapSeconds != null || (s.kind && s.kind !== "hold")) return s;
  const c = <T,>(x: T): T => (x && typeof x === "object" && ((x as { sets?: number }).sets ?? 0) > 2 ? { ...x, sets: 2 } : x);
  return { ...s, sets: Math.min(2, s.sets ?? 3), home: c(s.home), reise: c(s.reise) };
};
/** Die ersten drei Wochen mit zwei Sätzen je Übung. Kontrastpaare, Lernwege, Bestien, Module und feste Einheiten bleiben. */
export function easeShape(state: AppState, b: PlanBlock, week: number, f: Focus): Focus {
  if (week > EASE_WEEKS || OLD_DOSE.has(blockFocus(b)?.id ?? f.id) || !newToVolume(state, b.start)) return f;
  return { ...f, roles: Object.fromEntries(Object.entries(f.roles).map(([rk, r]) => [rk, r.own ? r : { ...r, blocks: r.blocks.map((x): Block =>
    x.type === "single" ? { ...x, slot: two(x.slot) } : x.type === "superset" ? { ...x, slots: x.slots.map(two) } : x) }])) };
}
