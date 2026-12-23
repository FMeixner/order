import { describe, expect, it } from "vitest";
import { FOCUS_BY_ID } from "../data";
import { EQUIPMENT_PRESETS } from "../store";
import type { EquipmentProfile, Slot } from "../types";
import { exposure, fillFor, POOLS, rankPool, POOL_STYLES } from "./pools";
import { patternOf, plannedSets, secondOf } from "./patterns";
import { addDays, blockFocus, freezePlan, newerFocus, refreeze } from "./plan";
import { resolveSlot, swapOptions } from "./resolve";

const gym = EQUIPMENT_PRESETS[0].make(), home = EQUIPMENT_PRESETS[1].make(), road = EQUIPMENT_PRESETS[2].make();
/** Wochen mit einem erledigten Satz der Übung, `from` bis `to` Wochen vor dem Start */
const START = "2027-03-01";
const log = (rows: { name: string; from: number; to: number; reps?: number }[]) => ({
  sessions: rows.flatMap((r) => Array.from({ length: r.from - r.to + 1 }, (_, i) => ({ id: `${r.name}${i}`, date: addDays(START, -7 * (r.to + i) + 1), done: true, entries: { x: { key: "x", slotId: "x", name: r.name, prog: "double", sets: [{ done: true, reps: r.reps ?? 8 }] } } }))),
}) as never;
const slot = (x: Partial<Slot>): Slot => ({ id: "t", name: "DB Bench Press", pool: "press_flat", sets: 3, reps: "8-10", prog: "double", ...x });
const rank = (s: Slot, st: never, focus: string) => rankPool(s, { style: POOL_STYLES[focus], goal: FOCUS_BY_ID[focus].goals.primary, worn: exposure(st, START), wornCore: exposure(st, START, 26) });

describe("Rangliste und Abwechslung", () => {
  it("die Übung des Ordens führt den Pool an, der Rest folgt dem Grundrang", () => {
    const r = rankPool(slot({ name: "Ring Push-Up" }));
    expect(r[0]).toBe("Ring Push-Up");
    expect(r.indexOf("DB Bench Press")).toBeLessThan(r.indexOf("Chest Press Machine"));
  });
  it("Mercenary: vier Wochen DB Bench Press bleibt, nach zehn übernimmt eine andere, DB Bench Press bleibt unter den ersten drei", () => {
    expect(rank(slot({ core: true }), log([{ name: "DB Bench Press", from: 4, to: 1 }]), "mercenary")[0]).toBe("DB Bench Press");
    const r = rank(slot({ core: true }), log([{ name: "DB Bench Press", from: 10, to: 1 }]), "mercenary");
    expect(r[0]).not.toBe("DB Bench Press");
    expect(r.indexOf("DB Bench Press")).toBeLessThan(3);
  });
  it("nach einem Orden Pause ist sie wieder vorn", () => {
    expect(rank(slot({ core: true }), log([{ name: "DB Bench Press", from: 20, to: 11 }]), "slayer")[0]).toBe("DB Bench Press");
  });
  it("Ergänzungen wechseln leichter als Kernübungen", () => {
    const st = log([{ name: "DB Lateral Raise", from: 7, to: 1 }]);
    const s = slot({ name: "DB Lateral Raise", pool: "lateral_raise" });
    expect(rank(s, st, "mercenary")[0]).not.toBe("DB Lateral Raise");
    expect(rank({ ...s, core: true }, st, "mercenary")[0]).toBe("DB Lateral Raise");
  });
  it("Hauptlifts in Kraft-Orden bleiben nach zehn Wochen stehen und rutschen erst nach einem halben Jahr", () => {
    const s = slot({ name: "BB Bench Press", core: true });
    expect(rank(s, log([{ name: "BB Bench Press", from: 10, to: 1 }]), "smith")[0]).toBe("BB Bench Press");
    expect(rank(s, log([{ name: "BB Bench Press", from: 26, to: 1 }]), "smith").indexOf("BB Bench Press")).toBeLessThan(3);
  });
  it("schwere Übungen erst mit geloggter Voraussetzung", () => {
    const s = slot({ name: "Pull-Up", pool: "pull_vertical" });
    expect(rankPool(s)).not.toContain("Archer Pull-Up");
    expect(rankPool(s, { best: new Map([["Pull-Up", 8]]) })).toContain("Archer Pull-Up");
  });
  it("zwei Aufgaben: Muskel-Orden nur als Ersatz, funktionale Orden vorn", () => {
    const s = slot({ name: "Cable Row (Seated)", pool: "row" }), best = new Map([["Push-Up", 20]]);
    const muscle = rankPool(s, { goal: "hypertrophy", best }), func = rankPool(s, { goal: "conditioning", best });
    expect(muscle.indexOf("Renegade Row")).toBeGreaterThan(muscle.indexOf("Band Row"));
    expect(func.indexOf("Renegade Row")).toBeLessThan(3);
  });
  it("im Superset nie zwei Geräte", () => {
    expect(rankPool(slot({ name: "DB Rear Delt Fly", pool: "rear_delt" }), { noStation: true }).some((n) => /Cable|Machine|Pec Deck/.test(n))).toBe(false);
  });
});

describe("Auflösung am Ort", () => {
  it("fehlt das Gerät, kommt das nächste Mitglied, das dort geht, mit passender Dosisform", () => {
    const noDb: EquipmentProfile = { ...road, dumbbells: [], kettlebells: [], bands: road.bands, has: { ...road.has, rings: true } };
    const noBand = { ...noDb, bands: [] };
    // Erst die kuratierte Ersatzkette der Übung (Band führt), dann der Pool
    expect(resolveSlot(slot({ name: "DB Hammer Curl", pool: "biceps", reps: "10-12" }), noDb)!.name).toBe("Band Curl");
    const r = resolveSlot(slot({ name: "DB Hammer Curl", pool: "biceps", reps: "10-12" }), noBand)!;
    expect(r.name).toBe("Ring Curl");
    expect(r.prog).toBe("reps");
    expect(r.why?.join()).toContain("Bizeps");
  });
  it("einseitige Übungen zählen je Seite", () => {
    const r = resolveSlot({ ...slot({ name: "DB Lateral Raise", pool: "lateral_raise" }), ranked: ["Cable Lateral Raise", "DB Lateral Raise"] }, gym)!;
    expect(r.name).toBe("Cable Lateral Raise");
    expect(r.reps).toBe("8-10/Seite");
  });
  it("Tauschliste ist der Pool", () => {
    const r = resolveSlot(slot({ name: "DB Hammer Curl", pool: "biceps" }), gym)!;
    const names = swapOptions(r, gym).map((x) => x.name);
    for (const m of POOLS.biceps.members) if (m.name !== r.name) expect(names).toContain(m.name);
  });
});

describe("Pilot Kensei", () => {
  const f = FOCUS_BY_ID.kensei;
  it("ohne Vorgeschichte trainiert man an jedem Ort dieselben Übungen wie bisher", () => {
    for (const p of [gym, home, road]) for (const role of Object.values(f.roles)) for (const b of role.blocks) {
      for (const s of b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : b.type === "contrast" ? [b.heavy] : []) {
        const { pool: _p, ...old } = s; void _p;
        const a = resolveSlot(s, p), o = resolveSlot(old, p);
        if (o && !o.replaced) expect(`${s.id}@${p.name}: ${a?.name}`).toBe(`${s.id}@${p.name}: ${o.name}`);
        if (o) expect(a, s.id).toBeTruthy();
      }
    }
  });
  it("Rangliste wird beim Start gebildet und bleibt; Übernehmen bildet sie neu", () => {
    const st = log([{ name: "DB Hammer Curl", from: 12, to: 1 }]);
    const b = { id: "k", focusId: "kensei", start: START, end: addDays(START, 55), label: "", load: "mittel", travel: false } as never;
    const [x] = freezePlan([b], START, st)!;
    expect(x.fill!["ke-z-3"][0]).not.toBe("DB Hammer Curl");
    expect(freezePlan([x], START, st)).toBeNull();
    expect(newerFocus(x)).toBe(false);
    const s = (blockFocus(x)!.roles.ziehen.blocks.flatMap((q) => (q.type === "superset" ? q.slots : []))).find((q) => q.id === "ke-z-3")!;
    expect(s.ranked).toEqual(x.fill!["ke-z-3"]);
    expect(refreeze(x, START, { sessions: [] }).fill!["ke-z-3"][0]).toBe("DB Hammer Curl");
  });
  it("an einem Tag steht keine Übung zweimal vorn", () => {
    const fill = fillFor(f, log([{ name: "Archer Push-Up", from: 12, to: 1 }, { name: "Ring Push-Up", from: 12, to: 1, reps: 20 }, { name: "Push-Up", from: 12, to: 12, reps: 20 }]), START);
    for (const r of Object.values(f.roles)) {
      const top = r.blocks.flatMap((b) => (b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : [])).map((s) => fill[s.id]?.[0] ?? s.name);
      expect(new Set(top).size).toBe(top.length);
    }
  });
});

describe("Muster mit zwei Aufgaben", () => {
  it("Hauptmuster ganz, Nebenmuster halb", () => {
    expect(patternOf("Renegade Row")).toBe("twist");
    expect(secondOf("Renegade Row")).toBe("pull_h");
    expect(plannedSets([{ type: "single", slot: slot({ name: "Renegade Row", pool: undefined, sets: 3 }) }])).toEqual({ twist: 3, pull_h: 1.5 });
    expect(secondOf("BB Row")).toBeNull();
  });
});
