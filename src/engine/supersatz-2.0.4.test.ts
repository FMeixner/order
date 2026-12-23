import { describe, expect, it } from "vitest";
import { FOCI } from "../data";
import { emptyState, EQUIPMENT_PRESETS } from "../store";
import type { AppState, Block, Focus, PlanBlock, Session } from "../types";
import { applyPairEdit } from "./pairs";
import { blockSlots } from "./patterns";
import { dayRoleMap, freezePlan } from "./plan";
import { resolveSlot } from "./resolve";
import { focusFor } from "./weekplan";

const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" }, h = { ...EQUIPMENT_PRESETS[1].make(), id: "h" }, r = { ...EQUIPMENT_PRESETS[2].make(), id: "r", kettlebells: EQUIPMENT_PRESETS[1].make().kettlebells };
const P = { g, h, r } as Record<string, typeof g>;
const mk = (focusId: string, schedule: AppState["schedule"], load = "medium") => {
  const b = { id: "b", focusId, label: "", start: "2026-12-21", end: "2027-02-28", load, travel: false } as PlanBlock;
  return { b, st: { ...emptyState(), equipment: [g, h, r], schedule, plan: [b] } as AppState };
};
const classic = (x: Block) => x.type === "beast" && !x.cardioKeep;
const names = (f: Focus, rk: string) => f.roles[rk].blocks.flatMap(blockSlots).map((s) => s.name);

describe("Supersets und Bestie nach einem Update (2.0.4)", () => {
  it("jedes Superset hat gleich viele Sätze, in allen Orden", () => {
    const bad: string[] = [];
    for (const o of FOCI) for (const [sch, load] of [[{ Mo: "g", Mi: "h", Fr: "g" }, "high"], [{ Mo: "g", Di: "h", Do: "g", Sa: "r" }, "medium"]] as const) for (const w of [1, 2, 3]) {
      const { st, b } = mk(o.id, sch as AppState["schedule"], load), f = focusFor(st, b, w)!;
      for (const d of dayRoleMap(st, b, f, w)) for (const x of f.roles[d.role].blocks) if (x.type === "superset") {
        const n = x.slots.map((s) => resolveSlot(s, P[d.profileId])).filter((s) => !!s);
        if (new Set(n.map((s) => s!.sets)).size > 1) bad.push(`${o.id} ${d.role} ${n.map((s) => `${s!.name} ${s!.sets}`).join(" + ")}`);
      }
    }
    expect(bad).toEqual([]);
  });
  it("selbst gekoppelt: der kleinere Partner zieht nach", () => {
    const one = (id: string, sets: number): Block => ({ type: "single", slot: { id, name: id, sets, reps: "10" } }) as Block;
    const out = applyPairEdit([one("a", 4), one("b", 2)], { op: "join", a: "a", b: "b" })!;
    expect(blockSlots(out[0]).map((s) => s.sets)).toEqual([4, 4]);
  });
  it("Kensei: Dienstag mit Bestie in älterer Fassung erledigt, der Rest der Woche bleibt wie geplant", () => {
    const { st, b } = mk("kensei", { Di: "g", Mi: "h", Fr: "h", Sa: "r" }), plan = focusFor(st, b, 1)!;
    expect(plan.roles.druecken.blocks.some(classic)).toBe(true);
    const s = { id: "b:1:druecken", date: "2026-12-22", blockId: "b", focusId: "kensei", week: 1, role: "druecken", profileId: "g", entries: {}, drills: {}, done: true, plan: { ...plan.roles.druecken, even: 2 } } as unknown as Session;
    const after = focusFor({ ...st, sessions: [s] }, b, 1)!;
    for (const rk of Object.keys(plan.roles).filter((x) => x !== "druecken")) {
      expect(after.roles[rk].blocks.some(classic)).toBe(false);
      expect(names(after, rk)).toEqual(names(plan, rk));
    }
  });
  it("Kensei: Dienstag ohne Bestie erledigt (Fassung vor 2.0), die Bestie kommt auf Ganzkörper, der Twist bleibt bei Beine und Rumpf (2.0.6)", () => {
    const { st, b } = mk("kensei", { Di: "g", Mi: "h", Fr: "h", Sa: "r" }), d = focusFor(st, b, 1)!.roles.druecken;
    const s = { id: "b:1:druecken", date: "2026-12-22", blockId: "b", focusId: "kensei", week: 1, role: "druecken", profileId: "g", entries: {}, drills: {}, done: true, plan: { ...d, blocks: d.blocks.filter((x) => x.type !== "beast"), even: true } } as unknown as Session;
    for (const frozen of [false, true]) {
      const bb = frozen ? freezePlan([b], "2026-12-23", { sessions: [s] })![0] : b;
      if (frozen) delete (bb.frozen!.foci.kensei.roles.beine_rumpf as { beast_last?: true }).beast_last;
      const f = focusFor({ ...st, plan: [bb], sessions: [s] }, bb, 1)!;
      expect(f.roles.beine_rumpf.blocks.some(classic)).toBe(false);
      expect(f.roles.ganzkoerper.blocks.some(classic)).toBe(true);
      expect(names(f, "beine_rumpf").some((n) => /Russian Twist|Woodchopper/.test(n))).toBe(true);
      expect(names(f, "ganzkoerper").some((n) => /Russian Twist|Woodchopper/.test(n))).toBe(false);
    }
  });
});
