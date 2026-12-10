import { describe, expect, it } from "vitest";
import { seasonOf } from "./season";

const blk = (start: string) => ({ id: start, focusId: "knight", label: "", start, end: start, load: "medium" as const, travel: false });
describe("Jahreszeit des Designs (1.69)", () => {
  it("Wechsel an der Ordensgrenze nahe Frühlings- und Herbstanfang", () => {
    const plan = [blk("2027-04-01"), blk("2027-09-27")];
    expect(seasonOf(plan, "2027-03-25")).toBe("winter");
    expect(seasonOf(plan, "2027-04-01")).toBe("sommer");
    expect(seasonOf(plan, "2027-09-26")).toBe("sommer");
    expect(seasonOf(plan, "2027-09-27")).toBe("winter");
    expect(seasonOf(plan, "2026-12-09")).toBe("winter");
  });
  it("ohne Grenze in der Nähe am Frühlings- bzw. Herbstanfang", () => {
    expect(seasonOf([blk("2027-06-01")], "2027-03-20")).toBe("sommer");
    expect(seasonOf([], "2027-03-19")).toBe("winter");
    expect(seasonOf([], "2027-09-22")).toBe("winter");
  });
});
