import { describe, expect, it } from "vitest";
import { FOCI, FOCUS_BY_ID } from "../data";
import { emptyState, EQUIPMENT_PRESETS } from "../store";
import type { AppState, Block, PlanBlock, Slot, Weekday } from "../types";
import { missingPatterns } from "./basekeep";
import { roundRest } from "./condense";
import { blockSeconds } from "./duration";
import { blockSlots } from "./patterns";
import { dayRoleMap } from "./plan";
import { parseReps } from "./resolve";
import { focusFor } from "./weekplan";

const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" }, h = { ...EQUIPMENT_PRESETS[1].make(), id: "h" };
const THREE = { Mo: "g", Mi: "h", Fr: "g" }, FOUR = { Mo: "g", Di: "h", Do: "g", Sa: "h" };
const week = (id: string, sch: Partial<Record<Weekday, string>>, w = 1) => {
  const b: PlanBlock = { id: "b", focusId: id, label: "", start: "2027-01-04", end: "2027-03-28", load: "medium", travel: false };
  const st = { ...emptyState(), equipment: [g, h], schedule: sch, plan: [b] } as AppState, f = focusFor(st, b, w)!;
  return dayRoleMap(st, b, f, w).map((d) => ({ role: d.role, r: f.roles[d.role], p: d.profileId === "g" ? g : h }));
};
const made = (b: Block): b is Extract<Block, { type: "superset" }> => b.type === "superset" && b.slots.every((s) => s.why?.some((y) => y.startsWith("Als Superset, um Zeit")));

describe("Zeit gewinnen (2.0)", () => {
  it("jede Übung behält im Superset ihre eigene Pause: Runde, Satz des Partners und Wechsel zusammen", () => {
    for (const [ra, wa, rb, wb] of [[180, 20, 150, 20], [60, 45, 60, 45], [45, 110, 45, 35], [120, 30, 60, 60]]) {
      const r = roundRest({ rest: ra, work: wa }, { rest: rb, work: wb }, 30);
      expect(r).toBeGreaterThanOrEqual(30);
      expect(r + wb + 15).toBeGreaterThanOrEqual(ra);
      expect(r + wa + 15).toBeGreaterThanOrEqual(rb);
    }
  });
  it("zwei Hauptübungen nur als Drücken und Ziehen, nie zwei schwere Grundübungen, nie zwei Langhanteln", () => {
    let both = 0;
    for (const f of FOCI) for (const sch of [THREE, FOUR]) for (const d of week(f.id, sch)) for (const b of d.r.blocks) {
      if (!made(b)) continue;
      const orig = b.slots.map((s) => Object.values(FOCUS_BY_ID[f.id].roles).flatMap((r) => r.blocks).flatMap(blockSlots).find((x) => x.id === s.id) ?? s);
      const at = `${f.id} ${d.role}: ${b.slots.map((s) => s.name).join(" + ")}`;
      expect(b.slots.every((s) => /^BB /.test(s.name)), at).toBe(false);
      if (!b.slots.every((s) => s.core)) continue;
      both++;
      expect(orig.every((s) => (parseReps(s.reps ?? "").hi ?? 99) > 6), at).toBe(true);
      expect(b.rest, at).toBeGreaterThanOrEqual(60);
    }
    expect(both).toBeGreaterThan(0);
  });
  it("ungleiche Sätze: die Dauer zählt jede Übung mit ihren eigenen Sätzen", () => {
    const s = (id: string, name: string, sets: number): Slot => ({ id, name, sets, reps: "10-12", prog: "double" }) as Slot;
    const even = blockSeconds({ type: "superset", rest: 30, slots: [s("a", "DB Lateral Raise", 3), s("b", "DB Hammer Curl", 3)] }, g);
    const odd = blockSeconds({ type: "superset", rest: 30, slots: [s("a", "DB Lateral Raise", 3), s("b", "DB Hammer Curl", 2)] }, g);
    expect(even - odd).toBeGreaterThan(30);
  });
  it("zwei fehlende Grundmuster, eine Übung: funktionale Orden halten beide mit zwei Sätzen", () => {
    const hit = FOCI.flatMap((f) => [THREE, FOUR].flatMap((sch) => week(f.id, sch).flatMap((d) => d.r.blocks).flatMap(blockSlots).filter((x) => /^bk-.+-.+/.test(x.id)).map((x) => ({ id: f.id, x }))));
    expect(hit.length).toBeGreaterThan(0);
    for (const x of hit) expect(["hypertrophy", "strength"]).not.toContain(FOCUS_BY_ID[x.id].goals.primary);
  });
  it("Übungen mit zwei Aufgaben zählen beim Grundmuster mit", () => {
    const f = { ...FOCUS_BY_ID.monk, roles: { a: { ...Object.values(FOCUS_BY_ID.monk.roles)[0], blocks: [{ type: "single", slot: { id: "x", name: "Renegade Row", sets: 3, reps: "8", prog: "double" } }] } } } as never;
    const m = missingPatterns(f, ["a"]);
    expect(m).not.toContain("twist");
    expect(m).not.toContain("pull_h");
    expect(m).toContain("squat");
  });
});
