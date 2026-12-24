/* Lädt alle Inhalte aus /data. Eine neue Datei in data/orders/ ist nach dem nächsten Build automatisch ein neuer Orden. */
import type { Beast, CallVariant, Cup, Drill, Exercise, Focus, Goal, KlammerDef, KlammerId, Norm, TestDef } from "./types";
import { bindCatalog } from "./engine/own";
import exercisesJson from "../data/exercises.json";
import beastsJson from "../data/beasts.json";
import correctivesJson from "../data/modules/correctives.json";
import swordJson from "../data/modules/sword.json";
import longswordJson from "../data/modules/longsword.json";
import staffJson from "../data/modules/staff.json";
import testweekJson from "../data/modules/testweek.json";
import guidedJson from "../data/modules/guided.json";
import transferJson from "../data/modules/transfer.json";
import swapsJson from "../data/modules/swaps.json";
import normsJson from "../data/modules/norms.json";
import skillsJson from "../data/modules/skills.json";
import flowsJson from "../data/modules/flows.json";
import runsJson from "../data/modules/runs.json";
import callsJson from "../data/modules/calls.json";
import sharpenJson from "../data/modules/sharpen.json";
import bandsJson from "../data/modules/bands.json";
import klammernJson from "../data/modules/klammern.json";

const fociModules = import.meta.glob("../data/orders/*.json", { eager: true, import: "default" }) as Record<string, Focus>;

const ORDER = ["knight", "paladin", "smith", "olympian", "scout", "pilgrim", "troubadour", "outrider", "herald", "monk", "king", "alchemist", "acrobat", "dancer", "huntsman", "pugilist", "assassin", "slayer", "conqueror", "harlequin", "freelancer"];

/* Grundlage-Tag (1.54) entfällt seit 1.64: Jeder Orden hat seinen eigenen fünften Tag, der sein Ziel vertieft.
   Gelaufen wird in den Lauf-Orden (Outrider, Troubadour, Pilgrim) mit der Laufbibliothek (runs.json). */

/** Alle Orden, auch die auf Halde: für Verlauf und laufende Phasen (`FOCUS_BY_ID`) */
const ALL: Focus[] = Object.values(fociModules).sort((a, b) => {
  const ia = ORDER.indexOf(a.id), ib = ORDER.indexOf(b.id);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.name.localeCompare(b.name);
});
export const FOCUS_BY_ID: Record<string, Focus> = Object.fromEntries(ALL.map((f) => [f.id, f]));
/** Wählbare Orden. Auf Halde (`shelf`, 2.7): nicht wählbar, nicht vorgeschlagen, nicht in den Prüfungen über alle Orden */
export const FOCI: Focus[] = ALL.filter((f) => !f.shelf);
export const SHELF: Focus[] = ALL.filter((f) => f.shelf);
/** Wählbare Orden und der schon gesetzte, falls er auf Halde liegt */
export const fociWith = (id?: string): Focus[] => { const f = id ? FOCUS_BY_ID[id] : undefined; return f?.shelf ? [f, ...FOCI] : FOCI; };

export const EXERCISES = exercisesJson as Record<string, Exercise>;
bindCatalog(EXERCISES);
export const BEASTS = beastsJson as Beast[];
export const BEAST_BY_ID: Record<string, Beast> = Object.fromEntries(BEASTS.map((b) => [b.id, b]));
const CORRECTIVE_LISTS = (correctivesJson as unknown as { lists: Record<string, (Drill | string)[]> }).lists;
const CORRECTIVE_BY_ID = new Map<string, Drill>();
for (const list of Object.values(CORRECTIVE_LISTS)) for (const d of list) {
  if (typeof d !== "string" && !CORRECTIVE_BY_ID.has(d.id)) CORRECTIVE_BY_ID.set(d.id, d);
}
/** Correctives-Listen dürfen vorhandene Drills per Id referenzieren, statt Text und Dosis zu duplizieren. */
export const DRILL_LISTS: Record<string, Drill[]> = Object.fromEntries(Object.entries(CORRECTIVE_LISTS).map(([name, list]) => [
  name,
  list.map((d) => typeof d === "string" ? CORRECTIVE_BY_ID.get(d) : d).filter((d): d is Drill => !!d),
]));
export const DM_VARIANTS = (swordJson as unknown as { variants: Record<string, Drill[]> }).variants;
/** Schwert-Lernweg: Stufen (je mit dem Skill der Stufe davor und optionaler verdichteter Fassung „echo“ für spätere Stufen) und Varianten, die den Inhalt der Stufe zeigen */
export const SWORD = swordJson as unknown as { levels: { name: string; variant: string; skill?: string; echo?: Drill[] }[]; leveled: string[] };
/** Langschwert-Lernweg: derselbe Aufbau wie das Schwert-Modul, eigener Weg ab null (Liechtenauer-Kanon) */
export const LONGSWORD = longswordJson as unknown as { levels: { name: string; variant: string; skill?: string; echo?: Drill[] }[]; leveled: string[] };
export const LS_VARIANTS = (longswordJson as unknown as { variants: Record<string, Drill[]> }).variants;
/** Stab-Lernweg: derselbe Aufbau, atemgetaktet (Haltung & Atem → Hiebe in Zeitlupe → Zeptertanz) */
export const STAB = staffJson as unknown as { levels: { name: string; variant: string; skill?: string; echo?: Drill[] }[]; leveled: string[] };
export const SB_VARIANTS = (staffJson as unknown as { variants: Record<string, Drill[]> }).variants;
/** Freie Übung → geführte Variante (Maschine/Kabel) für Phasen mit hoher Last */
/** Umrechnung zwischen verwandten Übungen: Familie → Übung → Verhältnis zur Ankerübung */
export const TRANSFER = transferJson as unknown as {
  discount: number; families: Record<string, Record<string, number>>;
  bridges: { from: string; to: string; ratio: number }[]; bodyweight: Record<string, number>;
  discounts: { measured: number; family: number; bridge: number };
  /** Leitern (1.44): Anteil des Körpergewichts je Stufe */
  ladders?: Record<string, number>;
};
/** Geführte Varianten (modules/guided.json): Zielübung, optional mit eigenem Wiederholungsbereich (1.51.16) */
export const GUIDED: Record<string, { to: string; reps?: string }> = Object.fromEntries(
  Object.entries((guidedJson as unknown as { map: Record<string, string | { to: string; reps?: string }> }).map)
    .map(([k, v]) => [k, typeof v === "string" ? { to: v } : v]),
);
/** Kontrastpaar, schwerer Teil (1.70): geführt nur schwer beladbar */
export const GUIDED_HEAVY: Record<string, { to: string; reps?: string }> = Object.fromEntries(
  Object.entries((guidedJson as unknown as { heavy?: Record<string, string> }).heavy ?? {}).map(([k, v]) => [k, { to: v }]),
);
export const TESTWEEK = testweekJson as unknown as { cups: Cup[]; retired: TestDef[]; /** Nur als Messpunkt (1.53), in keiner Testwoche */ messpunkte: TestDef[]; who5: string[]; who5_intro: string; who5_scale: string[] };
/** Tauschgruppen: Übungen mit ähnlichem Bewegungsmuster */
export const SWAP_GROUPS = (swapsJson as unknown as { groups: Record<string, string[]> }).groups;
export const NORMS = (normsJson as unknown as { norms: Norm[] }).norms;
export const DOMAINS = (normsJson as unknown as { domains: { id: string; name: string; goal: Goal; tests: string[] }[] }).domains;
export interface SkillDef { id: string; group: string; name: string; test: string; start?: string[]; exercises: string[]; regress: Record<string, string[]>; beast: string; hex?: [string, string, number?][] }
export const SKILLS = skillsJson as unknown as { groups: { id: string; name: string }[]; skills: SkillDef[] };
/** Geführte Flows (Yoga, Qigong, Tai Chi, Animal Flow, Mobility) */
/** Bandstärken für Bestien-Übungen (relative Stufen) */
export const BANDS = bandsJson as unknown as { levels: string[] };
/** Gewichte für Bestien-Übungen ohne eigene Angabe */
/** Schwerpunkt-Slot: Erhaltungsdosis je Bereich */
export interface SharpenDef { name: string; place: "start" | "end"; days: "all" | 1 | 2; why: string; drills: Drill[] }
export const SHARPEN = (sharpenJson as unknown as { domains: Record<string, SharpenDef> }).domains;
/** Ansage-Drill: Varianten mit Stufen und Ansagen */
export const CALLS = (callsJson as unknown as { variants: Record<string, CallVariant> }).variants;
/** Laufbibliothek (1.64): Formate und Pools für Outrider, Troubadour und Pilgrim */
export interface RunFormat { name: string; kind: "ruhig" | "hart" | "kurz"; how: string; steps: Drill[] }
export const RUNS = runsJson as unknown as { pools: Record<string, string[]>; formats: Record<string, RunFormat> };
export const FLOWS = (flowsJson as unknown as { variants: Record<string, { name: string; drills: Drill[] }> }).variants;
/** Klammern: übergeordnete Ziel-Klammern über 8–16 Wochen */
export const KLAMMERN = (klammernJson as unknown as { klammern: KlammerDef[] }).klammern;
export const KLAMMER_BY_ID = Object.fromEntries(KLAMMERN.map((k) => [k.id, k])) as Record<KlammerId, KlammerDef>;
