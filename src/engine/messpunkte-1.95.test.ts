import { describe, expect, it } from "vitest";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import type { AppState, PlanBlock } from "../types";
import { collectItems, cooperKey } from "../ui/session/items";
import { messFor } from "./messpunkte";
import { addDays, dayRoleMap } from "./plan";
import { WEEKDAYS } from "../types";
const dateOf = (day: string) => addDays("2026-12-21", WEEKDAYS.indexOf(day as never));
import { focusFor } from "./weekplan";

const gym = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
const block: PlanBlock = { id: "b", focusId: "kensei", label: "x", start: "2026-12-21", end: "2027-02-15", load: "medium", travel: false };
const base = (extra: Partial<AppState> = {}, prof = gym): AppState => ({ ...emptyState(), equipment: [prof], schedule: { Mo: prof.id, Di: prof.id, Do: prof.id, So: prof.id }, plan: [block], ...extra });
const keepDay = (st: AppState) => {
  const f = focusFor(st, block, 1)!;
  const d = dayRoleMap(st, block, f, 1).find((x) => f.roles[x.role].blocks.some((b) => b.type === "beast" && b.cardioKeep))!;
  return { f, d };
};
const items = (st: AppState, role: string, date: string, prof = gym) =>
  collectItems({ state: st, block, focus: focusFor(st, block, 1)!, week: 1, roleKey: role, profile: prof, date, reduced: false } as never);

describe("Messpunkte für alle Normen (1.95)", () => {
  it("Cooper-Test plus Grundlage (1.96): der Test steht davor, das Fahrtspiel danach ist kürzer, mit Weg zurück", () => {
    const st = base();
    const { d } = keepDay(st);
    const it = items(st, d.role, dateOf(d.day));
    const i = it.findIndex((x) => x.mess === "t-cooper");
    const coop = it[i];
    const cb = coop?.block;
    expect(cb?.type === "beast" && cb.cardioKeep).toBe(true);
    const after = it[i + 1];
    expect(after.block.type === "beast" && after.block.testShort).toBe(true);
    expect(after.beast).toBeTruthy();
    const full = items({ ...st, beastMess: { [cooperKey(`b:1:${d.role}`, cb!)]: true } }, d.role, dateOf(d.day)).find((x) => x.block.type === "beast" && x.block.cardioKeep)!;
    expect(after.beast!.minutes).toBeLessThan(full.beast!.minutes * 1.3);
    const back = { ...st, beastMess: { [cooperKey(`b:1:${d.role}`, coop!.block)]: true } };
    expect(items(back, d.role, dateOf(d.day)).some((x) => x.mess === "t-cooper")).toBe(false);
  });

  it("ohne Laufstrecke statt Cooper 2k Rudern; ohne beides kein Ausdauer-Messpunkt", () => {
    const noRun = { ...gym, has: { ...gym.has, run: false } };
    const st = base({}, noRun);
    const { d } = keepDay(st);
    const it = items(st, d.role, dateOf(d.day), noRun);
    expect(it.some((x) => x.mess === "t-cooper")).toBe(false);
    expect(it.some((x) => x.mess === "t-row2k")).toBe(true);
    const none = { ...noRun, has: { ...noRun.has, rower: false } };
    const st2 = base({}, none);
    expect(items(st2, keepDay(st2).d.role, dateOf(keepDay(st2).d.day), none).some((x) => x.mess === "t-cooper" || x.mess === "t-row2k")).toBe(false);
  });

  it("2k Rudern zählt für den Ausdauer-Messpunkt: danach ist auch der Cooper-Test nicht fällig", () => {
    const st = base({ checkpoints: { "t-row2k": [{ date: "2026-12-01", value: 430 } as never] } });
    const { d } = keepDay(st);
    expect(items(st, d.role, dateOf(d.day)).some((x) => x.mess === "t-cooper")).toBe(false);
  });

  it("nicht fällig: die Grundlage bleibt", () => {
    const st = base({ checkpoints: { "t-cooper": [{ date: "2026-12-01", value: 2600 } as never] } });
    const { d } = keepDay(st);
    expect(items(st, d.role, dateOf(d.day)).some((x) => x.mess === "t-cooper")).toBe(false);
  });

  it("500 m Rudern steht vor der Bestie des Tages, nicht vor dem Fahrtspiel", () => {
    const rower = { ...gym, has: { ...gym.has, rower: true } };
    const ab = { ...block, focusId: "king" };
    const st = { ...base({ checkpoints: { "t-cooper": [{ date: "2026-12-20", value: 2600 } as never] } }, rower), plan: [ab], schedule: { Mo: "g", Di: "g", Do: "g", Sa: "g" } } as AppState;
    const f = focusFor(st, ab, 1)!;
    let found = false;
    for (const d of dayRoleMap(st, ab, f, 1)) {
      const it = collectItems({ state: st, block: ab, focus: f, week: 1, roleKey: d.role, profile: rower, date: dateOf(d.day), reduced: false } as never);
      const i = it.findIndex((x) => x.mess === "t-row500");
      if (i < 0) continue;
      const nb = it[i + 1].block;
      expect(nb.type === "beast" && !nb.cardioKeep).toBe(true);
      expect(it[i + 1].beast).toBeTruthy();
      found = true;
    }
    expect(found).toBe(true);
  });

  it("Medizinball am Anfang, wenn Weitsprung nicht fällig ist; Crunches am Ende; Sonderstellen nie in messFor", () => {
    const st = base({ checkpoints: { "t-broad": [{ date: "2026-12-20", value: 220 } as never], "t-sprint30": [{ date: "2026-12-20", value: 4.5 } as never], "t-row2k": [{ date: "2026-12-20", value: 420 } as never], "t-burpees": [{ date: "2026-12-20", value: 20 } as never] } });
    const m = messFor(st, { ...gym, has: { ...gym.has, medball: true } }, "2026-12-22");
    expect(m.start?.id).toBe("t-medball");
    expect(m.end?.id).toBe("t-crunches");
    expect(Object.values(m).some((d) => d!.pos === "beast" || d!.pos === "endurance")).toBe(false);
  });
});
