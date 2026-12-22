import { describe, expect, it } from "vitest";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import { BEAST_BY_ID, FOCI } from "../data";
import type { AppState, PlanBlock } from "../types";
import { beastById, beastFamily, dayRoleMap, isRaised, pickBeast, placeOf } from "./plan";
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
    expect(FAHRTSPIEL_IDS).toContain(beastFamily(beast!.id)[0]);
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
        expect(isRaised(x.id)).toBe(false);
      }
    }
  });

  it("Rundenzahl des Originals bleibt: Erlkönig und Wolpertinger bekommen eine Plage dahinter, nie mehr Runden (1.96.1)", () => {
    const { st } = mk("kensei");
    for (const id of ["or-erl", "or-wolper", "or-barg"]) for (let week = 1; week <= 6; week++) {
      const b = { type: "beast" as const, id: "t", pool: [id], classes: ["uralte" as const], pace: "easy" as const, cardioKeep: true as const, fill: false };
      const st2 = { ...st, sessions: [], plan: [] };
      const x = pickBeast(b, { blockId: "-", week, profile: home, state: st2, reduced: false, downgrade: false })!;
      if (beastFamily(x.id)[0] !== id) continue; // Vorwoche: Abwechslung geht vor
      expect(isRaised(x.id)).toBe(false);
      if (id === "or-barg") { expect(x.rounds).toBe(3); expect(x.parts).toBeUndefined(); continue; }
      expect(x.parts).toHaveLength(2);
      expect(x.parts![0]).toMatchObject({ id, rounds: BEAST_BY_ID[id].rounds, times: 1 });
      expect(BEAST_BY_ID[beastFamily(x.id)[1]].minutes).toBeLessThanOrEqual(10.5);
    }
    expect(isRaised("or-erl~r6")).toBe(true);
    expect(isRaised("or-erl~r3")).toBe(false);
  });

  it("Orden mit eigener langer Ausdauereinheit bleiben unverändert", () => {
    const { st, block } = mk("pilgrim");
    const f = focusFor(st, block, 1)!;
    expect(Object.values(f.roles).some((r) => r.blocks.some((b) => b.type === "beast" && b.cardioKeep))).toBe(false);
  });
});
