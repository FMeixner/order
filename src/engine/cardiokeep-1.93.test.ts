import { describe, expect, it } from "vitest";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import { FOCI } from "../data";
import type { AppState, PlanBlock } from "../types";
import { dayRoleMap, pickBeast, placeOf } from "./plan";
import { focusFor } from "./weekplan";
import { cardioMinutes, CARDIO_KEEP_MIN } from "./cardiokeep";

const home = { ...EQUIPMENT_PRESETS[1].make(), id: "p", name: "Zuhause" };
const mk = (focusId: string): { st: AppState; block: PlanBlock } => {
  const block: PlanBlock = { id: "b", focusId, label: "x", start: "2026-12-21", end: "2027-03-15", load: "medium", travel: false };
  return { block, st: { ...emptyState(), equipment: [home], schedule: { Mo: "p", Di: "p", Do: "p", Sa: "p" }, plan: [block] } };
};

describe("Cardio-Erhalt (1.93)", () => {
  const ids = FOCI.map((f) => f.id);
  it.each(ids)("%s: jede Woche eine Einheit mit mindestens 30 Minuten Ausdauer", (id) => {
    const { st, block } = mk(id);
    for (const week of [1, 2, 3]) {
      const f = focusFor(st, block, week)!;
      const days = dayRoleMap(st, block, f, week);
      const best = Math.max(...days.map((d) => cardioMinutes(f.roles[d.role])));
      expect(best, `${id} Woche ${week}`).toBeGreaterThanOrEqual(CARDIO_KEEP_MIN);
    }
  });

  it("Kensei: die Fahrtspiel-Bestie wird gewählt, ohne Bestzeit, und das Tagesbudget kürzt sie nicht", () => {
    const { st, block } = mk("kensei");
    const f = focusFor(st, block, 1)!;
    const days = dayRoleMap(st, block, f, 1);
    const hit = days.flatMap((d) => f.roles[d.role].blocks.filter((b) => b.type === "beast" && b.cardioKeep).map((b) => ({ b, d })));
    expect(hit).toHaveLength(1);
    const { b, d } = hit[0];
    if (b.type !== "beast") throw new Error();
    expect(b.pace).toBe("easy");
    const prof = st.equipment.find((e) => e.id === placeOf(st, block.id, 1, d.role, d.profileId))!;
    const beast = pickBeast(b, { blockId: block.id, week: 1, profile: prof, state: st, reduced: false, downgrade: false });
    expect(beast?.fahrtspiel).toBe(true);
    expect(beast!.minutes).toBeGreaterThanOrEqual(30);
  });

  it("Orden mit eigener langer Ausdauereinheit bleiben unverändert", () => {
    const { st, block } = mk("pilgrim");
    const f = focusFor(st, block, 1)!;
    expect(Object.values(f.roles).some((r) => r.blocks.some((b) => b.type === "beast" && b.cardioKeep))).toBe(false);
  });
});
