import { describe, expect, it } from "vitest";
import { FOCI } from "../data";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import type { AppState, PlanBlock } from "../types";
import { collectItems, itemKey } from "../ui/session/items";
import { roleAxes } from "./axes";
import { toggleMod } from "./dayadj";
import { kinLater } from "./messkin";
import { addDays, dayRoleMap } from "./plan";
import { POWER_KEEP_IDS, POWER_KEEP_MIN } from "./powerkeep";
import { WEEKDAYS } from "../types";
import { focusFor } from "./weekplan";

const gym = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
const mk = (focusId: string, extra: Partial<AppState> = {}): { st: AppState; b: PlanBlock } => {
  const b: PlanBlock = { id: "b", focusId, label: "x", start: "2026-12-21", end: "2027-03-15", load: "medium", travel: false };
  return { b, st: { ...emptyState(), equipment: [gym], schedule: { Mo: "g", Di: "g", Do: "g", Sa: "g" }, plan: [b], ...extra } };
};
const dateOf = (day: string) => addDays("2026-12-21", WEEKDAYS.indexOf(day as never));
const week = (st: AppState, b: PlanBlock, w = 1) => { const f = focusFor(st, b, w)!; return dayRoleMap(st, b, f, w).map((d) => ({ d, f, items: collectItems({ state: st, block: b, focus: f, week: w, roleKey: d.role, profile: gym, date: dateOf(d.day), reduced: false } as never) })); };
const isPk = (x: { type: string; slot?: { id: string } }) => x.type === "single" && POWER_KEEP_IDS.includes(x.slot!.id);

describe("Schnellkraft-Erhalt (1.97)", () => {
  it.each(FOCI.map((f) => f.id))("%s: jede Woche ein frischer Schnellkraft-Reiz, höchstens einmal ergänzt", (id) => {
    const { st, b } = mk(id);
    for (const w of [1, 2]) {
      const f = focusFor(st, b, w)!, rs = dayRoleMap(st, b, f, w).map((d) => f.roles[d.role]);
      const n = rs.flatMap((r) => r.blocks).filter((x) => isPk(x as never)).length;
      const pow = rs.reduce((s, r) => s + roleAxes({ ...r, blocks: r.blocks.filter((x) => !isPk(x as never)) }).schnellkraft, 0);
      expect(n, `${id} W${w}`).toBe(pow >= POWER_KEEP_MIN ? 0 : 1);
    }
  });
  it("steht vor Kraft, Lauf und Bestie; nicht an leisen Tagen", () => {
    const { st, b } = mk("knight");
    const f = focusFor(st, b, 1)!;
    const d = dayRoleMap(st, b, f, 1).find((x) => f.roles[x.role].blocks.some((y) => isPk(y as never)))!;
    const i = f.roles[d.role].blocks.findIndex((y) => isPk(y as never));
    expect(f.roles[d.role].blocks.slice(0, i).every((x) => x.type === "module")).toBe(true);
    const q = toggleMod(st, b, 1, d.role, d.day, "quiet");
    expect(focusFor(q, b, 1)!.roles[d.role].blocks.some((y) => isPk(y as never))).toBe(false);
  });
});

describe("Testen, ohne zu testen (1.97)", () => {
  it("Weitsprung ersetzt den ersten Satz der Sprünge: gleiche Satzzahl, keine zweite Karte", () => {
    const { st, b } = mk("knight");
    const day = week(st, b).find((x) => x.items.some((y) => y.mess === "t-broad"))!;
    const i = day.items.findIndex((x) => x.mess === "t-broad");
    expect(day.items[i].messFor).toBe("Broad Jump");
    expect(day.items[i + 1].resolved[0]).toMatchObject({ name: "Broad Jump", sets: 2 });
  });
  it("Testkarte und Übung haben verschiedene Schlüssel (sonst verschluckt die Liste eine)", () => {
    const { st, b } = mk("knight");
    for (const x of week(st, b)) { const ks = x.items.map((it, i) => itemKey(it, i)); expect(new Set(ks).size).toBe(ks.length); }
  });
  it("nicht fällig: die Übung behält alle Sätze", () => {
    const { st, b } = mk("knight", { checkpoints: { "t-broad": [{ date: "2026-12-20", value: 220 } as never] } });
    const all = week(st, b).flatMap((x) => x.items);
    expect(all.some((x) => x.mess === "t-broad")).toBe(false);
    expect(all.flatMap((x) => x.resolved).find((r) => r.name === "Broad Jump")!.sets).toBe(3);
  });
  it("nach dem Eintragen bleibt die Satzzahl in dieser Einheit, der nächste Tag testet nicht erneut", () => {
    const { st, b } = mk("knight");
    const hit = week(st, b).find((x) => x.items.some((y) => y.mess === "t-broad"))!;
    const sid = `b:1:${hit.d.role}`, date = dateOf(hit.d.day);
    const st2 = { ...st, checkpoints: { "t-broad": [{ date, value: 220, session: sid } as never] } };
    const again = week(st2, b);
    expect(again.find((x) => x.d.role === hit.d.role)!.items.flatMap((x) => x.resolved).find((r) => r.name === "Broad Jump")!.sets).toBe(2);
    expect(again.filter((x) => x.items.some((y) => y.mess === "t-broad"))).toHaveLength(1);
  });
  it("wartet auf die verwandte Übung später in der Woche", () => {
    const { st, b } = mk("knight");
    const f = focusFor(st, b, 1)!;
    const host = week(st, b).find((x) => x.items.some((y) => y.mess === "t-broad"))!;
    expect(kinLater(st, b, f, 1, "2026-12-21", "t-broad", "andere")).toBe(true);
    expect(kinLater(st, b, f, 1, "2026-12-21", "t-broad", host.d.role)).toBe(false); // nur diese Einheit trägt ihn
    expect(kinLater(st, b, f, 1, addDays(dateOf(host.d.day), 1), "t-broad", "andere")).toBe(false); // Tag vorbei
  });
  it("höchstens ein mitlaufender Test je Einheit, nie am Kurztag", () => {
    for (const id of ["kensei", "slayer", "smith", "olympian", "huntsman"]) {
      const { st, b } = mk(id);
      for (const x of week(st, b)) {
        expect(x.items.filter((y) => y.messFor).length, id).toBeLessThanOrEqual(1);
        const s = toggleMod(st, b, 1, x.d.role, x.d.day, "short");
        expect(week(s, b).find((y) => y.d.role === x.d.role)!.items.some((y) => y.messFor), id).toBe(false);
      }
    }
  });
});
