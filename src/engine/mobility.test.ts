import { describe, expect, it } from "vitest";
import { mobilityState, MOB_TESTS } from "./mobility";
import { messFor, MESSPUNKTE } from "./messpunkte";
import { EQUIPMENT_PRESETS } from "../store";
import { available } from "./resolve";
import { suggestShapes, yearNet } from "./yearnet";
import { fixture } from "../../e2e/fixture";
import type { AppState, TestResult } from "../types";

const r = (date: string, value: number, variant?: string): TestResult => ({ date, blockId: "b", value, raw: String(value), ...(variant ? { variant } : {}) });

describe("Beweglichkeit je Seite (1.60)", () => {
  it("Back-Scratch: Konstellation links oben schwächer, untere Hand begrenzt → rechte Schulter, unten", () => {
    const m = mobilityState({ checkpoints: { [MOB_TESTS.bsL]: [r("2026-12-01", -12, "unten")], [MOB_TESTS.bsR]: [r("2026-12-01", -3)] } });
    expect(m.shoulder).toMatchObject({ side: "rechts", where: "unten" });
  });
  it("Sit-and-Reach: engeres Bein; unter 5 cm nichts", () => {
    expect(mobilityState({ checkpoints: { [MOB_TESTS.srL]: [r("2026-12-01", 2)], [MOB_TESTS.srR]: [r("2026-12-01", 9)] } }).hip?.side).toBe("links");
    expect(mobilityState({ checkpoints: { [MOB_TESTS.srL]: [r("2026-12-01", 7)], [MOB_TESTS.srR]: [r("2026-12-01", 9)] } }).hip).toBeUndefined();
  });
  it("Ausstieg erst nach zwei Messungen unter der Schwelle", () => {
    const one = { [MOB_TESTS.srL]: [r("2026-11-01", 0), r("2026-12-01", 7)], [MOB_TESTS.srR]: [r("2026-11-01", 9), r("2026-12-01", 9)] };
    expect(mobilityState({ checkpoints: one }).hip).toBeDefined();
    const two = { [MOB_TESTS.srL]: [...one[MOB_TESTS.srL], r("2026-12-29", 8)], [MOB_TESTS.srR]: [...one[MOB_TESTS.srR], r("2026-12-29", 9)] };
    expect(mobilityState({ checkpoints: two }).hip).toBeUndefined();
  });
});

describe("Messpunkte und Tages-Chips (1.60)", () => {
  const gym = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
  it("Weitsprung nicht bei Leise oder Kein Platz", () => {
    const broad = MESSPUNKTE.find((d) => d.id === "t-broad")!;
    expect(broad.ok(gym)).toBe(true);
    expect(broad.ok({ ...gym, quiet: true })).toBe(false);
    expect(broad.ok({ ...gym, tight: true })).toBe(false);
  });
  it("am Tag nach der Messung nicht wieder fällig", () => {
    const st = { tests: {}, checkpoints: { "t-broad": [r("2026-12-07", 220)] } };
    expect(messFor(st, gym, "2026-12-07").start?.id).toBe("t-broad");
    expect(messFor(st, gym, "2026-12-08").start?.id).not.toBe("t-broad");
  });
  it("Beweglichkeit am Abschluss, aber nicht zusammen mit einem Test am Ende", () => {
    const m = messFor({ tests: {}, checkpoints: {} }, { ...gym, has: { ...gym.has, rower: false } }, "2026-12-08");
    expect(m.close?.id === "t-sr-l" || !!m.end).toBe(true);
    expect(m.close && m.end).toBeFalsy();
  });
});

describe("Geräte-Fähigkeiten (1.60)", () => {
  const gym = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
  it("Schlinge: TRX oder Ringe; Hängen: Stange oder Ringe", () => {
    expect(available("TRX Plank Jack", { ...gym, has: { ...gym.has, trx: true, rings: false } })).toBe(true);
    expect(available("TRX Plank Jack", { ...gym, has: { ...gym.has, trx: false, rings: true } })).toBe(true);
    expect(available("TRX Plank Jack", { ...gym, has: { ...gym.has, trx: false, rings: false } })).toBe(false);
    expect(available("German Hang", { ...gym, has: { ...gym.has, bar: true, rings: false } })).toBe(true);
    expect(available("German Hang", { ...gym, has: { ...gym.has, bar: false, rings: false } })).toBe(false);
  });
});

describe("Jahresnetz (1.60)", () => {
  it("wächst nur mit erledigten Einheiten, Jahresbild aus allen Phasen", () => {
    const s = fixture("slayer") as AppState;
    const today = s.plan[0].start;
    const n0 = yearNet(s, today);
    expect(n0.trainedWeeks).toBe(0);
    expect(n0.planWeeks).toBeGreaterThan(0);
    const sess = { id: "x", date: today, blockId: s.plan[0].id, focusId: s.plan[0].focusId, week: 1, role: "kraft_a", profileId: s.equipment[0].id, entries: {}, drills: {}, done: true };
    const n1 = yearNet({ ...s, sessions: [sess] }, today);
    expect(n1.trainedWeeks).toBeGreaterThan(0);
    expect(n1.trainedWeeks).toBeLessThanOrEqual(1);
    expect(n1.rings).toHaveLength(1);
  });
  it("Wunschform: Vorschläge besetzen nur offene Phasen", () => {
    const s = fixture("slayer") as AppState;
    const today = s.plan[0].start;
    const wish = { ...yearNet(s, today).plan, ausdauer: 40 };
    const sug = suggestShapes(s, today, wish);
    const open = new Set(s.plan.filter((b) => b.start > today).map((b) => b.id));
    for (const x of sug) for (const p of x.picks) expect(open.has(p.blockId)).toBe(true);
  });
});

describe("Dauer mit Messpunkten und engerer Seite (1.60.1)", () => {
  it("Messpunkte zählen mit, Pulstest am Grundlage-Tag nicht extra", async () => {
    const { messMinutes } = await import("./messpunkte");
    const def = (id: string) => MESSPUNKTE.find((d) => d.id === id)!;
    expect(messMinutes({ start: def("t-broad"), end: def("t-row2k") })).toBe(13);
    expect(messMinutes({ start: def("t-hr10") }, true)).toBe(0);
  });
  it("engere Seite verlängert das Cool-down in der Schätzung", async () => {
    const { estimateRole } = await import("./duration");
    const { FOCUS_BY_ID } = await import("../data");
    const p = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
    const r = FOCUS_BY_ID.slayer.roles.kraft_a;
    const plain = estimateRole(r, p).cooldown;
    const tight = estimateRole(r, p, undefined, 1, false, false, undefined, { shoulder: { side: "rechts", where: "unten", diff: 8 } }).cooldown;
    expect(tight).toBeGreaterThan(plain);
  });
});
