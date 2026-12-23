/* 2.6 (Friedrich 23.12.2026): Wochensätze nach Rang des Ziels, Einstieg aus dem Log, zwei Sätze für den Anfang, Freelancer ohne langen Lauf */
import { describe, expect, it } from "vitest";
import { FOCI, FOCUS_BY_ID } from "../data";
import { emptyState, EQUIPMENT_PRESETS } from "../store";
import type { AppState, AxisId, PlanBlock, Session } from "../types";
import { doseMode } from "./dose";
import { estimateRole } from "./duration";
import { freelanceFocus, FREELANCER } from "./freelance";
import { ladder, muscleRank, newToVolume, startSets, tiredMuscles } from "./ladder";
import { addDays, dayRoleMap, doseAt } from "./plan";
import { focusFor } from "./weekplan";

const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
const block = (focusId: string, x: Partial<PlanBlock> = {}): PlanBlock => ({ id: "b", focusId, label: "", start: "2027-01-04", end: "2027-03-14", load: "medium", travel: false, ...x } as PlanBlock);
const make = (b: PlanBlock, sessions: Session[] = [], user = {}): AppState => {
  const e = emptyState();
  return { ...e, equipment: [g], schedule: { Mo: "g", Di: "g", Do: "g", Fr: "g" }, plan: [b], sessions, user: { ...e.user, level: "erfahren", ...user } } as AppState;
};
/** Eine Einheit; je Übung Sätze, Wiederholungen und Gewicht */
const ses = (date: string, xs: [string, number, number?, number?][]): Session => ({ id: `s${date}${xs[0][0]}`, date, blockId: "alt", week: 1, role: "r", done: true, beasts: [], entries: Object.fromEntries(xs.map(([name, n, reps = 8, weight = 50], i) =>
  [`k${i}`, { key: `k${i}`, slotId: `k${i}`, name, prog: "double", sets: Array.from({ length: n }, () => ({ done: true, reps, weight })) }])) } as unknown as Session);
const ago = (weeks: number, xs: [string, number][]) => ses(addDays("2027-01-04", -7 * weeks), xs);
const chest = (sets: number, from = 1, n = 4) => Array.from({ length: n }, (_, i) => ago(from + i, [["DB Bench Press", sets]]));

describe("Rang des Ziels", () => {
  it("Muskelaufbau als Ziel 1 oder 2 wächst, Kraft allein erhält", () => {
    const r = (id: string) => muscleRank(FOCUS_BY_ID[id]);
    for (const id of ["knight", "slayer", "barbarian", "mercenary", "outrider", "kensei"]) expect(r(id), id).toBe(1);
    for (const id of ["smith", "paladin", "alchemist", "king"]) expect(r(id), id).toBe(2);
    for (const id of ["acrobat", "conqueror", "dancer", "gladiator", "monk", "olympian", "scout", "troubadour", "pilgrim"]) expect(r(id), id).toBe(0);
    expect(doseMode(FOCUS_BY_ID.olympian).muscle).toBe("maintain");
  });
  it("Staffel, eigener Richtwert gilt für Ziel 1", () => {
    expect([ladder({}, 1, "Brust"), ladder({}, 1, "Bizeps"), ladder({}, 2, "Brust"), ladder({}, 2, "Trizeps")]).toEqual([[12, 16], [8, 10], [8, 10], [5, 6]]);
    expect(ladder({ volumeRange: [15, 21] }, 1, "Brust")).toEqual([15, 21]);
    expect(ladder({ volumeRange: [15, 21] }, 2, "Brust")).toEqual([10, 14]);
  });
});

describe("Einstieg nach dem Log", () => {
  const at = (sets: number, rank: 1 | 2, x: Session[] = []) => startSets(make(block("smith"), [...chest(sets), ...x]), "2027-01-04", rank, "Brust");
  it("höchstens 20 % über dem Schnitt, nie über dem Startwert", () => {
    expect(at(5, 1)).toBeCloseTo(6); expect(at(8, 1)).toBeCloseTo(9.6); expect(at(12, 1)).toBe(12); expect(at(16, 1)).toBe(12);
    expect(at(5, 2)).toBeCloseTo(6); expect(at(8, 2)).toBe(8); expect(at(14, 2)).toBe(8);
  });
  it("nach dem Erhalten bei 8, wenn früher schon 12 liefen", () => expect(at(5, 1, chest(12, 6))).toBe(8));
  it("Entlastungswochen zählen nicht, nach langer Pause beginnt man unten", () => {
    const old = block("knight", { id: "alt", start: "2026-12-28", end: "2027-01-03" }), s = make(block("smith"), [ses("2026-12-28", [["DB Bench Press", 2]]), ...chest(12, 2)]);
    expect(startSets({ ...s, plan: [old, ...s.plan], deload: { "alt:1": "ja" } }, "2027-01-04", 1, "Brust")).toBe(12);
    expect(startSets(make(block("smith"), chest(9, 14)), "2027-01-04", 1, "Brust")).toBeCloseTo(6);
  });
  it("ohne Verlauf zählt die Trainingserfahrung", () => {
    const f = (level: string) => startSets(make(block("knight"), [], { level }), "2027-01-04", 1, "Brust");
    expect([f("einsteiger"), f("fortgeschritten"), f("erfahren")]).toEqual([6, 10, 12]);
  });
});

describe("Anstieg über den Orden", () => {
  it("steigt höchstens um einen Satz pro Woche und bleibt im Rahmen des Ziels", () => {
    for (const f of FOCI.filter((x) => x.id !== "kensei")) for (const level of ["einsteiger", "erfahren"]) {
      const b = block(f.id), s = make(b, [], { level }), rank = muscleRank(f);
      let last: number | null = null;
      for (let w = 1; w <= 10; w++) {
        const d = doseAt(s, b, w);
        if (!d) continue;
        const v = d.muscle.Brust, top = ladder({}, f.focus_muscles && !f.focus_muscles.includes("Brust") ? 0 : rank, "Brust")[1];
        expect(v, `${f.id} W${w}`).toBeLessThanOrEqual(Math.max(top, d.fixed.Brust ?? 0) + 0.5);
        if (!d.deload && last != null && v > (d.fixed.Brust ?? 0) + 0.5) expect(v - last, `${f.id} W${w}`).toBeLessThanOrEqual(1.5);
        if (!d.deload) last = v;
      }
    }
  });
  it("Kensei rechnet bis zum Rückblick wie bisher", () => {
    const b = block("kensei"), s = make(b), w = (n: number) => doseAt(s, b, n)!;
    expect(w(1).muscle.Beinbeuger).toBeGreaterThanOrEqual(7);
    expect(focusFor(make(b, [], { level: "einsteiger" }), b, 1)!.roles).toEqual(focusFor(make(b, [], { level: "fortgeschritten" }), b, 1)!.roles);
  });
  it("Bremse: zwei Übungen eines Muskels geben beim selben Gewicht nach", () => {
    const run = (d: string, a: number, c: number, kg = 50) => ses(d, [["DB Bench Press", 3, a, 50], ["Chest Press Machine", 3, c, kg]]);
    expect(tiredMuscles([run("2027-01-05", 10, 12), run("2027-01-19", 8, 9)], "2027-01-25").has("Brust")).toBe(true);
    expect(tiredMuscles([run("2027-01-05", 10, 12), run("2027-01-19", 8, 12)], "2027-01-25").has("Brust")).toBe(false);
    expect(tiredMuscles([run("2027-01-05", 10, 12), run("2027-01-19", 8, 9, 60)], "2027-01-25").has("Brust")).toBe(false);
  });
});

describe("Zwei Sätze für den Anfang", () => {
  const b = block("knight"), sets = (s: AppState, w: number) => Object.values(focusFor(s, b, w)!.roles).flatMap((r) => r.blocks).filter((x) => !("keep" in x && x.keep)).flatMap((x) => (x.type === "single" ? [x.slot] : x.type === "superset" ? x.slots : [])).filter((x) => !x.id.startsWith("pk-") && (x.kind ?? "strength") === "strength" && x.amrapSeconds == null).map((x) => x.sets ?? 3);
  it("nur bei wenig bisherigem Volumen, nur drei Wochen", () => {
    const few = make(b, chest(4)), much = make(b, Array.from({ length: 4 }, (_, i) => ago(i + 1, [["DB Bench Press", 12], ["BB Back Squat", 12], ["BB Row", 12], ["BB Romanian Deadlift", 12]] as [string, number][])));
    expect([newToVolume(few, b.start), newToVolume(much, b.start), newToVolume(make(b), b.start), newToVolume(make(b, [], { level: "einsteiger" }), b.start)]).toEqual([true, false, false, true]);
    expect(Math.max(...sets(few, 1))).toBe(2); expect(Math.max(...sets(few, 3))).toBe(2);
    expect(Math.max(...sets(few, 4))).toBeGreaterThan(2); expect(Math.max(...sets(much, 1))).toBeGreaterThan(2);
  });
});

describe("Freelancer", () => {
  it("Ausdauer mit Muskelaufbau: kein Tag über 75 Minuten, auch nicht in Woche 4 und 8", () => {
    for (const goals of [["ausdauer", "muskel"], ["muskel", "ausdauer"], ["ausdauer"]] as AxisId[][]) {
      const b = block(FREELANCER, { own: { units: [], goals, days: ["Mo", "Di", "Do", "Fr"] } }), s = make(b);
      for (let w = 1; w <= 10; w++) { const f = focusFor(s, b, w)!; for (const d of dayRoleMap(s, b, f, w)) expect(estimateRole(f.roles[d.role], g, s.user, w).total, `${goals} W${w} ${d.day}`).toBeLessThanOrEqual(75); }
    }
  });
  it("Muskelaufbau als Ziel 2 steigt über die Phase auf 10 Sätze", () => {
    const b = block(FREELANCER, { own: { units: [], goals: ["ausdauer", "muskel"], days: ["Mo", "Di", "Do", "Fr"] } }), s = make(b);
    expect(doseAt(s, b, 10)!.muscle.Brust).toBeGreaterThan(doseAt(s, b, 1)!.muscle.Brust);
    expect(doseAt(s, b, 10)!.muscle.Brust).toBe(10);
  });
  it("Rang des Muskelaufbaus folgt der Reihenfolge der Ziele", () => {
    const r = (goals: AxisId[]) => muscleRank(freelanceFocus({ units: [], goals, days: ["Mo", "Do"] }));
    expect([r(["muskel", "kraft"]), r(["ausdauer", "muskel"]), r(["ausdauer", "kraft"]), r(["kraft"])]).toEqual([1, 2, 0, 0]);
  });
});
