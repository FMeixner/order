import { describe, expect, it } from "vitest";
import { lastTech, rateTech, regressDrill } from "./technique";
import { emptyState } from "../store";

describe("Technikabfrage (1.61)", () => {
  it("wirkt erst ab der nächsten Einheit", () => {
    const s = rateTech(emptyState(), "drill:x", "unsauber", "2026-12-08");
    expect(lastTech(s, "drill:x", "2026-12-08")).toBeNull();
    expect(lastTech(s, "drill:x", "2026-12-15")).toBe("unsauber");
  });
  it("Regression: etwa ein Fünftel weniger, mindestens 1", () => {
    const d = regressDrill({ id: "x", name: "Zornhau", mode: "reps", value: 12, groups: [{ label: "rechts vor", value: 12, sets: 2 }, { label: "links vor", value: 1, sets: 1 }] });
    expect(d.groups.map((g) => g.value)).toEqual([10, 1]);
    expect(d.note).toMatch(/unsauber/);
  });
});
