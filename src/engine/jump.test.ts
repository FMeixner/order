import { describe, expect, it } from "vitest";
import { EQUIPMENT_PRESETS } from "../store";
import { resolveSlot } from "./resolve";
import { advance, capStage, sharedState, suggest } from "./progression";

// Doppelte Progression seit 1.50 (Friedrich): nach Epley hochzählen, bis der nächste Gewichtssprung am unteren Ende
// des Bereichs oder höchstens 2 darunter landet. Keine feste Obergrenze.
describe("Seitheben 12–15 mit Kurzhanteln in 1,5-kg-Stufen (1.50)", () => {
  const home = { ...EQUIPMENT_PRESETS[1].make(), id: "h", dumbbells: Array.from({ length: 27 }, (_, i) => 2.5 + i * 1.5) };
  const r = resolveSlot({ id: "w-do-5c", name: "DB Lateral Raise", sets: 3, reps: "12-15", prog: "double" } as never, home, false)!;
  const st = (target: number, fb = "ok") => ({ weight: 4, target, stage: 0, fb: [fb], topHits: 0, updated: "x" }) as never;
  const e = (reps: number, fb = "ok") => ({ key: r.key, slotId: "w-do-5c", name: r.name, prog: "double", feedback: fb, sets: [1, 2, 3].map(() => ({ done: true, reps, weight: 4 })) }) as never;
  it("mit 4 kg steigen die Wiederholungen bis 23 (Landung auf 8, kleiner Muskel, 1.52), die Karte nennt den Sprung", () => {
    const sg = suggest(r, st(20), 3, home);
    expect([sg.weight, sg.targetReps]).toEqual([4, 20]);
    expect(sg.gap).toBe("→ bis 3 × 23, dann 5,5 kg");
    expect(advance(r, st(20), e(20), home, "d")).toMatchObject({ weight: 4, target: 21 });
  });
  it("bei 25 Wdh: Sprung auf 5,5 kg, Ziel höchstens 2 unter dem Bereich", () => {
    const nx = advance(r, st(25), e(25), home, "d");
    expect(nx.weight).toBe(5.5);
    expect(nx.target).toBeGreaterThanOrEqual(8);
    expect(nx.target).toBeLessThanOrEqual(12);
  });
  it("schon über der Grenze gespeichert (4 kg × 28): gleich 5,5 kg", () => {
    const sg = suggest(r, st(28), 3, home);
    expect(sg.weight).toBe(5.5);
    expect(sg.targetReps).toBeGreaterThanOrEqual(10);
    expect(sg.gap).toMatch(/Großer Sprung/);
  });
  it("aus einem anderen Orden übernommen (4 kg × 28): ebenfalls 5,5 kg", () => {
    const sh = sharedState({ "ba-ob-0|DB Lateral Raise": { weight: 4, target: 28, stage: 0, fb: ["ok"], topHits: 0, updated: "2026-11-10" } } as never, r, {});
    expect(suggest(r, sh, 3, home).weight).toBe(5.5);
  });
});

describe("Keine schwerere Hantel am Ort: weiter mit Wiederholungen, ohne Obergrenze (1.50)", () => {
  const top4 = { ...EQUIPMENT_PRESETS[1].make(), id: "h4", dumbbells: [2, 4] };
  const r = resolveSlot({ id: "w-do-5c", name: "DB Lateral Raise", sets: 3, reps: "12-15", prog: "double" } as never, top4, false)!;
  const e = (reps: number) => ({ key: r.key, slotId: "w-do-5c", name: r.name, prog: "double", feedback: "ok", sets: [1, 2, 3].map(() => ({ done: true, reps, weight: 4 })) }) as never;
  it("28 Wdh mit der schwersten Hantel: nächstes Ziel 29, nicht 4 kg × 12", () => {
    const st = advance(r, { weight: 4, target: 28, stage: 0, fb: ["ok"], topHits: 0, updated: "x" } as never, e(28), top4, "d");
    expect(st).toMatchObject({ weight: 4, target: 29 });
    const sg = suggest(r, st, 3, top4);
    expect(sg.targetReps).toBe(29);
    expect(sg.repsLabel).toBe("12+");
    expect(sg.gap).toMatch(/Schwerer gibt es hier nicht/);
  });
  it("auch über 30 geht es weiter", () => {
    expect(advance(r, { weight: 4, target: 30, stage: 0, fb: ["ok"], topHits: 0, updated: "x" } as never, e(30), top4, "d")).toMatchObject({ weight: 4, target: 31 });
  });
});

describe("Archer Ring Row auf der höchsten Stufe (1.51.4)", () => {
  const gym = EQUIPMENT_PRESETS[0].make();
  const L = ["Ring Row", "Ring Row (Feet Elevated)", "Archer Ring Row"];
  const r = { ...resolveSlot({ id: "w-do-rr", name: "Ring Row", sets: 3, reps: "8-10", prog: "ladder", ladder: L } as never, gym, false)!, ladder: L, prog: "ladder" } as never;
  it("das Zug-Vermögen setzt das Ziel nicht mehr auf den Bereichsanfang zurück", () => {
    expect(capStage(r, { weight: null, target: 10, stage: 2, fb: [], topHits: 1, updated: "x" } as never, 3)).toBeNull();
  });
  it("3 × 14 auf der letzten Stufe: mit 10-kg-Weste weiter, sobald sie auf der Mindestzahl landet (1.52)", () => {
    const g10 = { ...gym, vest: [10] };
    const e = { key: "k", slotId: "w-do-rr", name: "Archer Ring Row", prog: "ladder", stage: 2, feedback: "ok", sets: [14, 14, 14].map((reps) => ({ done: true, reps })) } as never;
    const nx = advance(r, { weight: null, target: 10, stage: 2, fb: ["ok"], topHits: 0, updated: "x" } as never, e, g10, "d", 85);
    expect(nx).toMatchObject({ loaded: true, weight: 10, target: 9 });
    // ohne Körpergewicht: alte Regel (zweimal oben, dann Zusatzlast)
    expect(advance(r, { weight: null, target: 10, stage: 2, fb: ["ok"], topHits: 0, updated: "x" } as never, e, g10, "d").loaded).toBeFalsy();
  });
});

describe("Leichter nach Pause (1.51.13)", () => {
  it("A/B-Wechsel (14 Tage) ohne Abzug, ab 21 Tagen 5 %, ab 35 Tagen 10 %", async () => {
    const { pauseCut } = await import("./progression");
    expect([14, 20, 21, 28, 34, 35, 60].map(pauseCut)).toEqual([0, 0, 0.05, 0.05, 0.05, 0.1, 0.1]);
  });
});

describe("AMRAP zum Einmessen (1.52, Slayer)", () => {
  const gym = EQUIPMENT_PRESETS[0].make();
  const r = resolveSlot({ id: "w-do-2", name: "Push-Up (Deficit)", sets: 3, reps: "AMRAP", prog: "reps", calibrate: true } as never, gym, false)!;
  const e = (reps: number[], fb = "ok") => ({ key: r.key, slotId: "w-do-2", name: r.name, prog: "reps", feedback: fb, sets: reps.map((x) => ({ done: true, reps: x })) }) as never;
  it("erstes Mal AMRAP, dann feste Zahl aus dem schwächsten Satz, danach +1", () => {
    expect(suggest(r, undefined, 1, gym).repsLabel).toBe("AMRAP zum Einmessen");
    const one = advance(r, undefined, e([18, 15, 13]), gym, "d1");
    expect(one.target).toBe(13);
    expect(suggest(r, one, 2, gym)).toMatchObject({ targetReps: 13, repsLabel: "13" });
    expect(advance(r, one, e([13, 13, 13]), gym, "d2").target).toBe(14);
    expect(advance(r, one, e([13, 13, 12], "schwer"), gym, "d2").target).toBe(13);
  });
});
