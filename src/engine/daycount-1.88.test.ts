import { describe, expect, it } from "vitest";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import type { AppState, PlanBlock, Session } from "../types";
import { dayRoleMap, trainingDays } from "./plan";
import { dayTargetOf, setDayCount, setWeekPlace } from "./transition";
import { focusFor } from "./weekplan";

const p = { ...EQUIPMENT_PRESETS[1].make(), id: "p", name: "Zuhause" };
// Woche 1 beginnt Montag, 21.12.2026
const block: PlanBlock = { id: "b", focusId: "kensei", label: "Tage", start: "2026-12-21", end: "2027-02-15", load: "medium", travel: false };
const base = (): AppState => ({ ...emptyState(), equipment: [p], schedule: { Mo: "p", Di: "p", Do: "p", So: "p" }, plan: [block] });
const done = (role: string, date: string): Session => ({ id: `b:1:${role}`, date, blockId: "b", focusId: "kensei", week: 1, role, profileId: "p", entries: {}, drills: {}, done: true });
const map = (st: AppState, week: number) => dayRoleMap(st, block, focusFor(st, block, week)!, week).map((d) => `${d.day}:${d.role}`);

describe("Tageszahl im Setup (1.88)", () => {
  it("Band verkleinert: die spätesten Tage verlieren den Ort, die Zahl wird gemerkt", () => {
    const st = setDayCount(base(), block, block, 3, "2026-12-20");
    expect(trainingDays(st, block)).toEqual(["Mo", "Di", "Do"]);
    expect(dayTargetOf(st, block, block)).toBe(3);
    const up = setDayCount(st, block, block, 5, "2026-12-20");
    expect(trainingDays(up, block)).toEqual(["Mo", "Di", "Do"]);
    expect(dayTargetOf(up, block, block)).toBe(5);
  });

  it("zwei Tage: fest geplant die Zwei-Tage-Form (Ganzkörper A/B)", () => {
    const st = setDayCount(base(), block, block, 2, "2026-12-20");
    const f = focusFor(st, block, 1)!;
    const days = dayRoleMap(st, block, f, 1);
    expect(days).toHaveLength(2);
    expect(days.map((d) => f.roles[d.role].name)).toEqual(["Ganzkörper A", "Ganzkörper B"]);
    expect(days.every((d) => f.roles[d.role].twoForm)).toBe(true);
  });

  it("angebrochene Woche: Mo/Di erledigt, Umstellung auf 2 Tage Do und So; diese Woche bleibt, ab nächster Woche 2-Tage-Form", () => {
    let st: AppState = { ...base(), sessions: [done("druecken", "2026-12-21"), done("beine_rumpf", "2026-12-22")] };
    const before = map(st, 1);
    expect(before).toEqual(["Mo:druecken", "Di:beine_rumpf", "Do:ziehen", "So:ganzkoerper"]);
    st = setDayCount(st, block, block, 2, "2026-12-23");
    // Do und So wählen: Mo und Di verlieren ihren Ort
    st = setWeekPlace(st, block, block, "Mo", "");
    st = setWeekPlace(st, block, block, "Di", "");
    st = setWeekPlace(st, block, block, "Do", "p");
    st = setWeekPlace(st, block, block, "So", "p");
    expect(trainingDays(st, block)).toEqual(["Do", "So"]);
    // Diese Woche: Erledigtes steht, Do und So behalten ihre geplanten Einheiten
    expect(map(st, 1)).toEqual(["Mo:druecken", "Di:beine_rumpf", "Do:ziehen", "So:ganzkoerper"]);
    expect(focusFor(st, block, 1)!.roles.ziehen.name).toBe("Ziehen");
    // Nächste Woche: nur Do und So, als Ganzkörper A/B
    const f2 = focusFor(st, block, 2)!;
    const next = dayRoleMap(st, block, f2, 2);
    expect(next.map((d) => d.day)).toEqual(["Do", "So"]);
    expect(next.map((d) => f2.roles[d.role].name)).toEqual(["Ganzkörper A", "Ganzkörper B"]);
  });

  it("erledigte Einheit bleibt sichtbar, auch wenn ihre Rolle in der neuen Form fehlt", () => {
    // Ganzkörper am Montag erledigt, dann ohne Einfrieren auf 3 Tage (Woche-3-Form ohne Ganzkörper)
    let st: AppState = { ...base(), sessions: [{ ...done("ganzkoerper", "2026-12-21"), id: "b:1:ganzkoerper" }] };
    st = { ...st, schedule: { Mo: "p", Di: "p", Do: "p" } };
    const days = map(st, 1);
    expect(days).toContain("Mo:ganzkoerper");
  });
});

describe("Nachgeholter Tag (1.90)", () => {
  it("Montagseinheit am Dienstag: Montag bleibt leer, Offenes rückt nach hinten, Überhang wird verdichtet", () => {
    const st: AppState = { ...base(), schedule: { Mo: "p", Di: "p", Mi: "p", Fr: "p" }, sessions: [done("druecken", "2026-12-22")] };
    const f = focusFor(st, block, 1)!;
    const days = dayRoleMap(st, block, f, 1).map((d) => `${d.day}:${d.role}`);
    expect(days).toEqual(["Di:druecken", "Mi:beine_rumpf", "Fr:ziehen"]);
    // Ganzkörper hat keinen Tag mehr: verdichtet, Inhalte auf Beine/Rumpf und Ziehen
    expect(f.roles.ganzkoerper.blocks).toHaveLength(0);
    expect(f.roles.ganzkoerper.skipped?.note).toMatch(/nachgeholt/);
    const names = (k: string) => f.roles[k].blocks.flatMap((b) => (b.type === "single" ? [b.slot.name] : b.type === "superset" ? b.slots.map((x) => x.name) : []));
    const before = focusFor({ ...st, sessions: [] }, block, 1)!;
    const plain = (k: string) => before.roles[k].blocks.flatMap((b) => (b.type === "single" ? [b.slot.name] : b.type === "superset" ? b.slots.map((x) => x.name) : []));
    expect(names("beine_rumpf").length + names("ziehen").length).toBeGreaterThan(plain("beine_rumpf").length + plain("ziehen").length);
  });

  it("vorgearbeitet: Mittwochseinheit am Montag, die übrigen rücken der Reihe nach auf die folgenden Tage", () => {
    const st: AppState = { ...base(), schedule: { Mo: "p", Di: "p", Mi: "p", Fr: "p" }, sessions: [done("ziehen", "2026-12-21")] };
    const f = focusFor(st, block, 1)!;
    expect(dayRoleMap(st, block, f, 1).map((d) => `${d.day}:${d.role}`)).toEqual(["Mo:ziehen", "Di:druecken", "Mi:beine_rumpf", "Fr:ganzkoerper"]);
  });
});
