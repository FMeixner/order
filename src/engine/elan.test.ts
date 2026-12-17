import { describe, expect, it } from "vitest";
import { FOCUS_BY_ID } from "../data";
import { elanScore } from "./elan";

describe("Elan (1.77)", () => {
  it("Mischorden, Skill- und Hybridorden vorn, reine Muskelorden hinten", () => {
    const s = (id: string) => elanScore(FOCUS_BY_ID[id]);
    expect(s("harlequin")).toBe(1);
    for (const hi of ["acrobat", "pugilist", "king", "huntsman"]) for (const lo of ["knight", "barbarian", "smith", "herald"]) expect(s(hi), `${hi} > ${lo}`).toBeGreaterThan(s(lo));
  });
});
