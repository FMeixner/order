/* Messpunkte (1.53): Statt Testwochen stecken die Tests in normalen Einheiten. Was das Log schon misst (Kraft,
   Kraftausdauer, Bestienzeiten), wird nicht getestet. Fällig ist ein Messpunkt, wenn sein letzter Wert (Messpunkt,
   Checkpoint oder alte Testwoche) älter ist als sein Abstand. Je Einheit höchstens einer am Anfang (frisch nach dem
   Warm-up) und einer am Ende (vor dem Cool-down); in Entlastungswochen, Testwochen und an Kurztagen keiner am Ende. */
import { TESTWEEK } from "../data";
import type { AppState, EquipmentProfile, TestResult } from "../types";
import { addDays } from "./plan";

/** start/end/close: Karte am Anfang, am Ende, vor dem Cool-down. beast: direkt vor der Bestie des Tages (1.95).
    endurance: ersetzt eine Grundlageneinheit (Fahrtspiel-Bestie oder ruhiger Lauf) in der Messwoche (1.95). */
export type MessPos = "start" | "end" | "close" | "beast" | "endurance";
export interface MessDef { id: string; every: number; pos: MessPos; ok: (p: EquipmentProfile) => boolean; how: string }

/** Reihenfolge = Vorrang, wenn an einer Stelle zwei fällig sind */
export const MESSPUNKTE: MessDef[] = [
  // Sprung und Sprint (1.60): nicht bei „Leise“ oder „Kein Platz“
  { id: "t-sprint30", every: 28, pos: "start", ok: (p) => p.has.sprint && !p.quiet && !p.tight, how: "Frisch nach dem Warm-up, zwei Versuche, der bessere zählt." },
  { id: "t-broad", every: 28, pos: "start", ok: (p) => !p.quiet && !p.tight, how: "Frisch nach dem Warm-up, drei Versuche, der beste zählt." },
  // Leistungsnormen (1.95, Friedrich): jede Größe mit Norm hat einen Messpunkt, alle acht Wochen, nach Sprung und Sprint
  { id: "t-medball", every: 56, pos: "start", ok: (p) => p.has.medball && !p.tight, how: "Frisch nach dem Warm-up, ein, zwei lockere Würfe, dann ein gewerteter." },
  { id: "t-highjump", every: 56, pos: "start", ok: (p) => !!p.has.highjump && !p.quiet && !p.tight, how: "Frisch nach dem Warm-up, an der Hochsprunganlage." },

  // Pulstest (1.67): nur mit Brustgurt, nie von selbst — die Bestienkarte bietet an, die Bestie heute dafür zu tauschen
  { id: "t-hr10", every: 28, pos: "end", ok: (p) => p.has.rower && !!p.has.hrStrap, how: "10 Minuten Rudergerät bei fester Wattzahl, mittlerer Puls der letzten 5 Minuten." },
  { id: "t-burpees", every: 28, pos: "end", ok: (p) => !p.quiet && !p.tight, how: "Am Ende, vor dem Cool-down. Timer: 60 s." },
  { id: "t-crunches", every: 56, pos: "end", ok: () => true, how: "Am Ende, vor dem Cool-down. Metronom auf 40 BPM, so viele wie im Takt gehen." },
  // 500 m Rudern (1.95): direkt vor der Bestie des Tages, der Körper ist warm, die Bestie folgt danach wie geplant
  { id: "t-row500", every: 56, pos: "beast", ok: (p) => p.has.rower, how: "Vor der Bestie: 500 m all-out, danach 2–3 Minuten locker, dann die Bestie." },
  // VO₂max-Messpunkt (1.96): Cooper-Test, wo man laufen kann, sonst 2k Rudern. Er steht vor einer Grundlageneinheit, die dafür
  // kürzer wird — das Wochenvolumen bleibt. Beide schätzen die VO₂max; fällig ist er, wenn keiner der beiden in 8 Wochen lief.
  { id: "t-cooper", every: 56, pos: "endurance", ok: (p) => p.has.run, how: "Vor der Grundlage: 10 Minuten einlaufen, dann 12 Minuten so weit wie möglich. Die Grundlage danach ist heute kürzer." },
  { id: "t-row2k", every: 56, pos: "endurance", ok: (p) => p.has.rower, how: "Vor der Grundlage: 5 Minuten locker rudern, dann 2000 m all-out. Die Grundlage danach ist heute kürzer." },
  // Beweglichkeit je Seite (1.60): seit 1.70 vor dem Cool-down (warm, noch nicht gedehnt); überall machbar (Wand, Handtuch)
  { id: "t-sr-l", every: 28, pos: "close", ok: () => true, how: "Nach dem Cool-down, Gewebe ist warm. Beide Tests, je Seite." },
];

export const TEST_BY_ID = Object.fromEntries([...(TESTWEEK.retired ?? []), ...TESTWEEK.cups.flatMap((c) => c.tests), ...(TESTWEEK.messpunkte ?? [])].map((t) => [t.id, t]));

/** Körpergewicht: eigener Eintrag, sonst der letzte Testwert */
export const bodyweightNow = (state: Pick<AppState, "user" | "tests">): number | null => state.user.bodyweight || (state.tests["t-bodyweight"] ?? []).slice(-1)[0]?.value || null;

/** Alle Werte eines Tests: Messpunkte und Checkpoints (state.checkpoints) plus alte Testwochen, nach Datum */
export function valuesOf(state: Pick<AppState, "tests" | "checkpoints">, id: string): TestResult[] {
  return [...(state.checkpoints?.[id] ?? []), ...(state.tests[id] ?? [])].sort((a, b) => a.date.localeCompare(b.date));
}

/** Wem gehört ein Messwert von heute? `sid`: die Einheit, die fragt; `elsewhere`: Werte ohne Einheit (vor 1.75.1) gehören einer
    anderen Einheit von heute, die schon läuft oder erledigt ist */
export interface MessOwner { sid?: string; elsewhere?: boolean }
/** Fällig an diesem Tag? Ohne Wert sofort; sonst, wenn der letzte Wert `every` Tage zurückliegt. Heute schon gemessen zählt als fällig
    (Karte bleibt sichtbar) — aber nur in der Einheit, in der gemessen wurde (1.75.1); an den anderen Tagen der Woche verschwindet er. */
export function messDue(state: Pick<AppState, "tests" | "checkpoints">, d: MessDef, date: string, own: MessOwner = {}): boolean {
  const vs = valuesOf(state, d.id).filter((r) => r.date <= date);
  const last = vs[vs.length - 1];
  if (!last) return true;
  if (last.date === date) return (state.checkpoints?.[d.id] ?? []).some((r) => r.date === date && (r.session ? !own.sid || r.session === own.sid : !own.elsewhere));
  return addDays(last.date, d.every) <= date;
}

/** Messpunkte einer Einheit: höchstens einer am Anfang und einer am Ende */
export function messFor(state: Pick<AppState, "tests" | "checkpoints">, profile: EquipmentProfile, date: string, opts: { noEnd?: boolean; skip?: string[] } & MessOwner = {}): Partial<Record<MessPos, MessDef>> {
  const out: Partial<Record<MessPos, MessDef>> = {};
  for (const d of MESSPUNKTE) {
    if (d.id === PULSE || d.pos === "beast" || d.pos === "endurance" || out[d.pos] || !TEST_BY_ID[d.id] || opts.skip?.includes(d.id)) continue;
    if ((d.pos === "end" || d.pos === "close") && opts.noEnd) continue;
    if (d.ok(profile) && messDue(state, d, date, opts)) out[d.pos] = d;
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

export const PULSE = "t-hr10";
/** Pulstest fällig und möglich (Rudergerät und Brustgurt im Profil)? Dann darf die Bestie heute dafür weichen (1.67). */
export function pulseDue(state: Pick<AppState, "tests" | "checkpoints">, profile: EquipmentProfile, date: string): MessDef | null {
  const d = MESSPUNKTE.find((x) => x.id === PULSE)!;
  return d.ok(profile) && messDue(state, d, date) ? d : null;
}

/** Minuten je Messpunkt für die Dauer der Einheit (1.60.1): Versuche, Pausen, Aufbau. */
const MESS_MIN: Record<string, number> = { "t-broad": 3, "t-sprint30": 4, "t-row2k": 10, "t-hr10": 10, "t-burpees": 2, "t-sr-l": 3, "t-medball": 3, "t-highjump": 8, "t-crunches": 3, "t-row500": 5 };
export function messMinutes(m: Partial<Record<MessPos, MessDef>>): number {
  return Object.values(m).reduce((t, d) => t + (d ? MESS_MIN[d.id] ?? 3 : 0), 0);
}

/** Messpunkt an einer Sonderstelle (1.95): 500 m Rudern vor der Bestie, Cooper-Test statt Grundlage — fällig und am Ort möglich? */
export function specialMessDue(state: Pick<AppState, "tests" | "checkpoints">, profile: EquipmentProfile, date: string, pos: "beast" | "endurance", own: MessOwner = {}): MessDef | null {
  const defs = MESSPUNKTE.filter((x) => x.pos === pos && TEST_BY_ID[x.id]);
  // Heute schon gemessen (in dieser Einheit): genau dieser Test bleibt sichtbar
  const today = defs.find((d) => (state.checkpoints?.[d.id] ?? []).some((r) => r.date === date) && messDue(state, d, date, own));
  if (today) return today;
  // Gemeinsam fällig: der jüngste Wert irgendeines Tests dieser Stelle zählt (Cooper und 2k schätzen beide die VO₂max)
  const lastAll = defs.flatMap((d) => valuesOf(state, d.id)).filter((r) => r.date <= date).map((r) => r.date).sort().pop();
  if (lastAll && addDays(lastAll, Math.min(...defs.map((d) => d.every))) > date) return null;
  return defs.find((d) => d.ok(profile)) ?? null;
}
