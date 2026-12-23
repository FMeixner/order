/* Schätzt die Dauer einer Einheit aus ihren Bausteinen. Grob, aber ehrlich:
   Arbeitszeit je Wiederholung, Pausen aus der Orden-Datei, Aufwärmsätze vor schweren Grundübungen,
   Umbau zwischen den Übungen, Warm-up und Cool-down aus den Listen. */
import { callSeconds } from "./call";
import { speedModeFor, speedSeconds } from "./speedProtocol";
import { BEAST_BY_ID, EXERCISES } from "../data";
import type { BeastClass, Block, Drill, EquipmentProfile, Role, Slot, UserProfile, WeaponModule } from "../types";
import type { Mobility } from "./mobility";
import { CLASS_ORDER, isWeaponModule, moduleDrills, pathList, roleDrills, shortDrills, shortSwordDrills } from "./plan";
import { easyMinutes } from "./easypace";

/** Dauer eines Waffen-Blocks (Messer, Langschwert, Stab). Mit Skills (auch null): echte Dauer deiner Stufe, Wiederholungen je etwa 3 s. Ohne (undefined): Richtwert des Ordens wie bisher.
    Kurztag (`short`): Kurzfassung — jede Übung bleibt, ein Satz weniger (mindestens einer je Übung). */
export function weaponSeconds(m: WeaponModule, variant: string, skills: string[] | null | undefined, boost = false, short = false): number {
  const list = short ? shortSwordDrills(pathList(m, variant, skills)) : pathList(m, variant, skills);
  if (skills === undefined) return list.reduce((sum, d) => sum + d.value * ((d.sets ?? 1) + (boost ? 1 : 0)) * (d.sides ? 2 : 1), 0);
  return list.reduce((sum, d) => sum + drillSeconds(d, Array.from({ length: Array.isArray(d.sides) ? d.sides.length : d.sides ? 2 : 1 }, () => ({ value: d.value, sets: (d.sets ?? 1) + (boost ? 1 : 0) }))), 0);
}
/** Schwert-Kern: wie weaponSeconds, Messer-Modul */
export const swordSeconds = (variant: string, skills: string[] | null | undefined, boost = false, short = false): number => weaponSeconds("sword", variant, skills, boost, short);
import { parseReps, resolveSlot, type Resolved } from "./resolve";
import { WARM_SEC, warmupKeys } from "./warmup";
import { NEUTRAL_PACE, type Pace, paceCat } from "./pace";

const SEC_PER_REP = 3.5;
const SETUP = 45; // Umbau, Gewicht holen, einstellen
const CLASS_MIN: Record<BeastClass, number> = { plage: 8, bestie: 14, ungeheuer: 21, uralte: 32, verfluchte: 45 };
const NEUTRAL_USER: UserProfile = { name: "" };

function repsOf(reps: string | undefined): number {
  const rp = parseReps(reps ?? "");
  const perSide = /\/Seite/.test(reps ?? "") ? 2 : 1;
  if (rp.amrap) return 12;
  if (rp.lo != null) return ((rp.lo + (rp.hi ?? rp.lo)) / 2) * perSide;
  const m = (reps ?? "").match(/(\d+)\s*m\b/); // "30 m", "6×20 m"
  if (m) return 8;
  return 8;
}

/** Sekunden Arbeit in einem Satz */
export function workOf(s: Slot, p: EquipmentProfile, red = false): number {
  const r = resolveSlot(s, p, red);
  if (!r) return 0;
  if (r.kind === "timer") return (r.minutes ?? 10) * 60;
  if (r.kind === "interval" && r.interval) return r.interval.rounds * (r.interval.work + r.interval.rest);
  if (r.kind === "hold") return (r.hold ?? 20) * (/\/Seite/.test(r.reps) ? 2 : 1);
  if (r.amrapSeconds) return r.amrapSeconds;
  return repsOf(r.reps) * SEC_PER_REP;
}
function setsOf(s: Slot, p: EquipmentProfile, red = false): number {
  const r = resolveSlot(s, p, red && (s.kind ?? "strength") !== "timer");
  if (!r) return 0;
  return r.kind === "timer" || r.kind === "interval" ? 1 : r.sets;
}
/** Kraft-Slots eines Blocks in der Reihenfolge der Einheit */
function blockSlots(b: Block): Slot[] {
  switch (b.type) {
    case "single": return [b.slot];
    case "superset": return b.slots;
    case "contrast": return [b.heavy, b.explosive];
    case "module": return b.fallback ? [b.fallback] : [];
    default: return [];
  }
}
/** Übungen einer Einheit in Reihenfolge (aufgelöst für dieses Profil) */
export function roleSlots(blocks: Block[], p: EquipmentProfile): Resolved[] {
  return blocks.flatMap((b) => (b.type === "module" && p.has.sword && isWeaponModule(b.module) ? [] : blockSlots(b))).map((s) => resolveSlot(s, p)).filter((r): r is Resolved => !!r);
}

export function drillSeconds(d: Drill, groups: { value: number; sets: number }[]): number {
  // Strecke (1.64): Laufen etwa 6 min/km, kurze Einschübe (Kriechen, Tiergang) etwa 1 s je Meter
  const act = (m: number) => (m >= 200 ? m * 0.36 : m);
  return groups.reduce((sum, g) => sum + g.sets * (d.mode === "reps" ? g.value * (d.rep_s ?? 3) : d.mode === "activity" ? act(g.value) : g.value), 0) + 10;
}

/** Viel Energie: Bestie eine Klasse länger (nicht bei −1 Satz und nicht bei festen Pools) */
export const boostClass = (c: BeastClass): BeastClass => CLASS_ORDER[Math.min(CLASS_ORDER.length - 1, CLASS_ORDER.indexOf(c) + 1)];

/** Satzende am letzten Satz: Myo-Reps (Mini-Sätze mit 15 s), Drop-Set (zwei Abstufungen), mechanischer Drop (Kette) */
export const FINISH_SEC = { myo: 45, drop: 35, mech: 45 } as const;

const finishSec = (s: Slot, p: EquipmentProfile) => { const f = s.finish && resolveSlot(s, p)?.finish; return f ? FINISH_SEC[f.kind] : 0; };
/** Tage mit klassischer Bestie bekommen kein Reps for Time, auch kein festes */
export const timedBeast = (r: { blocks: Block[] }) => r.blocks.some((x) => x.type === "beast" && !x.cardioKeep && x.pace !== "easy");
/** Festes Reps for Time (2.1): etwa 2 s je Wiederholung, dazu kurzes Absetzen etwa alle 15 */
export const rftSeconds = (r: { reps: number }) => SETUP + r.reps * 2 + Math.floor((r.reps - 1) / 15) * 15;

/** Pause zwischen zwei Kontrastpaaren (2.2, Friedrich): Läuft statt der Langhantel eine Übung mit Kurzhantel, Kettlebell oder
    Körpergewicht, reichen 90 s; sie belastet deutlich weniger. */
export const LIGHT_CONTRAST_REST = 90;
export function contrastRest(rest: number | undefined, planned: string, shown: string | undefined): number {
  const full = rest ?? 180, bar = (n?: string) => EXERCISES[n ?? ""]?.equip === "barbell";
  return shown && bar(planned) && !bar(shown) && ["dumbbell", "kettlebell", "bodyweight"].includes(EXERCISES[shown]?.equip) ? Math.min(full, LIGHT_CONTRAST_REST) : full;
}

export function blockSeconds(b: Block, p: EquipmentProfile, red = false, boost = false, skills?: string[] | null, pace: Pace = NEUTRAL_PACE, week = 1): number {
  switch (b.type) {
    case "single": {
      const s = b.slot;
      const n = setsOf(s, p, red);
      if (!n) return 0;
      const r = resolveSlot(s, p)!;
      const timed = r.kind === "timer" || r.kind === "interval";
      const rest = timed ? 0 : (n - 1) * r.rest;
      // Cluster: je Satz (Portionen − 1) kurze Pausen
      const clusterSec = r.cluster ? n * Math.max(0, Math.ceil((parseInt(r.reps) || r.cluster.size) / r.cluster.size) - 1) * r.cluster.rest : 0;
      const work = workOf(s, p, red);
      // Dein Tempo (1.51.7): Umbau + erster Satz und jeder weitere Zyklus (Pause + Satz) mit deinem Faktor
      const k = timed || r.kind === "hold" ? 1 : pace.cycle(paceCat(r.name));
      return (SETUP + work) * pace.setup + ((n - 1) * work + rest) * k + (r.finish ? FINISH_SEC[r.finish.kind] : 0) + clusterSec;
    }
    case "superset": {
      // Jede Übung mit ihren eigenen Sätzen (2.0); die Pause startet nach jedem Satz der letzten Übung außer dem letzten
      const sets = b.slots.map((s) => setsOf(s, p, red));
      return SETUP * b.slots.length * pace.setup + b.slots.reduce((sum, s, i) => sum + sets[i] * (workOf(s, p) + (i < b.slots.length - 1 ? Math.max(15, b.between ?? 0) : 15)) + (sets[i] ? finishSec(s, p) : 0), 0) + Math.max(0, sets[sets.length - 1] - 1) * (b.rest ?? 60);
    }
    case "contrast": {
      const rounds = setsOf(b.heavy, p, red), pause = contrastRest(b.rest, b.heavy.name, resolveSlot(b.heavy, p)?.name);
      return SETUP * 2 + rounds * (workOf(b.heavy, p) + (b.transfer ?? 30) + workOf(b.explosive, p)) + (rounds - 1) * pause;
    }
    case "beast": {
      if (red && !b.cardioKeep) return CLASS_MIN.plage * 60 + SETUP; // −1 Satz: Bestie der Klasse Plage (nicht der Cardio-Erhalt)
      if (b.pool?.length) {
        const ms = b.pool.map((id) => { const x = BEAST_BY_ID[id]; return !x ? 15 : b.cardioKeep ? easyMinutes(x) : x.minutes; });
        return (ms.reduce((a, c) => a + c, 0) / ms.length) * 60 + SETUP;
      }
      let cls = b.classes?.length ? b.classes : (["bestie"] as BeastClass[]);
      if (boost) cls = cls.map(boostClass);
      return (cls.reduce((a, c) => a + CLASS_MIN[c], 0) / cls.length) * 60 + SETUP;
    }
    case "module": {
      if (b.module === "sharpen" && b.variant === "speed" && b.speedDomain) return speedSeconds(b.speedDomain, speedModeFor(b.speedDomain, p), red || !!b.short);
      if (b.module === "call") return callSeconds(b, p);
      // Lauf (1.64): das Format dieser Woche, Kurztag halbiert
      if (b.module === "run") { const ds = moduleDrills(b.variant, NEUTRAL_USER, week, "run"); return (b.short ? shortDrills(ds) : ds).reduce((sum, d) => sum + drillSeconds(d, d.groups), 0) + SETUP; }
      // Skill-Karte (1.69): ein bis zwei Übungen mit je zwei Sätzen und langer Pause, etwa 10 Minuten.
      // Manuell vertieft (1.82): drei Sätze, etwa 15 Minuten; Kurztag behält seinen Vorrang.
      if (b.module === "sharpen" && b.variant === "skill") return (b.short ? 5 : b.deep ? 15 : 10) * 60;
      if (b.module === "flow" || b.module === "sharpen") return moduleDrills(b.variant, NEUTRAL_USER, 1, b.module).reduce((sum, d) => sum + drillSeconds(d, d.groups), 0) + SETUP;
      if (p.has.sword) return weaponSeconds(b.module, b.variant, skills, boost, b.short) + SETUP;
      if (b.fallbackFlow) { const ds = b.short ? shortDrills(moduleDrills(b.fallbackFlow, NEUTRAL_USER, 1, "flow")) : moduleDrills(b.fallbackFlow, NEUTRAL_USER, 1, "flow"); return ds.reduce((sum, d) => sum + drillSeconds(d, d.groups), 0) + SETUP; }
      return b.fallback ? blockSeconds({ type: "single", slot: b.fallback }, p, red) : 0;
    }
  }
}

export interface DurationEstimate { warmup: number; main: number; cooldown: number; total: number }

/** Geschätzte Minuten einer Einheit (A-Woche, ohne −1 Satz). */
export function estimateRole(role: Role, p: EquipmentProfile, user: UserProfile = NEUTRAL_USER, week = 1, reduced = false, boost = false, pace: Pace = NEUTRAL_PACE, mob?: Mobility): DurationEstimate {
  const ab = week % 2 === 1 ? "A" : "B";
  const blocks = role.blocks.filter((b) => !b.rotation || b.rotation === ab);
  // Warm-up und Cool-down wie in der Einheit: eigene Änderungen (role.drillEdit) und engere Seite (mob) eingerechnet
  const drills = (kind: "wu" | "cd") => roleDrills(role, kind, p, user, week, mob).reduce((s, d) => s + drillSeconds(d, d.groups), 0);
  const warmup = drills("wu") / 60;
  const cooldown = drills("cd") / 60;
  // Aufwärmsätze vor der ersten schweren Mehrgelenksübung je Körperhälfte
  const warmSets = [...warmupKeys(roleSlots(blocks, p)).values()].reduce((a, c) => a + c, 0);
  const skills = user === NEUTRAL_USER ? undefined : user.skills ?? null;
  const main = (blocks.reduce((s, b) => s + blockSeconds(b, p, reduced, boost && !reduced, skills, pace, week), 0) + warmSets * WARM_SEC + (role.rft && role.blocks.length && !timedBeast(role) ? rftSeconds(role.rft) : 0)) / 60;
  return { warmup, main, cooldown, total: warmup + main + cooldown };
}
