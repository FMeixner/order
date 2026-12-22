import { describe, expect, it } from "vitest";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import type { AppState, PlanBlock, Session } from "../types";
import { dayRoleMap, defaultRoles, freezeStartedWeek, weekFrozen } from "./plan";
import { setDayCount, setWeekPlace } from "./transition";
import { focusFor } from "./weekplan";

const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" }, h = { ...EQUIPMENT_PRESETS[1].make(), id: "h" }, r = { ...EQUIPMENT_PRESETS[2].make(), id: "r" };
const b: PlanBlock = { id: "b", focusId: "kensei", label: "", start: "2026-12-14", end: "2027-02-28", load: "medium", travel: false };
const T = "2026-12-22"; // Dienstag, Woche 2
const mk = (doneOn: string, role: string): AppState => ({
  ...emptyState(), equipment: [g, h, r], schedule: { Mo: "g", Di: "h", Do: "g", Sa: "h" }, plan: [b],
  sessions: [{ id: `b:2:${role}`, date: doneOn, blockId: "b", focusId: "kensei", week: 2, role, profileId: "g", entries: {}, drills: {}, done: true } as Session],
});
/** So schaltet Setup › Deine Woche: vor jedem Eingriff einfrieren, dann den Ort setzen */
const place = (st: AppState, d: "Mo" | "Di" | "Mi" | "Do" | "Fr" | "Sa", pid: string) => setWeekPlace(freezeStartedWeek(st, b, T), b, b, d, pid);
const map = (st: AppState) => dayRoleMap(st, b, focusFor(st, b, 2)!, 2);
const roles = defaultRoles(focusFor(mk("2026-12-21", "x"), b, 2)!, 4);

describe("Laufende Woche umstellen (1.98.1, Friedrich)", () => {
  for (const [doneOn, name] of [["2026-12-22", "Dienstag"], ["2026-12-21", "Montag"]] as const) it(`erste Einheit am ${name} erledigt: neue Tage und Orte gelten sofort für die offenen Einheiten`, () => {
    let st = mk(doneOn, roles[0]);
    for (const [d, p] of [["Mo", ""], ["Di", "g"], ["Mi", "h"], ["Do", ""], ["Fr", "r"], ["Sa", "r"]] as const) st = place(st, d, p);
    expect(weekFrozen(st, b, 2)).toBeUndefined();
    expect(map(st).map((x) => [x.day, x.role, x.profileId])).toEqual([["Di", roles[0], "g"], ["Mi", roles[1], "h"], ["Fr", roles[2], "r"], ["Sa", roles[3], "r"]]);
  });
  it("Einheiten der offenen Tage tauschen gilt sofort", () => {
    let st = freezeStartedWeek(mk("2026-12-21", roles[0]), b, T);
    st = { ...st, roleOrder: { b: [roles[0], roles[2], roles[1], roles[3]] } };
    expect(map(st).map((x) => x.role)).toEqual([roles[0], roles[2], roles[1], roles[3]]);
  });
  it("andere Tageszahl: diese Woche bleibt stehen (1.88)", () => {
    const st = setDayCount(mk("2026-12-21", roles[0]), b, b, 2, T);
    expect(weekFrozen(st, b, 2)?.n).toBe(4);
  });
});
