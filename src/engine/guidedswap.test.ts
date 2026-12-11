import { describe, expect, it } from "vitest";
import { EQUIPMENT_PRESETS } from "../store";
import { guidedKeys, resolveSlot, swapOptions, toGuided } from "./resolve";

describe("Geführte Variante: freies Original bleibt wählbar (1.50)", () => {
  const gym = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
  const slot = { id: "w-mo-2a", name: "Dip", sets: 3, reps: "8-10", prog: "double" } as never;
  it("statt Seated Dip Machine lässt sich Dip wählen", () => {
    const g = toGuided(resolveSlot(slot, gym)!, gym)!;
    expect(g.name).toBe("Dip Machine (Seated)");
    expect(swapOptions(g, gym).map((o) => o.name)).toContain("Dip");
  });
  it("die Wahl „Dip“ bleibt frei, auch an einem Tag mit geführten Varianten", () => {
    const r = resolveSlot(slot, gym, false, "Dip")!;
    expect(r.freeChosen).toBe(true);
    const first = resolveSlot({ id: "a", name: "BB Bench Press", sets: 3, reps: "8-10", prog: "double" } as never, gym)!;
    const keys = guidedKeys([{ r: first, contrast: false }, { r, contrast: false }], gym, 5);
    expect(keys.has(r.key)).toBe(false);
  });
});

describe("Kontrastpaar, schwerer Teil (1.70)", () => {
  const gym = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
  it("Deadlift wird zum Hip Thrust an der Multipresse, nicht zum Pull-Through am Kabel", () => {
    const r = resolveSlot({ id: "w-fr-3b", name: "BB Deadlift", sets: 3, reps: "4-5", prog: "double" } as never, gym)!;
    expect(toGuided(r, gym)!.name).toBe("Cable Pull-Through");
    const h = toGuided(r, gym, true)!;
    expect(h.name).toBe("Smith Machine Hip Thrust");
    expect(h.reps).toBe("4-5");
  });
  it("ohne schwere Variante bleibt der schwere Teil frei", () => {
    const r = resolveSlot({ id: "x", name: "BB Back Squat", sets: 3, reps: "5-6", prog: "double" } as never, gym)!;
    expect(toGuided(r, gym, true)).toBeNull();
  });
});
