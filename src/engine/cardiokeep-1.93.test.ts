import { describe, expect, it } from "vitest";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import { BEAST_BY_ID, FOCI } from "../data";
import type { AppState, PlanBlock } from "../types";
import { beastById, dayRoleMap, pickBeast, placeOf } from "./plan";
import { focusFor } from "./weekplan";
import { cardioMinutes, CARDIO_KEEP_MIN, FAHRTSPIEL_IDS } from "./cardiokeep";
import { easyMinutes } from "./easypace";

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
    // Ganze Einzelbestie aus dem Fahrtspiel-Pool (auch vorhandene Laufbestien, 1.93.1), kein Doppel, keine Serie
    expect(FAHRTSPIEL_IDS).toContain(beast!.id.replace(/~.*$/, ""));
    expect(beast!.repeat ?? 1).toBe(1);
    expect(beast!.parts).toBeUndefined();
    expect(easyMinutes(beast!)).toBeGreaterThanOrEqual(25);
  });

  it("Pool: vorhandene Laufbestien plus vier neue für Orte ohne Laufstrecke, alle gut 25–40 Minuten im Grundtempo", () => {
    expect(FAHRTSPIEL_IDS).toEqual(expect.arrayContaining(["or-wolper", "or-barg", "or-erl", "ng-suttung", "or-reiter", "fs-nebel", "fs-elms", "fs-lahmu", "fs-basmu"]));
    for (const id of FAHRTSPIEL_IDS) { const m = easyMinutes(BEAST_BY_ID[id]); expect(m, id).toBeGreaterThan(25.5); expect(m, id).toBeLessThanOrEqual(40); }
  });

  it("mindestens 30 Minuten je Woche, und daneben steht eine klassische Bestie (1.96)", () => {
    for (const id of ["kensei", "knight", "assassin", "slayer"]) {
      const { st, block } = mk(id);
      for (let week = 1; week <= 8; week++) {
        const f = focusFor(st, block, week)!;
        const bs = dayRoleMap(st, block, f, week).flatMap((d) => f.roles[d.role].blocks.flatMap((b) => (b.type === "beast" ? [b] : [])));
        const keep = bs.find((b) => b.cardioKeep)!;
        expect(bs.some((b) => !b.cardioKeep), `${id} W${week}`).toBe(true);
        const x = pickBeast(keep, { blockId: block.id, week, profile: home, state: st, reduced: false, downgrade: false })!;
        expect(easyMinutes(x), `${id} W${week} ${x.name}`).toBeGreaterThan(29.9);
        expect(beastById(x.id)?.rounds).toBe(x.rounds);
      }
    }
  });

  it("Orden mit eigener langer Ausdauereinheit bleiben unverändert", () => {
    const { st, block } = mk("pilgrim");
    const f = focusFor(st, block, 1)!;
    expect(Object.values(f.roles).some((r) => r.blocks.some((b) => b.type === "beast" && b.cardioKeep))).toBe(false);
  });
});
