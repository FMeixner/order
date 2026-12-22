import { describe, expect, it } from "vitest";
import { FOCI } from "../data";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import type { AppState, PlanBlock, Session } from "../types";
import { dayOptions, setOffDays, setWeekDays, weekDays } from "./weekdays";
import { focusFor } from "./weekplan";

const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" }, h = { ...EQUIPMENT_PRESETS[1].make(), id: "h" };
const mk = (focusId: string) => {
  const b: PlanBlock = { id: "b", focusId, label: "", start: "2027-01-04", end: "2027-03-28", load: "medium", travel: false };
  return { b, st: { ...emptyState(), equipment: [g, h], schedule: { Mo: "g", Di: "h", Do: "g", Sa: "h" }, plan: [b] } as AppState };
};
const f = (st: AppState, b: PlanBlock) => focusFor(st, b, 1)!;
const doneOf = (st: AppState, b: PlanBlock, role: string, date: string): AppState => ({ ...st, sessions: [...st.sessions, { id: `b:1:${role}`, date, blockId: "b", focusId: b.focusId, week: 1, role, profileId: "g", entries: {}, drills: {}, done: true, plan: f(st, b).roles[role] } as Session] });

describe("Diese Woche: 2 · 3 · 4 Tage (1.99)", () => {
  it.each(FOCI.filter((x) => !x.medley).map((x) => x.id))("%s: Zahl setzen und zurück", (id) => {
    const { st, b } = mk(id);
    const d0 = weekDays(st, b, f(st, b), 1);
    expect(dayOptions(d0)).toEqual([2, 3, 4]);
    for (const n of [3, 2]) {
      const s = setWeekDays(st, b, f(st, b), 1, n, d0[1].role);
      const d = weekDays(s, b, f(s, b), 1);
      expect(d.filter((x) => !x.off).length, `${id} ${n}`).toBe(n);
      expect(d[1].off).toBe(true);
      const back = setWeekDays(s, b, f(s, b), 1, 4);
      expect(back.dayAdj ?? {}).toEqual({});
    }
  });
  it("Tage antippen: die gewählten zwei bleiben, auch in der Zwei-Tage-Form; nach dem ersten Tag springt der zweite nicht um", () => {
    const { st, b } = mk("kensei");
    const d = weekDays(st, b, f(st, b), 1);
    const s = setOffDays(st, b, f(st, b), 1, [d[0].role, d[3].role]);
    const x = f(s, b);
    expect(weekDays(s, b, x, 1).map((q) => q.off)).toEqual([true, false, false, true]);
    expect(x.roles[d[2].role].note).toMatch(/zwei Tage/);
    const after = f(doneOf(s, b, d[1].role, "2027-01-05"), b);
    expect(after.roles[d[2].role].blocks).toEqual(x.roles[d[2].role].blocks);
  });
  it("Erledigtes zählt mit und bleibt; weniger als erledigt geht nicht", () => {
    const { st, b } = mk("smith");
    const d = weekDays(st, b, f(st, b), 1);
    const s = doneOf(doneOf(st, b, d[0].role, "2027-01-04"), b, d[1].role, "2027-01-05");
    expect(dayOptions(weekDays(s, b, f(s, b), 1))).toEqual([2, 3, 4]);
    const t = setWeekDays(s, b, f(s, b), 1, 3);
    const x = weekDays(t, b, f(t, b), 1);
    expect(x.filter((q) => !q.off).length).toBe(3);
    expect(x.slice(0, 2).every((q) => q.done)).toBe(true);
  });
});
