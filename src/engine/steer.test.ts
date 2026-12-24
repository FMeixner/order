import "./fullCatalog.testutil";
import { describe, expect, it } from "vitest";
import { BEASTS, FOCUS_BY_ID } from "../data";
import type { PlanBlock } from "../types";
import { balanceOf, goalVector } from "./balance";
import { beastPowers, CLOCKS, type ClockId, type ResidualClock } from "./residual";
import { aimScore, fillMeso, rankFor, type DeficitWeights } from "./sequence";
import { CLOCK_AXES, hotClocks, opportunities, steerWeights } from "./steer";

/** Synthetische Uhr: Tage (null = noch nie) über Budget heißt rot */
const clk = (id: ClockId, days: number | null): ResidualClock => {
  const def = CLOCKS.find((c) => c.id === id)!;
  return { id, name: def.name, budget: def.budget, last: null, days, over: days === null || days > def.budget };
};

/** Zwei leere Mesozyklus-Teile, wie „+ Mesozyklus anhängen“ sie anlegt */
const mesoParts = (): PlanBlock[] => [
  { id: "m1", focusId: "", start: "2026-11-09", end: "2026-12-20", label: "", load: "medium", travel: false, meso: "M" },
  { id: "m2", focusId: "", start: "2026-12-21", end: "2027-01-31", label: "", load: "medium", travel: false, meso: "M" },
];

describe("Lenkung: rote Uhren als Gewichte", () => {
  it("gibt ohne rote Uhren keine Gewichte", () => {
    expect(steerWeights([clk("schnellkraft", 3), clk("kraft", 10)])).toEqual([]);
  });

  it("setzt eine rote Uhr auf ihre Achse; „noch nie“ zählt am dringendsten", () => {
    expect(steerWeights([clk("schnellkraft", 9)])).toEqual([{ axis: "schnellkraft", w: 1 }]);
    const w = steerWeights([clk("kraft", 31), clk("schnellkraft", null)]);
    expect(w.find((x) => x.axis === "schnellkraft")).toEqual({ axis: "schnellkraft", w: 1 });
    // Die Kraft-Uhr hält zwei Achsen, mit dem Gewicht der zweiten dringenden Uhr
    expect(w.find((x) => x.axis === "kraft")).toMatchObject({ w: 0.7 });
    expect(w.find((x) => x.axis === "muskel")).toMatchObject({ w: 0.7 });
  });

  it("fasst Kraftausdauer und Anaerob auf der Konditions-Achse mit dem höheren Gewicht zusammen", () => {
    expect(steerWeights([clk("ke", 20), clk("anaerob", 15)])).toEqual([{ axis: "kondition", w: 1 }]);
    // Dringendste zuerst: 20/14 Tage zählt mehr als 15/14
    expect(hotClocks([clk("ke", 20), clk("anaerob", 15)]).map((c) => c.id)).toEqual(["ke", "anaerob"]);
  });

  it("erhält die Uhr-zu-Achsen-Abbildung des Konzepts", () => {
    expect(CLOCK_AXES.kraft).toEqual(["kraft", "muskel"]);
    expect(CLOCK_AXES.sehnen).toEqual(["kraft"]);
    expect(CLOCK_AXES.ke).toEqual(["kondition"]);
  });
});

describe("Lenkung: Blockfolge", () => {
  it("zahlt den Anteil auf den Achsen roter Uhren exakt dazu", () => {
    const plan: PlanBlock[] = [{ id: "b1", focusId: "slayer", start: "2026-09-07", end: "2026-10-18", label: "", load: "medium", travel: false }];
    const from = "2026-09-07", to = "2026-10-18";
    const steer: DeficitWeights = [{ axis: "kraft", w: 0.5 }];
    const diff = aimScore(plan, from, to, "allround", [], steer) - aimScore(plan, from, to, "allround", [], []);
    const main = balanceOf(plan, from, to, true);
    expect(diff).toBeCloseTo(12 * 0.5 * main.share.kraft, 5);
  });

  it("Zeit-Orden zählen beim Jahresziel gedimpt: Smith vor Herald bei Ziel Kraft (Herald-Regel gilt auch fürs Ziel)", () => {
    const p: PlanBlock[] = [{ id: "w1", focusId: "", start: "2026-11-16", end: "2026-12-27", label: "", load: "medium", travel: false }];
    const r = rankFor(p, "w1", "kraft");
    const si = r.findIndex((x) => x.f.id === "smith");
    const hi = r.findIndex((x) => x.f.id === "herald");
    expect(si).toBeGreaterThanOrEqual(0);
    expect(hi).toBeGreaterThanOrEqual(0);
    expect(si).toBeLessThan(hi);
    expect(r[hi].reasons.some((x) => /gedimpt/.test(x))).toBe(true);
    // 1.56: Herald trainiert Muskel (75 %) — im Kraft-Ranking läuft er nur noch über das Sekundärziel Kraft mit
  });

  it("begründet Kandidaten, die rote Uhren halten, und hebt sie im Ranking", () => {
    const steer: DeficitWeights = [{ axis: "kondition", w: 1 }];
    const r0 = rankFor(mesoParts(), "m1", "allround");
    const r1 = rankFor(mesoParts(), "m1", "allround", [], steer);
    expect(r1.find((x) => x.f.id === "paladin")!.score).toBeGreaterThan(r0.find((x) => x.f.id === "paladin")!.score);
    expect(r1.find((x) => x.f.id === "paladin")!.reasons.some((x) => /rote Uhren: Kondition/.test(x))).toBe(true);
    // Der beste Kandidat bedient mit Lenkung die rote Achse
    expect(goalVector(r1[0].f).kondition).toBeGreaterThan(0);
  });

  it("füllt den Mesozyklus residual-geführt: Der erste Teil bedient die rote Achse", () => {
    const filled = fillMeso(mesoParts(), "allround", [], [{ axis: "kondition", w: 1 }]);
    const f1 = FOCUS_BY_ID[filled.find((b) => b.id === "m1")!.focusId];
    expect(goalVector(f1).kondition).toBeGreaterThan(0);
  });
});

describe("Lenkung: Gelegenheiten aus dem Bestand", () => {
  it("gibt ohne rote Uhren keine Gelegenheiten", () => {
    expect(opportunities([clk("schnellkraft", 2)])).toEqual([]);
  });

  it("empfiehlt bei roter Sprungkraft-Uhr eine Bestie mit Sprintanteil aus dem Bestand", () => {
    const o = opportunities([clk("schnellkraft", 10)]);
    expect(o).toHaveLength(1);
    const sprinter = BEASTS.find(beastPowers)!;
    expect(o[0].text).toContain(sprinter.name);
    expect(o[0].text).toMatch(/Sprint- oder Sprunganteil/);
  });

  it("empfiehlt für die Kraft-Uhr einen Orden statt eines Slots", () => {
    const o = opportunities([clk("kraft", 40)]);
    expect(o).toHaveLength(1);
    expect(o[0].text).toMatch(/Orden/);
  });
});
