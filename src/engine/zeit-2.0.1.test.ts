import { describe, expect, it } from "vitest";
import { FOCI, FOCUS_BY_ID } from "../data";
import { emptyState, EQUIPMENT_PRESETS } from "../store";
import type { AppState, Block, Focus, PlanBlock, Session } from "../types";
import { paceBefore } from "./pace";
import { blockSlots, patternOf } from "./patterns";
import { dayRoleMap, refreeze } from "./plan";
import { focusFor, WEEK_RULES } from "./weekplan";

const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" }, h = { ...EQUIPMENT_PRESETS[1].make(), id: "h" }, r = { ...EQUIPMENT_PRESETS[2].make(), id: "r", kettlebells: EQUIPMENT_PRESETS[1].make().kettlebells };
const mk = (focusId: string, extra: Partial<PlanBlock> = {}, schedule: AppState["schedule"] = { Di: "g", Mi: "h", Fr: "h", Sa: "r" }) => {
  const b = { id: "b", focusId, label: "", start: "2026-12-14", end: "2027-02-21", load: "medium", travel: false, ...extra } as PlanBlock;
  return { b, st: { ...emptyState(), equipment: [g, h, r], schedule, plan: [b] } as AppState };
};
const blocks = (f: Focus): Block[] => Object.values(f.roles).flatMap((x) => x.blocks);
const fahrt = (x: Block) => x.type === "beast" && !!x.cardioKeep;
const sharpen = (x: Block, v: string) => x.type === "module" && x.module === "sharpen" && x.variant === v;
const done = (role: string, date: string, plan: object, pid = "g"): Session => ({ id: `b:2:${role}`, date, blockId: "b", focusId: "kensei", week: 2, role, profileId: pid, entries: {}, drills: {}, done: true, plan }) as unknown as Session;

describe("Fahrtspiel, Skill und Tempo (2.0.1)", () => {
  it("Schwerpunkt Ausdauer ruht in Wochen mit Fahrtspiel, der zweite Schwerpunkt bleibt", () => {
    const { st, b } = mk("kensei", { sharpen: "aerob", sharpenS2: "off" } as never), f = focusFor(st, b, 2)!;
    expect(blocks(f).filter(fahrt)).toHaveLength(1);
    expect(blocks(f).some((x) => sharpen(x, "aerob"))).toBe(false);
    const two = mk("kensei", { sharpen: "aerob", sharpenS2: "skill" } as never), t = focusFor(two.st, two.b, 2)!;
    expect(blocks(t).some((x) => sharpen(x, "aerob"))).toBe(false);
    expect(blocks(t).some((x) => x.type === "module" && x.module === "sharpen" && !!x.deep)).toBe(true);
  });
  it("Skill am Tag des Fahrtspiels kurz, an den übrigen Tagen voll; Skill-Orden behalten ihn", () => {
    for (const o of FOCI) {
      const { st, b } = mk(o.id), f = focusFor(st, b, 2)!;
      for (const x of Object.values(f.roles)) for (const s of x.blocks) if (s.type === "module" && s.module === "sharpen" && s.variant === "skill") expect(!!s.short, o.id).toBe(x.blocks.some(fahrt) && o.goals.primary !== "skill");
    }
  });
  it("Wrist Curl darf neben Rudern, nie neben Klimmzug, Hängen oder Kreuzheben", () => {
    for (const o of FOCI) {
      const w = mk(o.id);
      for (const x of blocks(focusFor(w.st, w.b, 2)!)) if (x.type === "superset" && x.slots.every((s) => s.why?.some((y) => y.startsWith("Als Superset, um")))) {
        const n = x.slots.map((s) => s.name), i = n.findIndex((y) => /wrist curl/i.test(y));
        if (i >= 0) { expect(n[1 - i]).not.toMatch(/pull-up|chin-up|hanging|deadlift|carry|hammer/i); if (/row/i.test(n[1 - i])) expect(patternOf(n[1 - i])).toBe("pull_h"); }
      }
    }
  });
  it("Kensei (Friedrich, 23.12.2026): Paare wie vorgegeben, Wrist Curl fest am Beintag, Rear Delt Fly am Ganzkörpertag", () => {
    const has = (rk: string) => FOCUS_BY_ID.kensei.roles[rk].blocks.map((q) => blockSlots(q).map((s) => s.name).join("+"));
    expect(has("ziehen")).toContain("Ring Row+DB Hammer Curl");
    expect(has("ganzkoerper")).toContain("Ring Fly+DB Rear Delt Fly");
    for (const sch of [undefined, { Mo: "g", Di: "g", Do: "h", Fr: "g" }, { Mo: "h", Di: "h", Do: "h", Sa: "h" }] as (AppState["schedule"] | undefined)[]) for (const w of [1, 2, 3]) {
      const { st, b } = mk("kensei", {}, sch), f = focusFor(st, b, w)!, ids = (rk: string) => f.roles[rk].blocks.flatMap(blockSlots).map((s) => s.id);
      expect(ids("beine_rumpf")).toContain("ke-z-5");
      expect(ids("ganzkoerper")).toEqual(expect.arrayContaining(["ke-g-3", "ke-z-4"]));
    }
  });
  it("Update mitten in der Woche: Erledigtes aus einem älteren Stand steht fest, keine Kraftübung geht verloren", () => {
    const { st, b } = mk("kensei"), k = FOCUS_BY_ID.kensei;
    st.sessions = [done("druecken", "2026-12-22", { ...k.roles.druecken, even: true }), done("beine_rumpf", "2026-12-23", { ...k.roles.beine_rumpf, even: true }, "h")];
    const f = focusFor(st, b, 2)!, ids = dayRoleMap(st, b, f, 2).flatMap((d) => f.roles[d.role].blocks).flatMap(blockSlots).map((s) => s.id);
    for (const rk of ["ziehen", "ganzkoerper"]) for (const s of k.roles[rk].blocks.flatMap(blockSlots)) expect(ids.filter((x) => x === s.id), s.name).toHaveLength(1);
    expect(Object.values(f.roles).filter((x) => x.even === WEEK_RULES).length).toBeGreaterThan(0);
  });
  it("dein Tempo gilt mit dem Stand vom Wochenbeginn: Eine Einheit ändert die laufende Woche nicht", () => {
    const { st, b } = mk("kensei");
    const sets = (day: string, k: number) => Array.from({ length: 12 }, (_, i) => ({ done: true, reps: 10, doneAt: new Date(Date.parse(`${day}T10:00:00Z`) + i * 155_000 * k).toISOString() }));
    const log = (day: string, k: number) => ({ id: day, date: day, blockId: "x", focusId: "kensei", week: 1, role: "ziehen", profileId: "h", drills: {}, done: true, entries: { a: { key: "a", slotId: "ke-z-1", name: "Pull-Up", prog: "reps", sets: sets(day, k) } } }) as unknown as Session;
    const old = { ...st, sessions: [log("2026-12-15", 1.4)] }, now = { ...old, sessions: [...old.sessions, log("2026-12-22", 2.5)] };
    expect(paceBefore(old, "2026-12-21").cycle("bodyweight")).toBeCloseTo(1.4, 1);
    expect(paceBefore(now, "2026-12-21").cycle("bodyweight")).toBeCloseTo(1.4, 1);
    expect(focusFor(now, b, 2)!.roles).toEqual(focusFor(old, b, 2)!.roles);
  });
  it("Übernehmen mitten in der Woche: Erledigtes steht fest, auch aus derselben Rechnung (2.0.2)", () => {
    const { st, b } = mk("kensei"), k = FOCUS_BY_ID.kensei, today = "2026-12-23";
    const old = JSON.parse(JSON.stringify(k)) as Focus;
    // Alte Fassung: Leg Raises noch am Zugtag
    const hlr = old.roles.ganzkoerper.blocks.flatMap(blockSlots).find((s) => s.id === "ke-z-2b")!;
    old.roles.ganzkoerper.blocks = old.roles.ganzkoerper.blocks.map((x) => (x.type === "superset" && x.slots.some((s) => s.id === "ke-z-2b") ? { type: "single" as const, slot: { ...x.slots[0], rest: 120 } } : x));
    old.roles.ziehen.blocks.splice(3, 0, { type: "single", slot: { ...hlr, rest: 75 } });
    const fz = { ...b, frozen: { at: "2026-12-14", foci: { kensei: old } } } as PlanBlock;
    const before = { ...st, plan: [fz] }, f0 = focusFor(before, fz, 2)!;
    const sessions = [done("druecken", "2026-12-22", f0.roles.druecken), done("beine_rumpf", today, f0.roles.beine_rumpf, "h")];
    const nb = refreeze(fz, today, { sessions });
    expect(nb.frozen!.before).toEqual(sessions.map((s) => s.id));
    const f = focusFor({ ...st, sessions, plan: [nb] }, nb, 2)!, day = (rk: string) => f.roles[rk].blocks.flatMap(blockSlots).map((s) => s.id);
    for (const rk of ["ziehen", "ganzkoerper"]) for (const s of k.roles[rk].blocks.flatMap(blockSlots)) expect([...day("druecken"), ...day("beine_rumpf"), ...day("ziehen"), ...day("ganzkoerper")], s.name).toContain(s.id);
    expect(day("ziehen")).not.toContain("ke-z-2b");
  });
  it("Kensei: Leg Raises am Ganzkörpertag im Superset mit dem Romanian Deadlift (Friedrich, 23.12.2026)", () => {
    const x = FOCUS_BY_ID.kensei.roles.ganzkoerper.blocks.find((q) => blockSlots(q).some((s) => s.name === "Hanging Leg Raise"))!;
    expect(blockSlots(x).map((s) => s.name)).toEqual(["BB Romanian Deadlift", "Hanging Leg Raise"]);
    expect(FOCUS_BY_ID.kensei.roles.ziehen.blocks.flatMap(blockSlots).some((s) => s.name === "Hanging Leg Raise")).toBe(false);
  });
});
