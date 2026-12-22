import { describe, expect, it } from "vitest";
import { BEAST_BY_ID, FOCI } from "../data";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import { WEEKDAYS, type AppState, type PlanBlock } from "../types";
import { collectItems } from "../ui/session/items";
import { HARD_MIN } from "./hardkeep";
import { addDays, dayRoleMap, isRaised } from "./plan";
import { focusFor } from "./weekplan";

const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" }, h = { ...EQUIPMENT_PRESETS[1].make(), id: "h" };
const no = [{ date: "2026-12-20", value: 1 }] as never;
const mk = (focusId: string, checkpoints: AppState["checkpoints"] = {}) => {
  const b: PlanBlock = { id: "b", focusId, label: "x", start: "2026-12-21", end: "2027-03-15", load: "medium", travel: false };
  return { b, st: { ...emptyState(), equipment: [g, h], schedule: { Mo: "g", Di: "h", Do: "g", Sa: "h" }, plan: [b], checkpoints } as AppState };
};
const week = (st: AppState, b: PlanBlock, w: number) => { const f = focusFor(st, b, w)!; return dayRoleMap(st, b, f, w).map((d) => ({ d, items: collectItems({ state: st, block: b, focus: f, week: w, roleKey: d.role, profile: d.profileId === "g" ? g : h, date: addDays("2026-12-21", (w - 1) * 7 + WEEKDAYS.indexOf(d.day)), reduced: false } as never) })); };

describe("Harte Einheit (1.98)", () => {
  it.each(FOCI.map((f) => f.id))("%s: jede Woche mindestens fünf Minuten harte Kondition", (id) => {
    const { st, b } = mk(id, { "t-cooper": no, "t-row500": no });
    for (const w of [1, 2, 3, 4]) {
      const its = week(st, b, w).flatMap((x) => x.items);
      const beasts = its.flatMap((x) => (x.beast && x.block.type === "beast" && !x.block.cardioKeep && x.block.pace !== "easy" ? [x.beast] : []));
      const other = its.some((x) => (x.block.type === "module" && x.block.module === "run" && x.block.variant === "hart") || x.resolved.some((r) => /intervalle|sprint|× ?250/i.test(r.name)));
      expect(other || Math.max(0, ...beasts.map((x) => x.minutes)) >= HARD_MIN - 0.1, `${id} W${w}: ${beasts.map((x) => x.name + " " + x.minutes)}`).toBe(true);
      for (const x of beasts) expect(isRaised(x.id)).toBe(false);
    }
    expect(Object.keys(BEAST_BY_ID).length).toBeGreaterThan(100);
  });
});

describe("Weitsprung im Kensei (1.98)", () => {
  it("Kontrastpaar bleibt vollständig, der Test steht als einzelner Satz davor; der mechanische Dropsatz trägt ihn nie", () => {
    const { st, b } = mk("kensei");
    const all = week(st, b, 1);
    let free = 0;
    for (const { items } of all) items.forEach((x, i) => {
      if (x.mess !== "t-broad") return;
      const host = items[i + 1];
      expect(host.resolved.some((r) => r.chain)).toBe(false);
      if (host.block.type === "contrast") { free++; expect(x.messFree).toBe(true); expect(host.resolved.map((r) => r.sets)).toEqual([3, 3]); }
    });
    expect(free).toBe(1);
    const drop = all.flatMap((x) => x.items).flatMap((x) => x.resolved).find((r) => /Goblet Jump Squat/.test(r.name))!;
    expect(drop.sets).toBe(3);
  });
});
