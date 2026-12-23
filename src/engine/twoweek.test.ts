import { describe, expect, it } from "vitest";
import { emptyState, EQUIPMENT_PRESETS } from "../store";
import { focusFor } from "./weekplan";
import { blockFocus, dayRoleMap } from "./plan";
import { planMinutes } from "./slots";
import { FOCI } from "../data";
import type { AppState, Block, Role } from "../types";

// 1.73: „Diese Woche nur zwei Tage“ – die Woche läuft in der Zwei-Tage-Form des Ordens
const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" }, h = { ...EQUIPMENT_PRESETS[1].make(), id: "h" };
const names = (r: Role) => r.blocks.flatMap((b: Block) => b.type === "single" ? [b.slot.name] : b.type === "superset" ? b.slots.map((s) => s.name) : b.type === "contrast" ? [b.heavy.name, b.explosive.name] : b.type === "module" ? [`${b.module}:${b.variant}`] : ["Bestie"]);
const st = (focusId: string, adj: AppState["dayAdj"] = {}, sessions: unknown[] = []) => {
  const b = { id: "b", focusId, label: "", start: "2030-01-07", end: "2030-03-31", load: "medium" as const, travel: false };
  return { s: { ...emptyState(), equipment: [g, h], schedule: { Mo: "g", Di: "g", Do: "g", Fr: "g" }, plan: [b], dayAdj: adj, sessions } as unknown as AppState, b };
};
const withTwo = FOCI.filter((o) => o.two_day?.length);

describe("Diese Woche nur zwei Tage (1.73)", () => {
  it("jeder Orden mit fester Woche hat eine Zwei-Tage-Form", () => {
    const missing = FOCI.filter((o) => !o.manual && o.week_4.length && !o.two_day?.length).map((o) => o.id);
    expect(missing).toEqual([]);
  });
  it.each(withTwo.map((o) => [o.id]))("%s: zwei Tage mit größtem Abstand, die übrigen fallen aus, je Tag höchstens etwa 75 Min", (id) => {
    const { s: s0, b } = st(id);
    const days = dayRoleMap(s0, b as never, blockFocus(b as never)!, 1);
    const first = days[0].role;
    const { s } = st(id, { [`b:1:${first}`]: { skip: true, two: true } });
    const f = focusFor(s, b as never, 1)!;
    const o = FOCI.find((x) => x.id === id)!;
    const trained = days.filter((d) => !f.roles[d.role].skipped);
    expect(trained).toHaveLength(2);
    if (days.length === 4 && !days.some((d) => f.roles[d.role].optional)) expect(trained.map((d) => d.day)).toEqual(["Di", "Fr"]);
    trained.forEach((d, i) => {
      expect(f.roles[d.role].name).toBe(o.two_day![i].name);
      expect(f.roles[d.role].blocks.length).toBeGreaterThan(0);
      const m = planMinutes(f.roles[d.role]);
      expect(m, `${id} ${d.day} ${m} Min`).toBeLessThanOrEqual(80);
      expect(m, `${id} ${d.day} ${m} Min`).toBeGreaterThanOrEqual(30);
    });
    const off = days.filter((d) => f.roles[d.role].skipped);
    expect(off.length).toBeGreaterThanOrEqual(1);
    expect(off.filter((d) => d.role !== first).every((d) => f.roles[d.role].skipped!.by === first)).toBe(true);
    expect(trained.every((d) => !f.roles[d.role].blocks.some((x) => x.type === "module" && x.module === "sharpen"))).toBe(true);
  });
  it("nur solange in der Woche noch nichts erledigt ist", () => {
    const { s: s0, b } = st("smith");
    const days = dayRoleMap(s0, b as never, blockFocus(b as never)!, 1);
    const { s } = st("smith", { [`b:1:${days[1].role}`]: { skip: true, two: true } }, [{ id: "x", blockId: "b", week: 1, role: days[0].role, done: true, date: "2030-01-07", entries: [] }]);
    const f = focusFor(s, b as never, 1)!;
    expect(f.roles[days[2].role].skipped).toBeFalsy();
  });
  it("Trennschärfe: keine zwei Orden teilen in der Zwei-Tage-Form mehr als 40 % ihrer Inhalte", () => {
    const sets = withTwo.map((o) => [o.id, new Set(o.two_day!.flatMap(names))] as const);
    const worst: string[] = [];
    for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) {
      const [a, x] = sets[i], [c, y] = sets[j];
      const inter = [...x].filter((n) => y.has(n)).length;
      const jac = inter / new Set([...x, ...y]).size;
      if (jac > 0.4) worst.push(`${a}–${c} ${Math.round(jac * 100)} %`);
    }
    expect(worst).toEqual([]);
  });
});
