/* Messpunkte (1.53): Statt Testwochen stecken die Tests in normalen Einheiten. Was das Log schon misst (Kraft,
   Kraftausdauer, Bestienzeiten), wird nicht getestet. Fällig ist ein Messpunkt, wenn sein letzter Wert (Messpunkt,
   Checkpoint oder alte Testwoche) älter ist als sein Abstand. Je Einheit höchstens einer am Anfang (frisch nach dem
   Warm-up) und einer am Ende (vor dem Cool-down); in Entlastungswochen, Testwochen und an Kurztagen keiner am Ende. */
import { TESTWEEK } from "../data";
import type { AppState, EquipmentProfile, TestResult } from "../types";
import { addDays } from "./plan";

export type MessPos = "start" | "end" | "close";
export interface MessDef { id: string; every: number; pos: MessPos; ok: (p: EquipmentProfile) => boolean; how: string }

/** Reihenfolge = Vorrang, wenn an einer Stelle zwei fällig sind */
export const MESSPUNKTE: MessDef[] = [
  // Sprung und Sprint (1.60): nicht bei „Leise“ oder „Kein Platz“
  { id: "t-sprint30", every: 28, pos: "start", ok: (p) => p.has.sprint && !p.quiet && !p.tight, how: "Frisch nach dem Warm-up, zwei Versuche, der bessere zählt." },
  { id: "t-broad", every: 28, pos: "start", ok: (p) => !p.quiet && !p.tight, how: "Frisch nach dem Warm-up, drei Versuche, der beste zählt." },
  { id: "t-row2k", every: 56, pos: "end", ok: (p) => p.has.rower && (p.has.machines || p.has.cable), how: "Am Ende, vor dem Cool-down. Alle acht Wochen." },
  { id: "t-hr10", every: 28, pos: "end", ok: (p) => p.has.rower, how: "Am Ende, locker. Ersetzt eine Bestie oder den Ausklang, wenn du magst." },
  { id: "t-burpees", every: 28, pos: "end", ok: (p) => !p.quiet && !p.tight, how: "Am Ende, vor dem Cool-down. Timer: 60 s." },
  // Beweglichkeit je Seite (1.60): ganz am Schluss nach dem Cool-down, mit warmem Gewebe; überall machbar (Wand, Handtuch)
  { id: "t-sr-l", every: 28, pos: "close", ok: () => true, how: "Nach dem Cool-down, Gewebe ist warm. Beide Tests, je Seite." },
];

export const TEST_BY_ID = Object.fromEntries([...TESTWEEK.cups.flatMap((c) => c.tests), ...(TESTWEEK.messpunkte ?? [])].map((t) => [t.id, t]));

/** Körpergewicht: eigener Eintrag, sonst der letzte Testwert */
export const bodyweightNow = (state: Pick<AppState, "user" | "tests">): number | null => state.user.bodyweight || (state.tests["t-bodyweight"] ?? []).slice(-1)[0]?.value || null;

/** Alle Werte eines Tests: Messpunkte und Checkpoints (state.checkpoints) plus alte Testwochen, nach Datum */
export function valuesOf(state: Pick<AppState, "tests" | "checkpoints">, id: string): TestResult[] {
  return [...(state.checkpoints?.[id] ?? []), ...(state.tests[id] ?? [])].sort((a, b) => a.date.localeCompare(b.date));
}

/** Fällig an diesem Tag? Ohne Wert sofort; sonst, wenn der letzte Wert `every` Tage zurückliegt. Heute schon gemessen zählt als fällig (Karte bleibt sichtbar). */
export function messDue(state: Pick<AppState, "tests" | "checkpoints">, d: MessDef, date: string): boolean {
  const vs = valuesOf(state, d.id).filter((r) => r.date <= date);
  const last = vs[vs.length - 1];
  if (!last) return true;
  if (last.date === date) return (state.checkpoints?.[d.id] ?? []).some((r) => r.date === date);
  return addDays(last.date, d.every) <= date;
}

/** Messpunkte einer Einheit: höchstens einer am Anfang und einer am Ende */
export function messFor(state: Pick<AppState, "tests" | "checkpoints">, profile: EquipmentProfile, date: string, opts: { noEnd?: boolean; skip?: string[]; zone2?: boolean } = {}): Partial<Record<MessPos, MessDef>> {
  const out: Partial<Record<MessPos, MessDef>> = {};
  // Grundlage-Tag (1.54): nur der Pulstest, und zwar am Anfang — er ersetzt die ersten zehn Minuten
  if (opts.zone2) {
    const hr = MESSPUNKTE.find((d) => d.id === "t-hr10")!;
    return hr.ok(profile) && messDue(state, hr, date) ? { start: { ...hr, pos: "start", how: "Die ersten 10 Minuten des ruhigen Laufs: flache Strecke, gleiches Tempo wie beim letzten Mal (oder feste Wattzahl auf Rad oder Ruderer), Puls der letzten 5 Minuten eintragen." } } : {};
  }
  for (const d of MESSPUNKTE) {
    if (out[d.pos] || !TEST_BY_ID[d.id] || opts.skip?.includes(d.id)) continue;
    if ((d.pos === "end" || d.pos === "close") && opts.noEnd) continue;
    if (d.ok(profile) && messDue(state, d, date)) out[d.pos] = d;
  }
  // Höchstens ein Test am Ende: Beweglichkeit wartet, wenn schon 2k, Puls oder Burpees anstehen
  if (out.end && out.close) delete out.close;
  return out;
}

/** VO₂max aus 2000 m Rudern (Concept2): Watt = 2,80 / (s/m)³, VO₂ = Watt × 12,9 + 382 ml/min (Hagerman), je kg Körpergewicht */
export function vo2FromRow2k(seconds: number, kg: number | null | undefined): number | null {
  if (!seconds || !kg || seconds < 300 || seconds > 900) return null;
  const watts = 2.8 / Math.pow(seconds / 2000, 3);
  return Math.round(((watts * 12.9 + 382) / kg) * 10) / 10;
}

/** Minuten je Messpunkt für die Dauer der Einheit (1.60.1): Versuche, Pausen, Aufbau. Pulstest am Grundlage-Tag sind
    die ersten zehn Minuten der Grundlage selbst, zählt dort also nicht extra. */
const MESS_MIN: Record<string, number> = { "t-broad": 3, "t-sprint30": 4, "t-row2k": 10, "t-hr10": 10, "t-burpees": 2, "t-sr-l": 3 };
export function messMinutes(m: Partial<Record<MessPos, MessDef>>, zone2 = false): number {
  return Object.values(m).reduce((t, d) => t + (d ? (zone2 && d.id === "t-hr10" ? 0 : MESS_MIN[d.id] ?? 3) : 0), 0);
}
