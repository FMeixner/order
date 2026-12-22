import { describe, expect, it } from "vitest";
import { FOCUS_BY_ID } from "../data";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import type { AppState, Block } from "../types";
import { collectItems } from "../ui/session/items";
import { swapKey } from "./resolve";
import { focusFor } from "./weekplan";

describe("Superset aus zwei festen Geräten", () => {
  it("wird nach einem Tausch zur Maschine nacheinander gezeigt", () => {
    const gym = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
    const base: AppState = { ...emptyState(), onboarded: true, equipment: [gym], schedule: { Mo: "g", Di: "g", Do: "g", Fr: "g" },
      plan: [{ id: "b1", focusId: "assassin", label: "", start: "2026-09-28", end: "2026-12-06", load: "medium", travel: false }] };
    const items = (st: AppState) => collectItems({ state: st, block: st.plan[0], focus: focusFor(st, st.plan[0], 1)!, week: 1, roleKey: "kraft_a", profile: gym, date: "2026-10-19", reduced: false } as never);
    const sup = (st: AppState) => items(st).filter((i) => i.block.type === "superset" && !i.block.keep).length;
    expect(FOCUS_BY_ID.assassin.roles.kraft_a.blocks.some((b) => b.type === "superset")).toBe(true);
    expect(sup(base)).toBe(1);
    const swapped: AppState = { ...base, swaps: { [swapKey("kb-2c", "g")]: "Leg Extension" } };
    expect(sup(swapped)).toBe(0);
    expect(items(swapped).some((i) => i.resolved.some((r) => r.name === "Leg Extension"))).toBe(true);
  });
  it("an derselben Kabelstation bleibt es ein Superset (Bayesian Curl + Seitheben)", () => {
    const gym = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
    const st: AppState = { ...emptyState(), onboarded: true, equipment: [gym], schedule: { Mo: "g", Di: "g", Do: "g", Fr: "g" },
      plan: [{ id: "b1", focusId: "assassin", label: "", start: "2026-09-28", end: "2026-12-06", load: "medium", travel: false }] };
    const it2 = collectItems({ state: st, block: st.plan[0], focus: focusFor(st, st.plan[0], 1)!, week: 1, roleKey: "kraft_b", profile: gym, date: "2026-10-23", reduced: false } as never);
    const sup = it2.filter((i) => i.block.type === "superset").map((i) => i.resolved.map((r) => r.name));
    expect(sup).toContainEqual(["Cable Bayesian Curl", "Cable Lateral Raise"]);
  });

  it("teilt die Superset-Erklärung der Verdichtung nicht weiter, wenn Tausche an feste Geräte das Superset sprengen (1.78)", () => {
    const gym = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
    const st: AppState = { ...emptyState(), onboarded: true, equipment: [gym], schedule: { Mo: "g", Di: "g", Do: "g", Fr: "g" },
      plan: [{ id: "b1", focusId: "smith", label: "", start: "2026-09-28", end: "2026-12-06", load: "medium", travel: false }],
      dayAdj: { "b1:1:kraft_1": { short: true } },
      swaps: { [swapKey("pf-1-2", "g")]: "Chest Press Machine", [swapKey("pf-1-3", "g")]: "Cable Lat Pulldown" } };
    const f = focusFor(st, st.plan[0], 1)!;
    // Der Kurzag hat Bankdrücken und Klimmzüge als Gegenspieler gepaart, mit Erklärung an beiden Übungen
    const pair = f.roles.kraft_1.blocks.find((b) => b.type === "superset" && b.slots.some((s) => s.name === "BB Bench Press")) as Extract<Block, { type: "superset" }> | undefined;
    expect(pair).toBeTruthy();
    expect(pair!.slots.every((s) => (s.why ?? []).some((w) => w.startsWith("Verdichtet: als Superset")))).toBe(true);
    // Nach zwei Tauschen an Maschine und Kabel läuft der Tag nacheinander — die Superset-Erklärung fällt weg
    const items = collectItems({ state: st, block: st.plan[0], focus: f, week: 1, roleKey: "kraft_1", profile: gym, date: "2026-09-29", reduced: false } as never);
    const names = items.flatMap((i) => i.resolved.map((r) => r.name));
    expect(names).toContain("Chest Press Machine");
    expect(names).toContain("Cable Lat Pulldown");
    for (const i of items) {
      const b = i.block;
      const why = (b.type === "single" ? b.slot.why : b.type === "superset" ? b.slots.flatMap((s) => s.why ?? []) : []) ?? [];
      expect(why.some((w) => w.startsWith("Verdichtet: als Superset") || w === "Als Superset gepaart, damit der Tag in seine Zeit passt."), `${b.type}: ${names.join(", ")}`).toBe(false);
    }
  });
});
