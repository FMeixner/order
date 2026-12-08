/* Beweglichkeit je Seite (1.60): Back-Saver Sit-and-Reach und Back-Scratch, links und rechts gemessen, kein „bester Wert“.
   Die Differenz zwischen den Seiten ist das Signal: ab ASYM_CM gilt eine Seite als enger. Die Korrektur bleibt eine Prise:
   die engere Seite beginnt und hält länger (etwa anderthalbmal), keine Extra-Sätze; dazu einmal pro Woche eine
   Endrange-Kraftübung. Sie fährt zurück, wenn die Differenz zweimal hintereinander unter der Schwelle liegt.
   Die Schwelle ist ein pragmatischer Startwert: Für diese Feldtests gibt es keine gut validierte Asymmetrie-Grenze. */
import type { AppState, TestResult } from "../types";

export const ASYM_CM = 5;
/** Faktor für die Haltezeit der engeren Seite */
export const TIGHT_HOLD = 1.5;

/** Sit-and-Reach je gestrecktem Bein; Back-Scratch je Arm oben (rechts = rechte Hand über die Schulter) */
export const MOB_TESTS = { srL: "t-sr-l", srR: "t-sr-r", bsL: "t-bs-l", bsR: "t-bs-r" } as const;

export type Side = "links" | "rechts";
export interface Tight { side: Side; diff: number }
export interface Mobility {
  /** Engere Schulter und die Richtung: unten = Innenrotation/Streckung (Hand hinter dem Rücken), oben = Flexion/Brustwirbelsäule */
  shoulder?: Tight & { where: "oben" | "unten" };
  /** Engeres Bein (Beinbeuger, unterer Rücken) */
  hip?: Tight;
}

const series = (s: Pick<AppState, "checkpoints">, id: string): TestResult[] => [...(s.checkpoints?.[id] ?? [])].sort((a, b) => a.date.localeCompare(b.date));

/** Messpaare (gleiches Datum) eines Tests, ältestes zuerst */
function pairs(s: Pick<AppState, "checkpoints">, l: string, r: string): { date: string; l: TestResult; r: TestResult }[] {
  const rs = new Map(series(s, r).map((x) => [x.date, x]));
  return series(s, l).filter((x) => rs.has(x.date)).map((x) => ({ date: x.date, l: x, r: rs.get(x.date)! }));
}

/** Aktiv, wenn die letzte Messung über der Schwelle liegt oder die vorletzte noch (Ausstieg erst nach zwei Messungen darunter) */
function active(ps: { l: TestResult; r: TestResult }[]): { l: TestResult; r: TestResult } | null {
  const last = ps[ps.length - 1];
  if (!last) return null;
  const over = (p: { l: TestResult; r: TestResult }) => Math.abs(p.l.value - p.r.value) >= ASYM_CM;
  if (over(last)) return last;
  const prev = ps[ps.length - 2];
  return prev && over(prev) ? prev : null;
}

export function mobilityState(s: Pick<AppState, "checkpoints">): Mobility {
  const out: Mobility = {};
  const hp = active(pairs(s, MOB_TESTS.srL, MOB_TESTS.srR));
  if (hp) out.hip = { side: hp.l.value < hp.r.value ? "links" : "rechts", diff: Math.abs(hp.l.value - hp.r.value) };
  const sp = active(pairs(s, MOB_TESTS.bsL, MOB_TESTS.bsR));
  if (sp) {
    // Die schwächere Konstellation (Arm oben) und welche Hand dort nicht weiterkam
    const worseTop: Side = sp.l.value < sp.r.value ? "links" : "rechts";
    const rec = worseTop === "links" ? sp.l : sp.r;
    const where = rec.variant === "oben" ? "oben" : "unten";
    const other: Side = worseTop === "links" ? "rechts" : "links";
    out.shoulder = { side: where === "oben" ? worseTop : other, where, diff: Math.abs(sp.l.value - sp.r.value) };
  }
  return out;
}

/** Lesbarer Satz für Karten und Ordensabschluss */
export function mobilityLine(m: Mobility): string | null {
  const parts = [
    m.shoulder ? `Schulter ${m.shoulder.side} enger (${m.shoulder.where === "unten" ? "Hand hinter dem Rücken" : "Arm über Kopf"})` : null,
    m.hip ? `Beinbeuger ${m.hip.side} enger` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}
