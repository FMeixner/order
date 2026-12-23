/* 2.5 (Friedrich 23.12.2026): Freelancer — feste Einheiten bleiben unangetastet, die App füllt die freien Tage aus den Pools */
import { describe, expect, it } from "vitest";
import { emptyState, EQUIPMENT_PRESETS, migrate } from "../store";
import { WEEKDAYS, type AppState, type AxisId, type OwnPlan, type OwnUnit, type PlanBlock, type Session, type Weekday } from "../types";
import { collectItems } from "../ui/session/items";
import type { SessionCtx } from "../ui/session/ctx";
import { advance, suggest } from "./progression";
import { cardioMinutes } from "./cardiokeep";
import { estimateRole } from "./duration";
import { FREE_GOALS, freelanceFocus, FREELANCER, syncOwn, unitKey, withOwn } from "./freelance";
import { musclesOf } from "./muscles";
import { registerOwn } from "./own";
import { blockFocus, dayRoleMap, freezePlan, roleDrills, trainingDays } from "./plan";
import { candidateOrders } from "./yearnet";
import { rankFor } from "./sequence";
import { resolveSlot } from "./resolve";
import { focusFor } from "./weekplan";

const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" }, h = { ...EQUIPMENT_PRESETS[1].make(), id: "h" };
registerOwn({ "Fußball": { equip: "none", muscles: { Quadrizeps: 1, Beinbeuger: 1, Waden: 1 }, sport: 3 }, "Belt Squat": { equip: "machine", muscles: { Quadrizeps: 1, "Gesäß": 0.5 } } });
const pt: OwnUnit = { id: "pt", name: "Personal Training", day: "Di", kind: "training", prep: true, items: [
  { id: "a", name: "BB Back Squat", sets: 5, reps: "5", rest: 180 }, { id: "b", name: "Belt Squat", sets: 3, reps: "10-12" }, { id: "c", name: "Side Plank", sets: 3, hold: 40 }] };
const ball: OwnUnit = { id: "ball", name: "Fußball", day: "Do", kind: "sport", items: [], minutes: 90, effort: 3, prep: false };
const SCH = { Mo: "g", Di: "g", Do: "h", Fr: "g" } as AppState["schedule"];
const make = (units: OwnUnit[], goals: AxisId[], sch = SCH, x: Partial<PlanBlock> = {}) => {
  const days = WEEKDAYS.filter((d) => sch[d]) as Weekday[];
  const b = { id: "b", focusId: FREELANCER, label: "", start: "2027-01-04", end: "2027-03-28", load: "medium", travel: false, own: { units, goals, days }, ...x } as PlanBlock;
  return { b, st: { ...emptyState(), equipment: [g, h], schedule: sch, plan: [b] } as AppState };
};
const names = (r: { blocks: import("../types").Block[] }) => r.blocks.flatMap((x) => (x.type === "single" ? [x.slot.name] : x.type === "superset" ? x.slots.map((s) => s.name) : []));
const ctxOf = (st: AppState, b: PlanBlock, role: string, week = 1): SessionCtx => ({ state: st, update: () => undefined, block: b, focus: focusFor(st, b, week)!, week, roleKey: role, profile: g, date: "2027-01-05", reduced: false });

describe("Freelancer: feste Einheiten", () => {
  it("liegen an ihrem Tag, auch wenn der Wochenplan sich ändert", () => {
    for (const sch of [SCH, { Mo: "g", Di: "g", Do: "g" }, { Di: "g", Do: "g" }, { Mo: "g", Di: "g", Mi: "g", Do: "g", Sa: "g" }] as AppState["schedule"][]) {
      const { st, b } = make([pt, ball], ["muskel"], sch), f = focusFor(st, b, 1)!, map = dayRoleMap(st, b, f, 1);
      expect(map).toHaveLength(trainingDays(st, b).length);
      expect(map.find((d) => d.day === "Di")?.role).toBe("fest_pt");
      expect(map.find((d) => d.day === "Do")?.role).toBe("fest_ball");
    }
  });
  it("bleiben genau so stehen: hohe Last, Kurz, Entlastung, Sockel und Ausgleich ändern nichts", () => {
    for (const x of [{}, { load: "high" as const }]) for (const goals of [["muskel"], ["kraft", "ausdauer"], ["skill"]] as AxisId[][]) {
      const { st, b } = make([pt, ball], goals, SCH, x);
      const soll = freelanceFocus(b.own!).roles;
      for (const s of [st, { ...st, dayAdj: { "b:2:fest_pt": { short: true } } } as AppState, { ...st, deload: { "b:2": "ja" } } as unknown as AppState]) for (const w of [1, 2, 5]) {
        const f = focusFor(s, b, w)!;
        for (const k of ["fest_pt", "fest_ball"]) expect(f.roles[k].blocks).toEqual(soll[k].blocks);
      }
    }
  });
  it("in der Einheit steht genau das Eingetragene, ohne Ersatz und ohne Messpunkt, auch wo das Gerät fehlt", () => {
    const { st, b } = make([pt, ball], ["muskel"]);
    const items = collectItems({ ...ctxOf(st, b, "fest_pt"), profile: h });
    expect(items.map((it) => it.resolved.map((r) => [r.name, r.sets]))).toEqual([[["BB Back Squat", 5]], [["Belt Squat", 3]], [["Side Plank", 3]]]);
    expect(items.some((it) => it.mess || it.rft)).toBe(false);
    expect(collectItems(ctxOf(st, b, "fest_ball"))[0].resolved[0]).toMatchObject({ name: "Fußball", kind: "timer", minutes: 90 });
  });
  it("fällt der Termin aus, wandern seine Übungen nirgendwohin", () => {
    const { st, b } = make([pt], ["muskel"]);
    const f = focusFor({ ...st, dayAdj: { "b:1:fest_pt": { skip: true } } } as AppState, b, 1)!;
    expect(f.roles.fest_pt.skipped).toBeTruthy();
    for (const d of dayRoleMap(st, b, f, 1)) if (d.role !== "fest_pt") expect(names(f.roles[d.role])).not.toContain("Belt Squat");
  });
  it("ohne Steigerung: Vorgabe bleibt, Gewicht vom letzten Mal; auf Wunsch normale Progression", () => {
    const slot = (progress?: true) => { const x = freelanceFocus({ units: [{ ...pt, items: [{ ...pt.items[0], reps: "8", progress }] }], goals: ["muskel"], days: ["Di"] }).roles.fest_pt.blocks[0]; return x.type === "single" ? resolveSlot(x.slot, g)! : null!; };
    const done = (r: ReturnType<typeof slot>) => ({ key: r.key, slotId: r.slotId, name: r.name, prog: r.prog, stage: 0, feedback: "sehrleicht", sets: Array.from({ length: 5 }, () => ({ done: true, reps: 8, weight: 60 })) }) as never;
    const a = slot(), sa = advance(a, undefined, done(a), g, "2027-01-05");
    expect(suggest(a, sa, 2, g)).toMatchObject({ weight: 60, targetReps: 8, repsLabel: "8" });
    const p = slot(true), sp = advance(p, undefined, done(p), g, "2027-01-05");
    expect(suggest(p, sp, 2, g).weight).toBeGreaterThan(60);
  });
  it("Warm-up und Cool-down nur, wenn gewünscht", () => {
    const f = freelanceFocus(make([pt, ball], ["muskel"]).b.own!), u = emptyState().user;
    expect(roleDrills(f.roles.fest_pt, "wu", g, u, 1).length).toBeGreaterThan(0);
    expect(roleDrills(f.roles.fest_pt, "cd", g, u, 1).length).toBeGreaterThan(0);
    expect(roleDrills(f.roles.fest_ball, "wu", g, u, 1)).toEqual([]);
    expect(roleDrills(f.roles.fest_ball, "cd", g, u, 1)).toEqual([]);
  });
  it("ein erledigter freier Tag schiebt die feste Einheit nicht weiter", () => {
    const { st, b } = make([ball], ["muskel"]), f = focusFor(st, b, 1)!, first = dayRoleMap(st, b, f, 1)[0].role;
    const s = { ...st, sessions: [{ id: `b:1:${first}`, date: "2027-01-05", blockId: "b", focusId: FREELANCER, week: 1, role: first, profileId: "g", drills: {}, done: true, entries: {} } as Session] };
    expect(dayRoleMap(s, b, focusFor(s, b, 1)!, 1).find((d) => d.day === "Do")?.role).toBe("fest_ball");
  });
});

describe("Freelancer: freie Tage", () => {
  const free = (st: AppState, b: PlanBlock, w = 1) => { const f = focusFor(st, b, w)!; return dayRoleMap(st, b, f, w).filter((d) => !f.roles[d.role].own).map((d) => ({ ...d, r: f.roles[d.role] })); };
  it("jedes Ziel, jede Tageszahl: nie leer, höchstens 75 Minuten", () => {
    const pairs: AxisId[][] = [...FREE_GOALS.map((x) => [x.id]), ["muskel", "kraft"], ["ausdauer", "muskel"], ["kraft", "schnellkraft"], ["skill", "beweglichkeit"], ["kondition", "ausdauer"]];
    for (const units of [[], [pt], [pt, ball]]) for (const goals of pairs) for (const sch of [{ Mo: "g", Di: "g", Do: "h" }, SCH, { Mo: "g", Di: "g", Mi: "h", Do: "g", Sa: "g" }] as AppState["schedule"][]) {
      const { st, b } = make(units, goals, sch);
      for (const w of [1, 2]) for (const d of free(st, b, w)) {
        const tag = `${units.length} fest, ${goals.join("+")}, ${Object.keys(sch).length} Tage, ${d.day}`;
        expect(d.r.blocks.length, tag).toBeGreaterThan(1);
        expect(estimateRole(d.r, d.profileId === "g" ? g : h, st.user, w).total, tag).toBeLessThanOrEqual(75.5);
      }
    }
  });
  it("was die festen Tage trainieren, kommt an den freien seltener", () => {
    const quads = (units: OwnUnit[]) => { const f = freelanceFocus({ units, goals: ["muskel"], days: ["Mo", "Di", "Do", "Fr"] }); return f.byDays![4].filter((k) => !f.roles[k].own).flatMap((k) => f.roles[k].blocks).reduce((t, x) => t + (x.type === "single" ? (musclesOf(x.slot.name).Quadrizeps ?? 0) * (x.slot.sets ?? 0) : 0), 0); };
    const leer = { ...pt, items: [{ id: "a", name: "DB Biceps Curl", sets: 3, reps: "10" }] };
    expect(quads([pt])).toBeLessThan(quads([leer]));
  });
  it("Sport mit Ausdauer deckt das Fahrtspiel ab", () => {
    expect(cardioMinutes(freelanceFocus(make([ball], ["muskel"]).b.own!).roles.fest_ball)).toBeGreaterThanOrEqual(30);
    const { st, b } = make([ball], ["muskel"]);
    expect(free(st, b).some((d) => d.r.blocks.some((x) => x.type === "beast" && x.cardioKeep))).toBe(false);
  });
  it("Übungen der festen Tage führen an den freien nicht noch einmal", () => {
    const f = freelanceFocus(make([pt], ["muskel"]).b.own!);
    for (const k of f.byDays![4]) if (!f.roles[k].own) expect(names(f.roles[k])).not.toContain("BB Back Squat");
  });
  it("Pools bekommen eine Rangliste; neue Angaben bilden sie neu", () => {
    const { st, b } = make([pt], ["muskel"]), [r] = freezePlan([b], "2027-01-06", st)!;
    expect(Object.keys(r.fill!).length).toBeGreaterThan(4);
    expect(blockFocus(r)!.roles[unitKey(pt)]).toBeTruthy();
    const own: OwnPlan = { ...b.own!, goals: ["kraft"] }, next = withOwn(r, own, st);
    expect(blockFocus(next)!.goals.primary).toBe("strength");
    expect(syncOwn([next], () => ["Mo", "Di", "Sa"], "2027-01-06", st)![0].own!.days).toEqual(["Mo", "Di", "Sa"]);
    expect(syncOwn([next], () => own.days, "2027-01-06", st)).toBeNull();
  });
});

describe("Freelancer: Rest der App", () => {
  it("wird nie vorgeschlagen, bleibt aber wählbar", () => {
    const { st, b } = make([], ["muskel"], SCH, { focusId: "knight" });
    expect(candidateOrders().some((f) => f.id === FREELANCER)).toBe(false);
    expect(rankFor(st.plan, b.id, "allround").some((x) => x.f.id === FREELANCER)).toBe(false);
  });
  it("eigene Übungen überstehen Speichern und Laden, der Katalog gewinnt", () => {
    const s = migrate(JSON.parse(JSON.stringify({ ...emptyState(), ownExercises: { "Handball": { equip: "none", muscles: { Schultern: 1 }, sport: 2 }, "Pull-Up": { equip: "none", muscles: { Waden: 1 } } } })));
    expect(s.ownExercises!.Handball.muscles).toEqual({ Schultern: 1 });
    expect(musclesOf("Handball")).toEqual({ Schultern: 1 });
    expect(musclesOf("Pull-Up").Waden).toBeUndefined();
  });
  it("ohne Einrichtung läuft der schlichte Ganzkörperplan", () => {
    const { st, b } = make([], ["muskel"], SCH, { own: undefined });
    expect(focusFor(st, b, 1)!.roles.tag_a.blocks.length).toBeGreaterThan(3);
  });
});
