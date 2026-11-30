import { describe, expect, it } from "vitest";
import { FOCUS_BY_ID } from "../../data";
import { EQUIPMENT_PRESETS, emptyState } from "../../store";
import { advance, vestLanding } from "../../engine/progression";
import { collectItems } from "./items";

// 1.52 (Friedrich): Deficit Push-Ups + Archer Ring Rows im Superset — die Weste kommt für beide, sobald beide mit
// ihr auf ihrer Mindestzahl landen; Gewicht der Weste aus der Ausrüstung.
describe("Gemeinsame Weste im Superset", () => {
  const gym = { ...EQUIPMENT_PRESETS[0].make(), id: "g", vest: [10], has: { ...EQUIPMENT_PRESETS[0].make().has, rings: true } };
  const b = { id: "b1", focusId: "slayer", label: "", start: "2026-11-09", end: "2027-01-24", load: "medium" as const, travel: false };
  const items = (slots: Record<string, unknown>, bw = 85) => {
    const st = { ...emptyState(), equipment: [gym], plan: [b], slots, user: { ...emptyState().user, bodyweight: bw } } as never;
    return collectItems({ state: st, block: b, focus: FOCUS_BY_ID.slayer, week: 3, roleKey: "home_hypertrophie", profile: gym, date: "2026-11-26", reduced: false } as never);
  };
  const sup = (its: ReturnType<typeof items>) => its.find((x) => x.resolved.some((r) => r.slotId === "w-do-2"))!;
  it("Landung mit 10 kg bei 85 kg: 15 Wdh → 10, 14 → 9", () => {
    expect(vestLanding(15, 85, 10)).toBe(10);
    expect(vestLanding(14, 85, 10)).toBe(9);
  });
  it("beide bereit: Weste für beide, Ziel aus der Landung", () => {
    const base = items({});
    const keys = sup(base).resolved.map((r) => r.key);
    const st = { [keys[0]]: { weight: null, target: 15, stage: 0, fb: ["ok"], topHits: 0, updated: "x" }, [keys[1]]: { weight: null, target: 14, stage: 2, fb: ["ok"], topHits: 0, updated: "x" } };
    const it = sup(items(st));
    expect(it.resolved.map((r) => [r.equip, r.vestShared?.kg, r.vestShared?.reps])).toEqual([["plate", 10, 10], ["plate", 10, 9]]);
    expect(it.resolved[1].name).toBe("Archer Ring Row");
    // Eingetragen mit Weste: ab dann läuft die Übung mit Zusatzlast
    const r = it.resolved[1];
    const nx = advance(r, st[keys[1]] as never, { key: r.key, slotId: r.slotId, name: r.name, prog: "double", feedback: "ok", sets: [9, 9, 9].map((reps) => ({ done: true, reps, weight: 10 })) } as never, gym, "d", 85);
    expect(nx.loaded).toBe(true);
  });
  it("einer noch nicht bereit (Ring Rows erst auf Stufe 2): keiner trägt Weste", () => {
    const keys = sup(items({})).resolved.map((r) => r.key);
    const st = { [keys[0]]: { weight: null, target: 15, stage: 0, fb: ["ok"], topHits: 0, updated: "x" }, [keys[1]]: { weight: null, target: 10, stage: 1, fb: ["ok"], topHits: 0, updated: "x" } };
    expect(sup(items(st)).resolved.every((r) => r.equip !== "plate")).toBe(true);
  });
});
