/* Tagesanpassung: Kurz · Intensiv · Leise · Kein Platz · Schonend.
   - Kurz, Leise und Kein Platz lassen sich kombinieren; Intensiv steht allein (mehr Zeit und Last widerspricht Kurz).
   - Kurz, Leise und Kein Platz lassen sich je Wochentag merken (gilt in allen Phasen). Ein gemerkter Kurztag gleicht über die ganze
     Woche aus; ein spontaner nur in den Tagen danach. Ist danach nichts mehr, entfällt der Ausgleich.
   - Leise: leise Bestien, laute Übungen ersetzt (Sprünge, Langhantel vom Boden, Würfe), kein Laufen, keine Intervalle, kurzes Warm-up.
   - Kein Platz: Bestien und Übungen ohne Strecke (kein Lunge Walk, Crawl, Carry, Broad Jump, Sprint).
   Je Einheit überschreibt eine Wahl (true/false) das Gemerkte; ohne Wahl gilt das Gemerkte. */
import type { AppState, EquipmentProfile, PlanBlock, Weekday } from "../types";

export type DayKey = "short" | "quiet" | "tight" | "gentle";
export type FixKey = "short" | "quiet" | "tight" | "gentle";
export interface DayMods { short: boolean; quiet: boolean; tight: boolean; gentle: boolean; intense: boolean; skip: boolean; grow: boolean; three?: boolean; two?: boolean }

const sid = (b: PlanBlock, week: number, role: string) => `${b.id}:${week}:${role}`;

/** Gemerkt für diesen Wochentag. Der alte Kurztag der Phase (shortRole) wirkt nicht mehr: jeder Tag ist normal lang, gekürzt wird über Anpassen. */
export function remembered(state: AppState, _b: PlanBlock, _role: string, day: Weekday | undefined): Record<FixKey, boolean> {
  const f = day ? state.dayFlags?.[day] : undefined;
  return { short: !!f?.short, quiet: !!f?.quiet, tight: !!f?.tight, gentle: !!f?.gentle };
}

/** Wirksame Anpassung einer Einheit. `day`: Wochentag der Einheit in dieser Woche. */
export function dayMods(state: AppState, b: PlanBlock, week: number, role: string, day: Weekday | undefined): DayMods {
  const id = sid(b, week, role);
  const own = state.dayAdj?.[id] ?? {};
  const mem = remembered(state, b, role, day);
  const intense = !!state.energy?.[id];
  // Fällt aus: steht allein, die Einheit gibt ihr Wichtigstes an die Tage danach ab
  if (own.skip) return { short: false, quiet: false, tight: false, gentle: false, intense: false, skip: true, grow: !!own.grow, three: !!own.three, two: !!own.two };
  if (intense) return { short: false, quiet: false, tight: false, gentle: false, intense, skip: false, grow: false };
  return {
    short: own.short ?? mem.short,
    quiet: own.quiet ?? mem.quiet,
    tight: own.tight ?? mem.tight,
    gentle: own.gentle ?? mem.gentle,
    intense,
    skip: false,
    grow: false,
  };
}

/** Profil, wie es an diesem Tag gilt (Leise und Kein Platz als Eigenschaft des Tages, nicht des Orts) */
export const withDay = (p: EquipmentProfile, m: { quiet: boolean; tight: boolean }): EquipmentProfile =>
  m.quiet === !!p.quiet && m.tight === !!p.tight ? p : { ...p, quiet: m.quiet || undefined, tight: m.tight || undefined };

/** Schalter umlegen. Intensiv löst die anderen, die anderen lösen Intensiv. */
export function toggleMod(state: AppState, b: PlanBlock, week: number, role: string, day: Weekday | undefined, key: DayKey | "intense"): AppState {
  const id = sid(b, week, role);
  const cur = dayMods(state, b, week, role, day);
  const adj = { ...(state.dayAdj ?? {}) };
  const energy = { ...(state.energy ?? {}) };
  if (key === "intense") {
    if (cur.intense) delete energy[id];
    else {
      energy[id] = true;
      // Gemerktes für heute ausschalten, eigene Wahl verwerfen
      const mem = remembered(state, b, role, day);
      adj[id] = { ...(mem.short ? { short: false } : {}), ...(mem.quiet ? { quiet: false } : {}), ...(mem.tight ? { tight: false } : {}), ...(mem.gentle ? { gentle: false } : {}) };
      if (!Object.keys(adj[id]).length) delete adj[id];
    }
    return { ...state, dayAdj: adj, energy };
  }
  delete energy[id];
  const on = !cur[key];
  const mem = remembered(state, b, role, day);
  const next = { ...(adj[id] ?? {}) };
  const fallback = mem[key];
  if (on === fallback) delete next[key]; else next[key] = on;
  if (Object.keys(next).length) adj[id] = next; else delete adj[id];
  return { ...state, dayAdj: adj, energy };
}

/** Kurz, Leise oder Kein Platz für diesen Wochentag merken (oder vergessen). Kurz lässt sich nur für einen Wochentag merken. */
export function rememberMod(state: AppState, b: PlanBlock, week: number, role: string, day: Weekday, key: FixKey, on: boolean): AppState {
  const flags = { ...(state.dayFlags ?? {}) };
  if (key === "short" && on) for (const d of Object.keys(flags) as Weekday[]) if (flags[d]?.short) flags[d] = { ...flags[d], short: undefined };
  flags[day] = { ...(flags[day] ?? {}), [key]: on || undefined };
  for (const d of Object.keys(flags) as Weekday[]) if (!flags[d]?.short && !flags[d]?.quiet && !flags[d]?.tight && !flags[d]?.gentle) delete flags[d];
  // Alter Kurztag der Phasen: wird durch den Wochentag ersetzt
  const plan = key === "short" ? state.plan.map((p) => (p.shortRole ? { ...p, shortRole: undefined } : p)) : state.plan;
  // Die eigene Wahl für heute fällt weg, das Gemerkte gilt
  const id = sid(b, week, role);
  const adj = { ...(state.dayAdj ?? {}) };
  if (adj[id]) { const n = { ...adj[id] }; delete n[key]; if (Object.keys(n).length) adj[id] = n; else delete adj[id]; }
  const base = { ...state, dayFlags: flags, plan, dayAdj: adj };
  // Gemerkt heißt: heute an
  return on && !dayMods(base, b, week, role, day)[key] ? toggleMod(base, b, week, role, day, key) : base;
}

/** Fällt aus (Woche verdichten): an oder aus; grow erlaubt den übrigen Tagen bis zu 15 Minuten mehr.
    Andere Anpassungen der Einheit bleiben gespeichert und gelten wieder, wenn sie doch stattfindet. */
export function setSkip(state: AppState, b: PlanBlock, week: number, role: string, on: boolean, grow = false, three = false, two = false): AppState {
  const id = sid(b, week, role);
  const adj = { ...(state.dayAdj ?? {}) };
  const next = { ...(adj[id] ?? {}) };
  if (on) {
    next.skip = true;
    if (grow && !three && !two) next.grow = true; else delete next.grow;
    if (three && !two) next.three = true; else delete next.three;
    if (two) next.two = true; else delete next.two;
  } else { delete next.skip; delete next.grow; delete next.three; delete next.two; }
  if (Object.keys(next).length) adj[id] = next; else delete adj[id];
  return { ...state, dayAdj: adj };
}

/* Kurz-Woche nach Ausfällen (1.51.7, Friedrich): Sind mindestens zwei Einheiten ausgefallen (diese oder letzte Woche),
   bietet die App an, die (übrige) Woche kurz zu trainieren — etwa nach Krankheit oder bei hoher Belastung.
   Ausgefallen = „Fällt aus“ gewählt; in der Vorwoche zählt auch, was nicht gemacht wurde, sofern die Woche geloggt ist. */
export function missedSessions(state: AppState, b: PlanBlock, week: number, days: { role: string; optional?: boolean }[], prevDays: { role: string; optional?: boolean }[]): { cur: number; prev: number } {
  // Bewusst weniger Tage gewählt (three, two; 1.99) ist kein Ausfall, der nach Krankheit fragt
  const skip = (w: number, role: string) => { const a = state.dayAdj?.[`${b.id}:${w}:${role}`]; return !!a?.skip && !a.three && !a.two; };
  const done = (w: number, role: string) => state.sessions.some((s) => s.blockId === b.id && s.week === w && s.role === role && s.done);
  const logged = (w: number) => state.sessions.some((s) => s.blockId === b.id && s.week === w && s.done);
  const cur = days.filter((d) => !d.optional && skip(week, d.role)).length;
  const prev = week > 1 ? prevDays.filter((d) => !d.optional && (skip(week - 1, d.role) || (logged(week - 1) && !done(week - 1, d.role)))).length : 0;
  return { cur, prev };
}

/** Kurz-Woche annehmen: alle offenen Einheiten dieser Woche auf Kurz */
export function setShortWeek(state: AppState, b: PlanBlock, week: number, roles: string[], on: boolean): AppState {
  const key = `${b.id}:${week}`;
  const dayAdj = { ...(state.dayAdj ?? {}) };
  if (on) for (const r of roles) dayAdj[`${key}:${r}`] = { ...(dayAdj[`${key}:${r}`] ?? {}), short: true };
  return { ...state, dayAdj, shortWeek: { ...(state.shortWeek ?? {}), [key]: on ? "ja" : "nein" } };
}
