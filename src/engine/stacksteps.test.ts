import { describe, expect, it } from "vitest";
import { EQUIPMENT_PRESETS } from "../store";
import { exProfile, learnSteps, stepLoad, snapDown } from "./loads";
import { advance, EMPTY_STATE, suggest } from "./progression";
import type { Resolved } from "./resolve";
import type { SlotState } from "../types";

// 1.70: Stufen je Maschine gelernt, Ende des Stacks, danach Wiederholungen bis 20 und Tempo
const gym = { ...EQUIPMENT_PRESETS[0].make(), id: "gym", cableStep: 2.5 };
const r = { key: "s|Cable Pull-Through", slotId: "s", name: "Cable Pull-Through", kind: "strength", equip: "cable", loadable: true, sets: 3, reps: "10-12", prog: "double", missingEquipment: false } as unknown as Resolved;

describe("Gelernte Stufen an Kabel und Maschine (1.70)", () => {
  it("ungleiche Stufen: benutzte Gewichte sind die Stufen, dazwischen nichts erfunden", () => {
    const steps = learnSteps(undefined, "gym", "Cable Lat Pulldown", "cable", [33, 40, 50, 51.25]);
    const p = exProfile(gym, { name: "Cable Lat Pulldown", equip: "cable" }, steps);
    expect(stepLoad(p, "cable", 40, 1)).toBe(50);
    expect(stepLoad(p, "cable", 50, 1)).toBe(51.25);
    expect(snapDown(p, "cable", 45)).toBe(40);
    // über dem Höchsten in der Schrittweite des Orts
    expect(stepLoad(p, "cable", 51.25, 1)).toBe(53.75);
  });
  it("andere Übungen und Orte bleiben beim Raster des Orts", () => {
    const steps = learnSteps(undefined, "gym", "Cable Lat Pulldown", "cable", [33]);
    expect(exProfile(gym, { name: "Cable Row (Seated)", equip: "cable" }, steps)).toBe(gym);
    expect(exProfile({ ...gym, id: "home" }, { name: "Cable Lat Pulldown", equip: "cable" }, steps).stackOf).toBeUndefined();
  });
  it("Ende des Stacks: kein schwereres Gewicht, Wiederholungen bis 20, dann zählt Tempo", () => {
    const steps = { "gym|Cable Pull-Through": { used: [40, 45.5], max: 48 } };
    const p = exProfile(gym, r, steps);
    expect(stepLoad(p, "cable", 45.5, 1)).toBe(48);
    expect(stepLoad(p, "cable", 48, 1)).toBe(48);
    let st: SlotState = { ...EMPTY_STATE, weight: 48, target: 19, fb: ["ok"] };
    const e = (reps: number) => ({ feedback: "ok", sets: [1, 2, 3].map(() => ({ done: true, reps, weight: 48 })) }) as never;
    st = advance(r, st, e(19), p, "2026-12-11");
    expect(st.weight).toBe(48);
    expect(st.target).toBe(20);
    st = advance(r, st, e(20), p, "2026-12-18");
    expect(st.target).toBe(20);
    expect(st.tempo).toBe(1);
    expect(suggest(r, st, 1, p).targetReps).toBe(20);
  });
  it("übernommene, gerundete Werte gelten nur bis zur ersten echten Eingabe (1.70.1)", () => {
    const steps = { "gym|Cable Row (Seated)": { used: [45, 47.5, 50], legacy: true, max: 60 } };
    const next = learnSteps(steps, "gym", "Cable Row (Seated)", "cable", [45.5, 45.5])!;
    expect(next["gym|Cable Row (Seated)"]).toEqual({ used: [45.5], max: 60 });
    const after = learnSteps(next, "gym", "Cable Row (Seated)", "cable", [52.5])!;
    expect(after["gym|Cable Row (Seated)"].used).toEqual([45.5, 52.5]);
  });
});
