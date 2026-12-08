import { describe, expect, it } from "vitest";
import { blockReady, dirtySkills, lastTech, levelUps, perfectRun, rateTech, regressDrill } from "./technique";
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
  it("Serie perfekt über Einheiten; Umbewerten am selben Tag zählt nicht doppelt (1.62)", () => {
    let s = rateTech(emptyState(), "drill:a", "perfekt", "2026-12-01");
    s = rateTech(s, "drill:a", "perfekt", "2026-12-01");
    expect(perfectRun(s, "drill:a")).toBe(1);
    s = rateTech(s, "drill:a", "perfekt", "2026-12-08");
    expect(perfectRun(s, "drill:a")).toBe(2);
    s = rateTech(s, "drill:a", "ordentlich", "2026-12-08");
    expect(perfectRun(s, "drill:a")).toBe(0);
    s = rateTech(s, "drill:a", "perfekt", "2026-12-08");
    expect(perfectRun(s, "drill:a")).toBe(2);
  });
  it("Auto-Progression: nächste Stufe erst, wenn alle Hiebe zweimal in Folge perfekt sind", () => {
    let s = emptyState();
    for (const d of ["2026-12-01", "2026-12-08"]) s = rateTech(rateTech(s, "drill:a", "perfekt", d), "drill:b", d === "2026-12-01" ? "ordentlich" : "perfekt", d);
    const blocks = [{ module: "longsword" as const, keys: ["drill:a", "drill:b"], next: "ls-2" }];
    expect(blockReady(s, ["drill:a"], "2026-12-08")).toBe(true);
    expect(levelUps(s, blocks, "2026-12-08")).toEqual([]);
    s = rateTech(rateTech(s, "drill:a", "perfekt", "2026-12-15"), "drill:b", "perfekt", "2026-12-15");
    expect(levelUps(s, blocks, "2026-12-15")).toEqual(["ls-2"]);
    expect(levelUps(s, blocks, "2026-12-22")).toEqual([]);
  });
  it("Skill: zuletzt unsauber gilt nicht als geschafft, erst ab der nächsten Einheit", () => {
    const s = rateTech(emptyState(), "slot:r-skill-pull|Archer Pull-Up", "unsauber", "2026-12-08");
    expect([...dirtySkills(s, "2026-12-08")]).toEqual([]);
    expect([...dirtySkills(s, "2026-12-15")]).toEqual(["Archer Pull-Up"]);
  });
});
