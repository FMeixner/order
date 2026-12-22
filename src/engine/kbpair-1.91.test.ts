import { describe, expect, it } from "vitest";
import { EQUIPMENT_PRESETS } from "../store";
import { kbPairs, kbWeights, loadScale, parseWeightList } from "./loads";

describe("Kettlebell-Paare (1.91)", () => {
  it("ein Gewicht zweimal ist ein Paar, öfter zählt nicht", () => {
    expect(parseWeightList("8; 16; 16; 16; 24", true)).toEqual([8, 16, 16, 24]);
    expect(parseWeightList("8; 16; 16", false)).toEqual([8, 16]);
    expect(parseWeightList("12-20/4; 16", true)).toEqual([12, 16, 16, 20]);
  });

  it("Paare erkennen, Gewichtsstufen ohne Doppel", () => {
    const p = { ...EQUIPMENT_PRESETS[1].make(), dumbbells: [], kettlebells: [8, 16, 16, 24] };
    expect(kbPairs(p)).toEqual([16]);
    expect(kbWeights(p)).toEqual([8, 16, 24]);
    expect(loadScale(p, "kettlebell")).toEqual({ list: [8, 16, 24] });
    expect(kbPairs({ kettlebells: [8, 16, 24] })).toEqual([]);
  });
});
