/* 2.2 (Friedrich 23.12.2026): leichter zweiter Tag, Schwert in jeder Woche, Päckchen und Last beim Reps for Time, Pause im Kontrastpaar */
import { describe, expect, it } from "vitest";
import { FOCI, EXERCISES } from "../data";
import { emptyState, EQUIPMENT_PRESETS } from "../store";
import type { AppState, PlanBlock, Session } from "../types";
import { contrastRest, estimateRole } from "./duration";
import { dayRoleMap } from "./plan";
import { fixedRft, rftKg, RFT_GROUPS } from "./rft";
import { focusFor } from "./weekplan";

const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" }, h = { ...EQUIPMENT_PRESETS[1].make(), id: "h" };
g.has = { ...g.has, sword: true }; h.has = { ...h.has, sword: true };
const week = (id: string, sch: Record<string, string>, w: number) => {
  const b = { id: "b", focusId: id, label: "", start: "2027-01-04", end: "2027-03-28", load: "medium", travel: false } as PlanBlock;
  const st = { ...emptyState(), equipment: [g, h], schedule: sch, plan: [b] } as unknown as AppState;
  const f = focusFor(st, b, w)!;
  return dayRoleMap(st, b, f, w).map((d) => ({ role: d.role, r: f.roles[d.role], min: estimateRole(f.roles[d.role], d.profileId === "g" ? g : h, st.user, w).total }));
};
const WEEKS: Record<string, string>[] = [{ Mo: "g", Di: "g", Do: "h", Fr: "g" }, { Mo: "g", Di: "h", Do: "g", Sa: "h" }];

describe("Leichter Tag und Schwert (2.2)", () => {
  for (const f of FOCI) it(`${f.id}: Tag 2 ohne Fahrtspiel und Bestie, kein Tag über 70 Minuten, einmal Schwert`, () => {
    for (const sch of WEEKS) for (const w of [1, 2, 3]) {
      const ds = week(f.id, sch, w), tag = `${f.id} W${w}`;
      expect(ds, tag).toHaveLength(4);
      expect(ds[1].r.blocks.filter((b) => b.type === "beast"), tag).toHaveLength(0);
      for (const d of ds) expect(d.min, `${tag} ${d.role}`).toBeLessThanOrEqual(70.5);
      expect(ds.some((d) => d.r.blocks.some((b) => b.type === "module" && (b.module === "sword" || (b.module === "call" && /klinge|stab/.test(b.variant)) || b.variant === "stabtanz"))), tag).toBe(true);
    }
  });
  it("Olympian: das ganze Fahrtspiel liegt am Oberkörpertag", () => {
    const d = week("olympian", WEEKS[0], 2).find((x) => x.r.blocks.some((b) => b.type === "beast" && b.cardioKeep))!;
    expect(d.role).toBe("kraft_oben");
  });
});

describe("Reps for Time: Päckchen und Last (2.2)", () => {
  const st = (rft?: Partial<NonNullable<Session["rft"]>>): AppState => ({ ...emptyState(), sessions: rft ? [{ id: "x", date: "2026-12-23", blockId: "a", focusId: "kensei", week: 1, role: "r", profileId: "h", drills: {}, done: true, entries: {}, rft: { name: "Russian Twist", reps: 50, sets: 2, packet: 25, muscle: "Rumpf", seconds: 57, ...rft } } as Session] : [] });
  const twist = { name: "Russian Twist", reps: 50 };
  it("ohne Antwort bleibt alles, wie es im Orden steht; drei offene Sätze heißen 75", () => {
    expect(fixedRft(st(), twist, h, "2026-12-30")).toMatchObject({ name: "Russian Twist", reps: 50 });
    expect(fixedRft(st(), { name: "Push-Up", reps: 50 }, h, "2026-12-30", { Brust: 3 }).sets).toBe(3);
  });
  it("50 am Stück ist zu leicht: mehr Last statt mehr Wiederholungen", () => {
    const x = fixedRft(st({ breaks: 0 }), twist, h, "2026-12-30");
    expect(x.name).toBe("KB Russian Twist");
    expect(x.kg).toBeGreaterThan(0);
    expect(x.reps).toBeLessThanOrEqual(50);
    // ohne Kettlebell und Kurzhantel die nächste schwerere Übung ohne Gerät
    expect(fixedRft(st({ breaks: 0 }), twist, { ...h, kettlebells: [], dumbbells: [], has: { ...h.has, bar: false } }, "2026-12-30").name).toBe("Windshield Wipers (Lying)");
  });
  it("einmal abgesetzt passt: gleiche Übung, Päckchen 25 bis 26", () => {
    expect(fixedRft(st({ breaks: 1 }), twist, h, "2026-12-30")).toMatchObject({ name: "Russian Twist", reps: 50, packet: 26 });
  });
  it("Kettlebell: über 30 am Stück eine Stufe schwerer, unter 5 eine leichter", () => {
    const x = RFT_GROUPS.flatMap((q) => q.levels.flat()).find((q) => q.name === "KB Russian Twist")!, p = { ...h, kettlebells: [8, 12, 16] };
    const kb = (reps: number, breaks: number) => rftKg(st({ name: "KB Russian Twist", reps, breaks, kg: 12 }), x, p, "2026-12-30");
    expect([kb(40, 0), kb(40, 1), kb(12, 3)]).toEqual([16, 12, 8]);
  });
});

it("Kontrastpaar: 90 s, wenn statt der Langhantel eine Kurzhantel-Übung läuft", () => {
  expect(contrastRest(150, "BB Back Squat", "BB Back Squat")).toBe(150);
  expect(contrastRest(150, "BB Back Squat", "DB Bulgarian Split Squat")).toBe(90);
  expect(contrastRest(120, "Ring Dip", "Ring Dip")).toBe(120);
});
it("L-Sit: jede Stufe hat ihre eigene Beschreibung", () => {
  const d = ["L-Sit (Tuck)", "L-Sit (Single-Leg)", "L-Sit"].map((n) => EXERCISES[n].desc);
  expect(new Set(d).size).toBe(3);
  expect(d[2]).toMatch(/gestreckt/);
});
