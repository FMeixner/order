/* 2.7 (Friedrich 24.12.2026): Orden auf Halde sind nicht wählbar und werden nicht vorgeschlagen; schon gesetzte bleiben */
import { describe, expect, it } from "vitest";
import { FOCUS_BY_ID, SHELF } from "../data";
import { emptyState, EQUIPMENT_PRESETS } from "../store";
import type { AppState, Load, PlanBlock, Section } from "../types";
import { klammernOf, planYear, rankInKlammer } from "./klammer";
import { addDays, dayRoleMap } from "./plan";
import { rankFor } from "./sequence";
import { focusFor } from "./weekplan";
import { candidateOrders } from "./yearnet";

const T = "2027-01-04", off = new Set(SHELF.map((f) => f.id));
const sec = (from: number, weeks: number, load: Load, travel = false): Section => ({ id: `s${from}`, name: "A", start: addDays(T, 7 * from), end: addDays(T, 7 * (from + weeks) - 1), load, travel });
const YEAR = [sec(0, 14, "high"), sec(14, 8, "low"), sec(22, 16, "medium"), sec(38, 14, "low", true)];
const ids = () => { let n = 0; return () => `b${n++}`; };

describe("Halde", () => {
  it("Jahr planen besetzt jede Phase, nur mit wählbaren Orden, auch bei Hausorden auf Halde", () => {
    for (const aim of ["allround", "muskel", "kraft", "schnellkraft", "kondition", "ausdauer", "skill", "beweglichkeit"] as const) for (const pool of [undefined, ["knight", "slayer"]]) {
      const out = planYear([], YEAR, T, ids(), { aim, pool });
      for (const p of out) { expect(FOCUS_BY_ID[p.focusId], `${aim} ${p.start}`).toBeTruthy(); expect(off.has(p.focusId), p.focusId).toBe(false); }
      for (const k of klammernOf(out)) for (const p of k.parts) expect(rankInKlammer(out, p.id)[0].f.id, aim).toBe(p.focusId);
    }
    expect(candidateOrders().some((f) => off.has(f.id))).toBe(false);
  });
  it("eine schon gesetzte Phase mit einem Orden auf Halde läuft weiter und steht in der Auswahl", () => {
    const b = { id: "b", focusId: "slayer", label: "", start: T, end: "2027-03-14", load: "medium", travel: false } as PlanBlock;
    const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
    const s = { ...emptyState(), equipment: [g], schedule: { Mo: "g", Di: "g", Do: "g", Fr: "g" }, plan: [b] } as AppState;
    expect(dayRoleMap(s, b, focusFor(s, b, 1)!, 1)).toHaveLength(4);
    const r = rankFor([b], "b", "muskel").map((x) => x.f.id);
    expect(r).toContain("slayer"); expect(r).not.toContain("knight");
  });
});
