/* Leistung gegen Normen (1.94, Friedrich 22.12.2026): jede Größe, für die norms.json eine Norm kennt, als Zeile im Stand.
   Die Norm folgt aus Geschlecht und Alter; der Wert kommt aus den Einheiten (Messpunkte, Log) oder alten Testwochen.
   Bänder einheitlich über die Punkte 0–100 von normScore: Bronze ab 45, Silber ab 70, Gold ab 90
   (bei Sportabzeichen-Normen sind das genau deren Stufen, bei Perzentilen etwa P45/P70/P90). */
import { NORMS } from "../data";
import type { AppState, AxisId } from "../types";
import { ageAt, findNorm, normScore, type NormResult } from "./normcore";
import { liftStand, repStand } from "./fitness";
import { addDays } from "./plan";
import { bodyweightNow, MESSPUNKTE, valuesOf, vo2FromRow2k } from "./messpunkte";

export type Band = "gold" | "silber" | "bronze" | "unter";
export const BAND_LABEL: Record<Band, string> = { gold: "Gold", silber: "Silber", bronze: "Bronze", unter: "auf dem Weg zu Bronze" };
export const bandOf = (score: number): Band => (score >= 90 ? "gold" : score >= 70 ? "silber" : score >= 45 ? "bronze" : "unter");

export interface PerfRow {
  test: string;
  name: string;
  axis: AxisId;
  /** Anzeige des Werts, null ohne Wert */
  value: string | null;
  date: string | null;
  /** Woher der Wert kommt */
  from: string | null;
  norm: NormResult | null;
  band: Band | null;
  /** Warum keine Norm oder kein Wert */
  why: string | null;
  /** Schätzung aus dem Puls (1.99, nur VO₂max): Verlauf zwischen den Tests */
  pulse?: { value: number; date: string; prev: number | null } | null;
  /** Nächster Messpunkt, wenn der Test einer ist */
  due: string | null;
}

const n1 = (x: number) => String(Math.round(x * 10) / 10).replace(".", ",");
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/** Reihenfolge und Anzeige; jeder Test mit Norm in norms.json steht hier (Test in performance.test) */
export const PERF_TESTS: { test: string; name: string; axis: AxisId }[] = [
  { test: "t-5rm-squat", name: "Kniebeuge (1RM ÷ Körpergewicht)", axis: "kraft" },
  { test: "t-5rm-push", name: "Bankdrücken (1RM ÷ Körpergewicht)", axis: "kraft" },
  { test: "t-pushups", name: "Liegestütze", axis: "kondition" },
  { test: "t-pullups", name: "Klimmzüge", axis: "kondition" },
  { test: "t-crunches", name: "Crunches", axis: "kondition" },
  { test: "t-row500", name: "500 m Rudern", axis: "kondition" },
  { test: "t-broad", name: "Standweitsprung", axis: "schnellkraft" },
  { test: "t-highjump", name: "Hochsprung", axis: "schnellkraft" },
  { test: "t-medball", name: "Medizinball-Stoß", axis: "schnellkraft" },
  { test: "t-vo2max", name: "VO₂max", axis: "ausdauer" },
  { test: "t-cooper", name: "Cooper-Test (12 Min)", axis: "ausdauer" },
  { test: "t-sitreach", name: "Sit and Reach", axis: "beweglichkeit" },
];

/** Cooper (1968): VO₂max ≈ (Strecke in m − 504,9) ÷ 44,73 */
export const vo2FromCooper = (m: number) => (m - 504.9) / 44.73;

/** Pulsverhältnis (Uth et al., 2004): VO₂max ≈ 15,3 × Maximalpuls ÷ Ruhepuls. Der Faktor stammt von gut trainierten Männern,
    die Schätzung taugt deshalb als Verlauf, nicht als Ersatz für den Test. */
export const vo2FromPulse = (rest: number, max: number): number | null => (rest >= 30 && rest <= 110 && max >= 120 && max <= 230 && max > rest ? Math.round(15.3 * (max / rest) * 10) / 10 : null);
export function pulseTrend(state: AppState, today: string): { value: number; date: string; prev: number | null } | null {
  const xs = (state.pulse ?? []).filter((x) => x.date <= today).sort((a, b) => a.date.localeCompare(b.date)).flatMap((x) => { const v = vo2FromPulse(x.rest, x.max); return v == null ? [] : [{ v, date: x.date }]; });
  const l = xs[xs.length - 1];
  return l ? { value: l.v, date: l.date, prev: xs[xs.length - 2]?.v ?? null } : null;
}

interface Raw { v: number; shown: string; date: string; from: string }
const last = (state: AppState, id: string, today: string) => valuesOf(state, id).filter((r) => r.date <= today).pop() ?? null;

function rawValue(state: AppState, test: string, today: string): Raw | null {
  const bw = bodyweightNow(state);
  switch (test) {
    case "t-5rm-squat": case "t-5rm-push": {
      const name = test === "t-5rm-squat" ? "BB Back Squat" : "BB Bench Press";
      const l = liftStand(state, today, 999).find((x) => x.name === name);
      if (l) return { v: l.now / (1 + 5 / 30), shown: bw ? `${n1(l.now / bw)} × KG` : `${l.now} kg 1RM`, date: l.date, from: `aus dem Log (${name})` };
      const t = last(state, test, today);
      return t ? { v: t.value, shown: `${n1(t.value)} kg × 5`, date: t.date, from: "Testwoche" } : null;
    }
    case "t-pushups": case "t-pullups": {
      const r = repStand(state, today).find((x) => x.fam === (test === "t-pushups" ? "pushup" : "pullup"));
      return r ? { v: r.reps, shown: `${r.reps} Wdh`, date: r.date, from: r.from === "Test" ? "Testwoche" : `aus dem Log (${r.from})` } : null;
    }
    case "t-vo2max": {
      const row = last(state, "t-row2k", today), coop = last(state, "t-cooper", today);
      const a = row ? vo2FromRow2k(row.value, bw) : null;
      const b = coop ? vo2FromCooper(coop.value) : null;
      const pick = a != null && (b == null || row!.date >= coop!.date) ? { v: a, date: row!.date, from: "geschätzt aus 2k Rudern" } : b != null ? { v: b, date: coop!.date, from: "geschätzt aus dem Cooper-Test" } : null;
      return pick ? { ...pick, shown: `${n1(pick.v)} ml/kg/min` } : null;
    }
    case "t-sitreach": {
      // Messpunkt je Seite (Back-Saver): Mittel beider Seiten als Orientierung an der beidbeinigen Norm
      const l = last(state, "t-sr-l", today), r = last(state, "t-sr-r", today);
      if (l && r) return { v: (l.value + r.value) / 2, shown: `${n1((l.value + r.value) / 2)} cm`, date: l.date > r.date ? l.date : r.date, from: "Messpunkt, Mittel beider Seiten" };
      const t = last(state, test, today);
      return t ? { v: t.value, shown: `${n1(t.value)} cm`, date: t.date, from: "Testwoche" } : null;
    }
    default: {
      const t = last(state, test, today);
      if (!t) return null;
      const shown = test === "t-row500" ? mmss(t.value) : test === "t-broad" || test === "t-highjump" ? `${n1(t.value)} cm` : test === "t-cooper" ? `${Math.round(t.value)} m` : test === "t-medball" ? `${n1(t.value)} m` : `${n1(t.value)}`;
      return { v: t.value, shown, date: t.date, from: MESSPUNKTE.some((m) => m.id === test) ? "Messpunkt" : "Testwoche" };
    }
  }
}

/** Nächster Messpunkt eines Tests (Sit and Reach über den Messpunkt der linken Seite) */
function dueOf(state: AppState, test: string, today: string): string | null {
  // Cooper und 2k Rudern teilen sich den Ausdauer-Messpunkt (1.96): der jüngere Wert zählt
  if (test === "t-vo2max" || test === "t-cooper") {
    const d = [last(state, "t-cooper", today), last(state, "t-row2k", today)].flatMap((x) => (x ? [x.date] : [])).sort().pop();
    return d ? addDays(d, 56) : today;
  }
  const id = test === "t-sitreach" ? "t-sr-l" : test;
  const d = MESSPUNKTE.find((m) => m.id === id);
  if (!d) return null;
  const l = last(state, id, today);
  return l ? addDays(l.date, d.every) : today;
}

const NEED: Record<string, string> = { "t-medball": "einen Medizinball", "t-highjump": "eine Hochsprunganlage", "t-row500": "ein Rudergerät", "t-vo2max": "ein Rudergerät oder eine Laufstrecke", "t-cooper": "eine Laufstrecke" };
/** Kein Ort, an dem der Messpunkt laufen kann (VO₂max: weder 2k Rudern noch Cooper) */
function placeless(state: AppState, test: string): boolean {
  const ids = test === "t-vo2max" ? ["t-row2k", "t-cooper"] : [test === "t-sitreach" ? "t-sr-l" : test];
  const defs = MESSPUNKTE.filter((m) => ids.includes(m.id));
  return defs.length > 0 && !defs.some((d) => state.equipment.some((p) => d.ok(p)));
}

export function performanceRows(state: AppState, today: string): { rows: PerfRow[]; missingProfile: boolean } {
  const { sex, birthYear } = state.user;
  const age = ageAt(birthYear, today);
  const bw = bodyweightNow(state);
  const rows = PERF_TESTS.map(({ test, name, axis }): PerfRow => {
    const raw = rawValue(state, test, today);
    const n = findNorm(test, undefined, sex, age);
    const hasAny = NORMS.some((x) => x.test === test);
    let why: string | null = null;
    // Ohne Profil steht der Hinweis einmal oben auf der Karte, nicht in jeder Zeile
    if (!sex || age == null) why = null;
    else if (!n) why = hasAny ? "keine Norm für dein Alter und Geschlecht" : "keine Norm";
    else if (!raw && placeless(state, test)) why = `Messpunkt braucht ${NEED[test] ?? "Ausrüstung"} an einem deiner Orte (Setup › Equipment)`;
    else if (!raw) why = dueOf(state, test, today) ? "kommt mit dem nächsten Messpunkt" : test === "t-5rm-squat" || test === "t-5rm-push" ? "kommt aus dem Log, sobald die Übung dran war" : test === "t-pushups" || test === "t-pullups" ? "kommt aus dem Log" : "noch kein Messpunkt im Orden";
    const norm = n && raw ? normScore(n, raw.v, bw) : null;
    if (n && raw && !norm) why = "Körpergewicht im Setup eintragen";
    return { test, name, axis, value: raw?.shown ?? null, date: raw?.date ?? null, from: raw?.from ?? null, norm, band: norm && !norm.noScore ? bandOf(norm.score) : null, why, due: dueOf(state, test, today), ...(test === "t-vo2max" ? { pulse: pulseTrend(state, today) } : {}) };
  });
  return { rows, missingProfile: !sex || age == null };
}
