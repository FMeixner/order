import { describe, expect, it } from "vitest";
import { EXERCISES } from "../data";
import { emptyState, EQUIPMENT_PRESETS } from "../store";
import type { AppState, PlanBlock, Session } from "../types";
import { patternOf } from "./patterns";
import { dayRoleMap } from "./plan";
import { RFT_GROUPS, rftFor, rftLevel } from "./rft";
import { musclesOf } from "./volume";
import { focusFor } from "./weekplan";

const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
const b = (focusId: string, load = "medium"): PlanBlock => ({ id: "b", focusId, label: "", start: "2027-01-04", end: "2027-03-28", load, travel: false }) as PlanBlock;
const logs = (rows: Record<string, number>): Session[] => Object.entries(rows).map(([name, reps], i) => ({ id: `l${i}`, date: "2026-12-20", blockId: "alt", focusId: "monk", week: 1, role: "x", profileId: "g", drills: {}, done: true, entries: { x: { key: "x", slotId: "x", name, prog: "reps", sets: [{ done: true, reps }] } } }) as unknown as Session);
const done = (name: string, i: number): Session => ({ id: `r${i}`, date: `2026-12-${10 + i}`, blockId: "alt", focusId: "monk", week: 1, role: "x", profileId: "g", drills: {}, done: true, entries: {}, rft: { name, reps: 25, sets: 2, packet: 10, muscle: "x", seconds: 90, clean: true } }) as unknown as Session;
const ABLE = { "Push-Up": 30, "Archer Push-Up": 8, "Diamond Push-Up": 15, "Pull-Up": 12, "Chest-to-Bar Pull-Up": 6, "Pistol Squat": 6, "Pike Push-Up": 12, "Pike Push-Up (Feet Elevated)": 8, "Dip": 15, "Hanging Leg Raise": 12, "Slider Leg Curl": 10 };
/** Am letzten Tag einer Woche, in der sonst nichts trainiert wurde: Alles ist offen */
const pick = (focusId: string, sessions: Session[], load?: string, user = {}) => {
  const bl = b(focusId, load), st = { ...emptyState(), equipment: [g], schedule: { Mo: "g", Di: "g", Do: "g", Sa: "g" }, plan: [bl], sessions } as AppState;
  st.user = { ...st.user, ...user };
  const f = focusFor(st, bl, 1)!, ds = dayRoleMap(st, bl, f, 1);
  return rftFor(st, bl, 1, ds[ds.length - 1].role, g, "2027-01-09");
};
const levelOf = (name: string) => RFT_GROUPS.map((x) => x.levels.findIndex((l) => l.some((y) => y.name === name))).find((l) => l >= 0)!;

describe("Reps for Time mit Stufen (2.0)", () => {
  it("Stufe nach Ziel, hohe Alltagslast eine leichter", () => {
    expect([rftLevel("strength", false), rftLevel("hypertrophy", false), rftLevel("conditioning", false), rftLevel("strength", true), rftLevel("conditioning", true)]).toEqual([2, 1, 0, 1, 0]);
  });
  it("Kraft-Orden nehmen die schwerste Stufe, die sitzt, mit kleiner Menge; Kondition die leichte mit großer", () => {
    const hard = pick("smith", logs(ABLE))!, easy = pick("king", logs(ABLE))!;
    expect(levelOf(hard.name)).toBe(2);
    expect(hard.reps).toBeLessThanOrEqual(30);
    expect(levelOf(easy.name)).toBe(0);
    expect(easy.reps).toBeGreaterThanOrEqual(hard.reps);
  });
  it("was noch nicht sitzt, kommt nicht: ohne Log und Häkchen nur Übungen ohne Voraussetzung", () => {
    for (const id of ["smith", "knight", "king", "acrobat"]) {
      const x = pick(id, []);
      if (x) expect(RFT_GROUPS.flatMap((q) => q.levels.flat()).find((q) => q.name === x.name)!.min, `${id}: ${x.name}`).toBeUndefined();
    }
  });
  it("die letzten vier pausieren", () => {
    const seen: string[] = [];
    for (let i = 0; i < 5; i++) seen.push(pick("knight", [...logs(ABLE), ...seen.map((n, k) => done(n, k))])!.name);
    expect(new Set(seen).size).toBe(5);
  });
  it("keine Handstand Push-Ups; alles im Katalog", () => {
    const all = RFT_GROUPS.flatMap((q) => q.levels.flat().map((x) => x.name));
    expect(all.some((n) => /Handstand/.test(n))).toBe(false);
    for (const n of all) expect(EXERCISES[n], n).toBeTruthy();
  });
  it("zählt im Log wie die Übung selbst (Muskeln und Muster)", () => {
    expect(musclesOf("Diamond Push-Up (for Time)")).toEqual(musclesOf("Diamond Push-Up"));
    expect(patternOf("Pistol Squat (for Time)")).toBe("squat");
  });
});
