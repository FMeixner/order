/* 2.8 (Friedrich 27.12.2026): fremder Plan als Phase und Restzeit fester Einheiten auffüllen */
import { describe, expect, it } from "vitest";
import { emptyState, EQUIPMENT_PRESETS } from "../store";
import { WEEKDAYS, type AppState, type AxisId, type ExternalPlan, type OwnUnit, type PlanBlock, type Session, type Weekday } from "../types";
import { collectItems } from "../ui/session/items";
import type { SessionCtx } from "../ui/session/ctx";
import { roleAxes } from "./axes";
import { FILL_MAX, fillUnits, freelanceFocus, FREELANCER, unitMinutes } from "./freelance";
import { blockFocus, blockName, dayRoleMap, freezePlan } from "./plan";
import { weeklyVolume } from "./volume";
import { focusFor } from "./weekplan";
import { yearNet } from "./yearnet";

const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
const SCH = { Mo: "g", Di: "g", Do: "g", Fr: "g" } as AppState["schedule"];
const ext: ExternalPlan = { name: "Zwölf Wochen Athletik", minutes: 45, axes: { muskel: 44, kraft: 23, kondition: 22, skill: 5 } };
const make = (own: Partial<NonNullable<PlanBlock["own"]>>, sch = SCH, x: Partial<PlanBlock> = {}) => {
  const days = WEEKDAYS.filter((d) => sch[d]) as Weekday[];
  const b = { id: "b", focusId: FREELANCER, label: "", start: "2027-01-04", end: "2027-03-28", load: "medium", travel: false, own: { units: [], goals: ["muskel"] as AxisId[], days, ...own }, ...x } as PlanBlock;
  return { b, st: { ...emptyState(), equipment: [g], schedule: sch, plan: [b] } as AppState };
};
const ctxOf = (st: AppState, b: PlanBlock, role: string): SessionCtx => ({ state: st, update: () => undefined, block: b, focus: focusFor(st, b, 1)!, week: 1, roleKey: role, profile: g, date: "2027-01-05", reduced: false } as unknown as SessionCtx);

describe("Fremder Plan", () => {
  it("jeder Trainingstag ist eine Einheit, nichts kommt dazu: jede Tageszahl, hohe Last, Entlastung, Kurz", () => {
    const all: Weekday[] = [...WEEKDAYS];
    for (let n = 1; n <= 7; n++) for (const load of ["medium", "high"] as const) {
      const { st, b } = make({ external: ext }, Object.fromEntries(all.slice(0, n).map((d) => [d, "g"])) as AppState["schedule"], { load });
      for (const s of [st, { ...st, deload: { "b:1": "ja" } } as unknown as AppState, { ...st, dayAdj: { "b:1:plan_1": { short: true } } } as AppState]) {
        const f = focusFor(s, b, 1)!, map = dayRoleMap(s, b, f, 1);
        expect(map.map((d) => d.role)).toEqual(all.slice(0, n).map((_d, i) => `plan_${i + 1}`));
        for (const d of map) expect(f.roles[d.role].blocks).toEqual(blockFocus(b)!.roles[d.role].blocks);
      }
    }
  });
  it("trägt seinen Namen und bleibt auch eingefroren gleich", () => {
    const { st, b } = make({ external: ext });
    const p = freezePlan(st.plan, "2027-01-06", st)?.[0] ?? b;
    expect(blockName(p)).toBe(ext.name);
    expect(blockFocus(p)!.name).toBe(ext.name);
    expect(collectItems(ctxOf({ ...st, plan: [p] }, p, "plan_1"))).toHaveLength(1);
  });
  it("Achsen folgen den Anteilen, das Jahresnetz wächst je Haken, Sätze entstehen keine", () => {
    const { st, b } = make({ external: ext }), f = focusFor(st, b, 1)!;
    const ax = roleAxes(f.roles.plan_1);
    expect(ax.muskel).toBeCloseTo((45 * 44) / 94); expect(ax.kondition).toBeCloseTo((45 * 22) / 94); expect(ax.ausdauer).toBe(0);
    const ses = ["plan_1", "plan_2"].map((role, i) => ({ id: `b:1:${role}`, date: `2027-01-0${4 + i}`, blockId: "b", focusId: FREELANCER, week: 1, role, profileId: "g", drills: {}, entries: {}, done: true, plan: f.roles[role] }) as Session);
    const s = { ...st, sessions: ses }, net = yearNet(s, "2027-01-06");
    expect(net.trainedWeeks).toBeCloseTo(0.5);
    expect(net.trained.muskel).toBeCloseTo((0.5 * 44) / 94);
    expect(net.planWeeks).toBeCloseTo(12);
    expect(net.rings[0].name).toBe(ext.name);
    expect(weeklyVolume(s, "2027-01-06")[0].sets).toEqual({});
  });
  it("nachträglich abhaken: Dienstag, Freitag und Sonntag abgehakt lassen die anderen Tage offen", () => {
    const { st, b } = make({ external: ext });
    for (const date of ["2027-01-05", "2027-01-08", "2027-01-10"]) {
      const s = { ...st, sessions: [{ id: "b:1:plan_2", date, blockId: "b", focusId: FREELANCER, week: 1, role: "plan_2", profileId: "g", drills: {}, entries: {}, done: true, plan: blockFocus(b)!.roles.plan_2 } as Session] };
      const f = focusFor(s, b, 1)!, map = dayRoleMap(s, b, f, 1);
      expect(map.map((d) => `${d.day} ${d.role}`)).toEqual(["Mo plan_1", "Di plan_2", "Do plan_3", "Fr plan_4"]);
      expect(map.every((d) => f.roles[d.role].blocks.length === 1 && !f.roles[d.role].skipped)).toBe(true);
    }
  });
});

describe("Restzeit auffüllen", () => {
  const pt = (x: Partial<OwnUnit> = {}): OwnUnit => ({ id: "pt", name: "Personal Training", day: "Di", kind: "training", prep: true, items: [{ id: "a", name: "BB Back Squat", sets: 4, reps: "5", rest: 150 }, { id: "b", name: "BB Romanian Deadlift", sets: 3, reps: "8-10", rest: 90 }], ...x });
  it("ohne Häkchen bleibt alles, wie es war", () => {
    expect(fillUnits({ units: [pt()], goals: ["muskel"], days: ["Di"] })).toEqual({});
    expect(freelanceFocus({ units: [pt()], goals: ["muskel"], days: ["Di"] }).roles.fest_pt.blocks).toHaveLength(2);
  });
  it("höchstens zwei Übungen, nie über die Zeit, Eingetragenes zuerst und unverändert", () => {
    for (const fill of [20, 30, 35, 40, 45, 60, 90]) for (const goals of [["muskel"], ["kraft"], ["kondition"], ["ausdauer", "muskel"]] as AxisId[][]) {
      const u = pt({ fill }), r = freelanceFocus({ units: [u], goals, days: ["Di"] }).roles.fest_pt, bare = freelanceFocus({ units: [pt()], goals, days: ["Di"] }).roles.fest_pt;
      expect(r.blocks.slice(0, 2)).toEqual(bare.blocks);
      expect(r.blocks.length).toBeLessThanOrEqual(2 + FILL_MAX);
      expect(r.minutes).toBeLessThanOrEqual(Math.max(fill, unitMinutes(u)));
      if (fill >= 60) expect(r.blocks).toHaveLength(4);
    }
  });
  it("ergänzt, was fehlt: nach Beinen Oberkörper, kein Muster doppelt", () => {
    const add = fillUnits({ units: [pt({ fill: 60 })], goals: ["muskel"], days: ["Di"] }).pt;
    expect(add.every((s) => ["press_flat", "row", "press_vertical", "pull_vertical", "lateral_raise", "rear_delt", "biceps", "triceps", "fly"].includes(s.pool!))).toBe(true);
    expect(new Set(add.map((s) => s.pool)).size).toBe(add.length);
  });
  it("funktioniert, wenn alle Tage belegt sind, und überlebt die Wochenrechnung", () => {
    const units = (["Mo", "Di", "Do", "Fr"] as Weekday[]).map((day, i) => pt({ id: `u${i}`, day, fill: 60 }));
    const { st, b } = make({ units });
    const soll = blockFocus(b)!.roles;
    for (const load of ["medium", "high"] as const) for (const w of [1, 4]) {
      const f = focusFor(st, { ...b, load }, w)!;
      for (const u of units) expect(f.roles[`fest_${u.id}`].blocks).toEqual(soll[`fest_${u.id}`].blocks);
    }
    const names = collectItems(ctxOf(st, b, "fest_u0")).flatMap((it) => it.resolved.map((r) => r.name));
    expect(names.slice(0, 2)).toEqual(["BB Back Squat", "BB Romanian Deadlift"]);
    expect(names.length).toBeGreaterThan(2);
  });
  it("freie Tage rechnen das Ergänzte mit, Sporttermine und fremde Pläne füllt die App nie", () => {
    const legs = freelanceFocus({ units: [pt({ fill: 60 })], goals: ["muskel"], days: ["Di", "Do"] });
    expect(legs.byDays![2].every((k) => legs.roles[k].blocks.length > 0)).toBe(true);
    expect(fillUnits({ units: [{ id: "s", name: "Fußball", day: "Do", kind: "sport", items: [], minutes: 30, fill: 90 }], goals: ["muskel"], days: ["Do"] })).toEqual({});
    expect(Object.values(freelanceFocus({ units: [pt({ fill: 90 })], goals: ["muskel"], days: ["Di"], external: ext }).roles).every((r) => r.blocks.length === 1)).toBe(true);
  });
});
