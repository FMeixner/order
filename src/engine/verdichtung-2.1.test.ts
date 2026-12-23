import { describe, expect, it } from "vitest";
import { EXERCISES, FOCI, FOCUS_BY_ID } from "../data";
import { emptyState, EQUIPMENT_PRESETS } from "../store";
import type { AppState, Block, PlanBlock } from "../types";
import { applyOrder } from "../ui/session/DragList";
import { collectItems, itemKey } from "../ui/session/items";
import { farApart } from "./condense";
import { blockSeconds } from "./duration";
import { joinCards, pairBlocks } from "./pairs";
import { blockSlots } from "./patterns";
import { dayRoleMap } from "./plan";
import { equipOf, resolveSlot } from "./resolve";
import { focusFor } from "./weekplan";

const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" }, h = { ...EQUIPMENT_PRESETS[1].make(), id: "h" }, r = { ...EQUIPMENT_PRESETS[2].make(), id: "r" };
const P = { g, h, r } as Record<string, typeof g>;
const mk = (focusId: string, schedule: Record<string, string>) => {
  const b = { id: "b", focusId, label: "", start: "2026-12-21", end: "2027-02-28", load: "medium", travel: false } as PlanBlock;
  return { b, st: { ...emptyState(), equipment: [g, h, r], schedule, plan: [b] } as unknown as AppState };
};
const one = (id: string, sets = 3): Block => ({ type: "single", slot: { id, name: id, sets, reps: "10" } }) as Block;

describe("Verdichtung (2.1)", () => {
  it("im Gym nie Rack und Klimmzugstange im selben Superset, in allen Orden", () => {
    const bad: string[] = [];
    for (const o of FOCI) for (const sch of [{ Mo: "g", Mi: "g", Fr: "g" }, { Mo: "g", Di: "g", Do: "g", Sa: "g" }] as Record<string, string>[]) for (const w of [1, 2]) {
      const { st, b } = mk(o.id, sch), f = focusFor(st, b, w)!;
      for (const d of dayRoleMap(st, b, f, w)) for (const x of f.roles[d.role].blocks) if (x.type === "superset") {
        const n = x.slots.map((s) => resolveSlot(s, g)?.name ?? "").map((name) => ({ name, equip: equipOf(name) }));
        if (n.some((a) => n.some((c) => farApart(a, c, g)))) bad.push(`${o.id} ${d.role}: ${n.map((a) => a.name).join(" + ")}`);
      }
    }
    expect([...new Set(bad)]).toEqual([]);
  });
  it("Kensei: Beinheben neben dem Romanian Deadlift wird nur im Gym zum Dead Bug", () => {
    const at = (pid: string) => { const { st, b } = mk("kensei", { Di: pid, Mi: pid, Fr: pid, Sa: pid }); return blockSlots(focusFor(st, b, 1)!.roles.ganzkoerper.blocks.find((x) => blockSlots(x).some((s) => s.id === "ke-z-2b"))!).map((s) => resolveSlot(s, P[pid])!.name); };
    expect(at("g")).toContain("Dead Bug");
    expect(at("h")).not.toContain("Dead Bug");
  });
  it("Pause zwischen zwei Grundübungen zählt in der Dauer", () => {
    const x = FOCUS_BY_ID.slayer.roles.kraft_a.blocks.find((b) => b.type === "superset" && b.between) as Extract<Block, { type: "superset" }>;
    expect(x.between).toBe(30);
    expect(blockSeconds(x, g) - blockSeconds({ ...x, between: undefined }, g)).toBe(4 * 15);
    for (const s of x.slots) expect(EXERCISES[s.name]).toBeTruthy();
  });
  it("Kensei: 50 Russian Twists und 75 Push-Ups fest, nicht an einem Tag mit klassischer Bestie", () => {
    const { st, b } = mk("kensei", { Di: "g", Mi: "h", Fr: "h", Sa: "r" }), f = focusFor(st, b, 1)!;
    const rft = (role: string, pid: string, ff = f) => collectItems({ state: st, block: b, focus: ff, week: 1, roleKey: role, profile: P[pid], date: "2026-12-21", reduced: false } as never).map((x) => x.rft).find(Boolean);
    expect(rft("beine_rumpf", "h")).toMatchObject({ name: "Russian Twist", reps: 50, fixed: true });
    expect(rft("ganzkoerper", "r")).toMatchObject({ name: "Push-Up", reps: 75, fixed: true });
    const gk = f.roles.ganzkoerper, with_ = { ...f, roles: { ...f.roles, ganzkoerper: { ...gk, blocks: [...gk.blocks, { type: "beast", id: "x", classes: ["bestie"] } as Block] } } };
    expect(rft("ganzkoerper", "r", with_)).toBeUndefined();
  });
});

describe("Verschieben und Supersets (2.1)", () => {
  const keys = (bs: Block[]) => bs.map((b, i) => itemKey({ block: b, resolved: [] } as never, i));
  const plan = [one("slider", 4), one("lsit"), one("hollow"), one("wrist", 2)];
  it("verschieben, dann koppeln: verbindet, was untereinander steht, und die Karte bleibt an ihrem Platz", () => {
    // Hollow Hold unter Slider Leg Curl gezogen
    const order = ["slider", "hollow", "lsit", "wrist"];
    expect(applyOrder(keys(plan), order)).toEqual(order);
    const out = pairBlocks(plan, joinCards([], ["slider"], ["hollow"]));
    expect(applyOrder(keys(out), order)).toEqual(["slider+hollow", "lsit", "wrist"]);
    expect(blockSlots(out[0]).map((s) => s.sets)).toEqual([4, 4]);
  });
  it("nach oben gezogen und gelöst: beide bleiben an der Stelle", () => {
    const out = pairBlocks(plan, joinCards([], ["hollow"], ["slider"]));
    const order = applyOrder(keys(out), ["hollow", "slider", "wrist", "lsit"]);
    expect(order).toEqual(["hollow+slider", "wrist", "lsit"]);
    expect(applyOrder(keys(plan), order)).toEqual(["slider", "hollow", "wrist", "lsit"]);
  });
  it("mit einem automatischen Superset verbinden nimmt beide Partner mit", () => {
    const out = pairBlocks(plan, joinCards([], ["hollow"], ["lsit", "wrist"]));
    expect(out.map((b) => blockSlots(b).map((s) => s.id))).toEqual([["slider"], ["hollow", "lsit", "wrist"]]);
  });
});
