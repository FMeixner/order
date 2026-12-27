/* 2.9 (Friedrich 27.12.2026): Freelancer als Interview — Quellen von außen in drei Stufen, Auffüllen, Ausgleichen; ersetzt den fremden Plan aus 2.8 */
import { describe, expect, it } from "vitest";
import { emptyState, EQUIPMENT_PRESETS, migrate } from "../store";
import { WEEKDAYS, type AppState, type AxisId, type OwnUnit, type PlanBlock, type Session, type Weekday } from "../types";
import { collectItems } from "../ui/session/items";
import type { SessionCtx } from "../ui/session/ctx";
import { roleAxes } from "./axes";
import { estimateRole } from "./duration";
import { balanceGoals, FILL_MAX, fillUnits, fixedSets, FREE_GOALS, freelanceFocus, FREELANCER, sourcesOf, unitMinutes, unitsOf, type Source } from "./freelance";
import { startSets } from "./ladder";
import { blockFocus, blockName, dayRoleMap, freezePlan, weekOverflow } from "./plan";
import { weeklyVolume } from "./volume";
import { focusFor } from "./weekplan";
import { yearNet } from "./yearnet";

const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" }, h0 = EQUIPMENT_PRESETS[1].make(), h = { ...h0, id: "h", has: { ...h0.has, sword: true } };
const SCH = { Mo: "g", Di: "g", Do: "g", Fr: "g" } as AppState["schedule"], SCH5 = { ...SCH, Sa: "h" } as AppState["schedule"];
const FULL = { Brust: 1, Rücken: 1, Schultern: 1, Quadrizeps: 1, Beinbeuger: 1, Gesäß: 1, Rumpf: 1, Bizeps: 0.5, Trizeps: 0.5, Waden: 0.5 };
const src = (x: Partial<Source> = {}): Source => ({ id: "k", name: "Zwölf Wochen Athletik", days: ["Mo", "Di", "Do", "Fr"], detail: "grob", minutes: 45, effort: 2, axes: { muskel: 3, kraft: 1, kondition: 1 }, muscles: FULL, items: {}, prep: true, ids: {}, ...x });
const make = (units: OwnUnit[], goals: AxisId[] = ["muskel"], sch = SCH, x: Partial<PlanBlock> = {}) => {
  const days = WEEKDAYS.filter((d) => sch[d]) as Weekday[];
  const b = { id: "b", focusId: FREELANCER, label: "", start: "2027-01-04", end: "2027-03-28", load: "medium", travel: false, own: { units, goals, days }, ...x } as PlanBlock;
  return { b, st: { ...emptyState(), equipment: [g, h], schedule: sch, plan: [b] } as AppState };
};
const ctxOf = (st: AppState, b: PlanBlock, role: string): SessionCtx => ({ state: st, update: () => undefined, block: b, focus: focusFor(st, b, 1)!, week: 1, roleKey: role, profile: g, date: "2027-01-05", reduced: false } as unknown as SessionCtx);
const done = (b: PlanBlock, role: string, date: string, week = 1) => ({ id: `b:${week}:${role}`, date, blockId: "b", focusId: FREELANCER, week, role, profileId: "g", drills: {}, entries: {}, done: true, plan: blockFocus(b)!.roles[role] }) as Session;
const items = [{ id: "a", name: "BB Back Squat", sets: 4, reps: "5", rest: 150 }, { id: "b", name: "BB Romanian Deadlift", sets: 3, reps: "8-10", rest: 90 }];
const pt = (x: Partial<OwnUnit> = {}): OwnUnit => ({ id: "pt", name: "Personal Training", day: "Di", kind: "training", prep: true, items, ...x });

describe("Quellen", () => {
  it("hin und zurück bleibt alles gleich, auch die Kennungen", () => {
    for (const s of [src(), src({ fill: 60 }), src({ detail: "haken", items: { Mo: items, Di: items, Do: items, Fr: items } }), src({ detail: "log", prep: false, items: { Mo: items, Di: items, Do: items, Fr: items } })]) {
      const units = unitsOf([s]);
      expect(unitsOf(sourcesOf(units))).toEqual(units);
    }
  });
  it("ein Tag weniger oder mehr lässt die übrigen Einheiten in Ruhe", () => {
    const [s] = sourcesOf(unitsOf([src()])), fewer = unitsOf([{ ...s, days: ["Mo", "Do", "Fr"] }]), more = unitsOf([{ ...s, days: [...s.days, "So"] }]);
    expect(fewer.map((u) => u.id)).toEqual(["k-Mo", "k-Do", "k-Fr"]);
    expect(more.map((u) => u.id)).toEqual(["k-Mo", "k-Di", "k-Do", "k-Fr", "k-So"]);
  });
  it("Einheiten aus 2.5 ohne Quelle lassen sich weiter öffnen", () => {
    const ball: OwnUnit = { id: "ball", name: "Fußball", day: "Do", kind: "sport", items: [], minutes: 90, effort: 3, prep: false };
    expect(sourcesOf([pt(), ball]).map((s) => [s.name, s.detail, s.days])).toEqual([["Personal Training", "log", ["Di"]], ["Fußball", "grob", ["Do"]]]);
  });
});

describe("Grob: nur abhaken", () => {
  it("jeder Tag ist eine Einheit, nichts kommt dazu: jede Tageszahl, hohe Last, Entlastung, Kurz", () => {
    for (let n = 1; n <= 7; n++) for (const load of ["medium", "high"] as const) {
      const days = WEEKDAYS.slice(0, n) as Weekday[], { st, b } = make(unitsOf([src({ days })]), ["muskel"], Object.fromEntries(days.map((d) => [d, "g"])) as AppState["schedule"], { load });
      for (const s of [st, { ...st, deload: { "b:1": "ja" } } as unknown as AppState, { ...st, dayAdj: { "b:1:fest_k-Mo": { short: true } } } as AppState]) {
        const f = focusFor(s, b, 1)!, map = dayRoleMap(s, b, f, 1);
        expect(map.map((d) => d.role)).toEqual(days.map((d) => `fest_k-${d}`));
        for (const d of map) expect(f.roles[d.role].blocks).toEqual(blockFocus(b)!.roles[d.role].blocks);
      }
    }
  });
  it("prägt eine Quelle die Woche, trägt die Phase ihren Namen, sonst heißt sie Freelancer", () => {
    const { st, b } = make(unitsOf([src()])), p = freezePlan(st.plan, "2027-01-06", st)?.[0] ?? b;
    expect(blockName(p)).toBe("Zwölf Wochen Athletik");
    expect(blockFocus(p)!.name).toBe("Zwölf Wochen Athletik");
    expect(blockFocus(p)!.class!.primary).toBe("muskel");
    expect(blockName(make(unitsOf([src()]), ["skill"], SCH5).b)).toBe("Zwölf Wochen Athletik");
    expect(blockName(make([pt()]).b)).toBe("Freelancer");
  });
  it("das Jahresnetz wächst je Haken, und geschätzte Sätze kommen im Volumen und beim Orden danach an", () => {
    const { st, b } = make(unitsOf([src()])), f = focusFor(st, b, 1)!, ax = roleAxes(f.roles["fest_k-Mo"]);
    expect(ax.muskel).toBeCloseTo(27); expect(ax.kondition).toBeCloseTo(9); expect(ax.ausdauer).toBe(0);
    const s = { ...st, sessions: [done(b, "fest_k-Mo", "2027-01-04"), done(b, "fest_k-Di", "2027-01-05")] }, net = yearNet(s, "2027-01-06");
    expect(net.trainedWeeks).toBeCloseTo(0.5);
    expect(net.trained.muskel).toBeCloseTo(0.3);
    const week = fixedSets(b.own!.units).Brust;
    expect(week).toBeGreaterThan(8); expect(week).toBeLessThan(13);
    expect(weeklyVolume(s, "2027-01-06")[0].sets.Brust).toBeCloseTo(week / 2);
    const all = (["Mo", "Di", "Do", "Fr"] as const).flatMap((d, i) => [1, 2, 3, 4].map((w) => done(b, `fest_k-${d}`, `2027-01-${String(4 + [0, 1, 3, 4][i] + 7 * (w - 1)).padStart(2, "0")}`, w)));
    expect(startSets({ ...st, sessions: all }, "2027-02-01", 1, "Brust")).toBeGreaterThan(startSets({ ...st, sessions: all.map((x) => ({ ...x, plan: undefined })) }, "2027-02-01", 1, "Brust"));
  });
  it("Sport ohne Kraftanteil ergibt keine Sätze", () => {
    expect(fixedSets(unitsOf([src({ axes: { ausdauer: 3, kondition: 1 } })]))).toEqual({});
  });
  it("nachträglich abhaken: Die anderen Tage bleiben offen, egal wann der Haken kommt", () => {
    const { st, b } = make(unitsOf([src()]));
    for (const date of ["2027-01-05", "2027-01-08", "2027-01-10"]) {
      const s = { ...st, sessions: [done(b, "fest_k-Di", date)] }, f = focusFor(s, b, 1)!;
      expect(dayRoleMap(s, b, f, 1).map((d) => `${d.day} ${d.role}`)).toEqual(["Mo fest_k-Mo", "Di fest_k-Di", "Do fest_k-Do", "Fr fest_k-Fr"]);
      expect(weekOverflow(s, b, f, 1)).toEqual([]);
    }
  });
  it("mit offenen Tagen: Orders Einheit rückt weiter, die von außen bleiben stehen", () => {
    const { st, b } = make(unitsOf([src({ days: ["Mo", "Do"] })]), ["muskel"], { Mo: "g", Di: "g", Do: "g", Sa: "g" } as AppState["schedule"]);
    const f = focusFor(st, b, 1)!, free = dayRoleMap(st, b, f, 1).filter((d) => !f.roles[d.role].own).map((d) => d.role);
    const s = { ...st, sessions: [done(b, "fest_k-Do", "2027-01-07"), { ...done(b, free[0], "2027-01-09") }] };
    const map = dayRoleMap(s, b, focusFor(s, b, 1)!, 1);
    expect(map.find((d) => d.day === "Mo")?.role).toBe("fest_k-Mo");
    expect(map.find((d) => d.day === "Do")?.role).toBe("fest_k-Do");
    expect(map.filter((d) => d.role === free[0])).toHaveLength(1);
    expect(new Set(map.map((d) => d.day)).size).toBe(map.length);
  });
});

describe("Mit Übungen, ein Haken", () => {
  it("die Sätze zählen beim Abhaken voll, ohne dass Sätze eingetragen sind", () => {
    const { st, b } = make([pt({ tick: true })]), s = { ...st, sessions: [done(b, "fest_pt", "2027-01-05")] };
    expect(blockFocus(b)!.roles.fest_pt.own).toMatchObject({ tick: true, prep: false });
    expect(weeklyVolume(s, "2027-01-06")[0].sets.Quadrizeps).toBeGreaterThanOrEqual(4);
    expect(weeklyVolume({ ...st, sessions: [done(make([pt()]).b, "fest_pt", "2027-01-05")] }, "2027-01-06")[0].sets).toEqual({});
  });
});

describe("Orders Tage neben der Woche von außen", () => {
  const free = (goals: AxisId[], units = unitsOf([src()]), sch = SCH5) => { const { st, b } = make(units, goals, sch), f = focusFor(st, b, 1)!; return dayRoleMap(st, b, f, 1).filter((d) => !f.roles[d.role].own).map((d) => ({ d, r: f.roles[d.role], min: estimateRole(f.roles[d.role], d.profileId === "h" ? h : g, st.user, 1).total })); };
  const has = (r: ReturnType<typeof free>[number]["r"], m: string) => r.blocks.some((x) => x.type === "module" && x.module === m);
  it("viermal von außen, ein Tag Skill: kurz, mit Skill und Schwert, ohne Krafttraining und Fahrtspiel", () => {
    const [x] = free(["skill"]);
    expect(x.d.day).toBe("Sa");
    expect(has(x.r, "sharpen") && has(x.r, "sword") && has(x.r, "call")).toBe(true);
    expect(x.r.blocks.some((y) => y.type === "beast" || (y.type === "single" && y.slot.pool && y.slot.pool !== "jump"))).toBe(false);
    expect(x.min).toBeLessThanOrEqual(45);
  });
  it("jedes Ziel, jede Tageszahl: nie leer, höchstens 75 Minuten (ein einziger Order-Tag trägt den ganzen Sockel: 78)", () => {
    for (const goals of [...FREE_GOALS.map((x) => [x.id]), ["ausdauer", "skill"], ["muskel", "kraft"]] as AxisId[][]) for (const days of [["Mo"], ["Mo", "Do"], ["Mo", "Di", "Do", "Fr"]] as Weekday[][]) for (const extra of [["Sa"], ["Mi", "Sa"], ["Mi", "Sa", "So"]] as Weekday[][]) {
      const xs = free(goals, unitsOf([src({ days })]), Object.fromEntries([...days, ...extra].map((d) => [d, "g"])) as AppState["schedule"]);
      expect(xs).toHaveLength(extra.length);
      for (const x of xs) { expect(x.r.blocks.length, `${goals} ${days} ${extra}`).toBeGreaterThan(0); expect(x.min, `${goals} ${days} ${extra}`).toBeLessThanOrEqual(extra.length > 1 ? 75.5 : 78); }
    }
  });
  it("der leichte Tag gilt nur unter Orders eigenen Tagen: Zwei Order-Tage teilen sich die Arbeit", () => {
    const xs = free(["muskel", "kraft"], unitsOf([src({ days: ["Mo", "Do"] })]), { Mo: "g", Mi: "g", Do: "g", Sa: "g" } as AppState["schedule"]);
    expect(Math.abs(xs[0].min - xs[1].min)).toBeLessThan(25);
  });
  it("Ausgleichen findet, was fehlt", () => {
    expect(balanceGoals([])).toEqual(["muskel", "kraft"]);
    expect(balanceGoals(unitsOf([src()]))[0]).toBe("ausdauer");
    expect(balanceGoals(unitsOf([src({ axes: { ausdauer: 3, kondition: 1 } })]))).toEqual(["muskel", "kraft"]);
  });
});

describe("Auffüllen", () => {
  it("ohne Angabe bleibt alles, wie es war", () => {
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
  it("auch grobe Einheiten: das Ergänzte steht als Karte da und überlebt die Wochenrechnung", () => {
    const units = unitsOf([src({ axes: { ausdauer: 3 }, muscles: { Quadrizeps: 1, Waden: 1 }, minutes: 30, fill: 60 })]), { st, b } = make(units), soll = blockFocus(b)!.roles;
    for (const load of ["medium", "high"] as const) for (const w of [1, 4]) { const f = focusFor(st, { ...b, load }, w)!; for (const u of units) expect(f.roles[`fest_${u.id}`].blocks).toEqual(soll[`fest_${u.id}`].blocks); }
    const list = collectItems(ctxOf(st, b, "fest_k-Mo"));
    expect(list.length).toBeGreaterThan(1);
    expect(roleAxes(soll["fest_k-Mo"]).ausdauer).toBeCloseTo(30);
    expect(roleAxes(soll["fest_k-Mo"]).muskel).toBeGreaterThan(5);
  });
});

describe("Umzug aus 2.8", () => {
  it("der fremde Plan wird zur Quelle, Haken bleiben an ihrer Einheit", () => {
    const old = { ...emptyState(), equipment: [g], schedule: SCH, plan: [{ id: "b", focusId: FREELANCER, label: "", start: "2027-01-04", end: "2027-03-28", load: "medium", travel: false, own: { units: [], goals: ["muskel"], days: ["Mo", "Di", "Do", "Fr"], external: { name: "Alt", minutes: 45, axes: { muskel: 44, kraft: 23 } } } }],
      sessions: [{ id: "b:1:plan_2", date: "2027-01-05", blockId: "b", focusId: FREELANCER, week: 1, role: "plan_2", profileId: "g", drills: {}, entries: {}, done: true, plan: { name: "Einheit 2", location: "gym", minutes: 45, blocks: [], own: { prep: false, external: true, axes: { muskel: 44 } } } }] };
    const s = migrate(JSON.parse(JSON.stringify(old))), b = s.plan[0], f = focusFor(s, b, 1)!;
    expect(blockName(b)).toBe("Alt");
    expect(dayRoleMap(s, b, f, 1).map((d) => d.role)).toEqual(["plan_1", "plan_2", "plan_3", "plan_4"]);
    expect(s.sessions[0].plan!.own).toEqual({ prep: false, tick: true, axes: { muskel: 44 } });
    expect(migrate(JSON.parse(JSON.stringify(s))).plan[0].own).toEqual(b.own);
    expect(sourcesOf(b.own!.units)[0]).toMatchObject({ name: "Alt", detail: "grob", days: ["Mo", "Di", "Do", "Fr"], minutes: 45 });
  });
});
