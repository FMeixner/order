import { describe, expect, it } from "vitest";
import { FOCUS_BY_ID } from "../data";
import { EQUIPMENT_PRESETS } from "../store";
import type { Block, Slot } from "../types";
import { messDue, messFor, TEST_BY_ID } from "./messpunkte";

const profile = { ...EQUIPMENT_PRESETS[1].make(), id: "p" };
const slotsOf = (b: Block): Slot[] => b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : b.type === "contrast" ? [b.heavy, b.explosive] : [];

// 1.82 brachte einen wöchentlichen 60-s-Burpee-AMRAP bei Kensei. Seit 1.92 (Friedrich, 22.12.2026) gibt es ihn nur
// noch alle vier Wochen als Messpunkt am Ende der Einheit, als letztes Element vor dem Cool-down.
describe("Burpees als Messpunkt (1.92)", () => {
  it("Kensei hat keinen wöchentlichen Burpee-Slot mehr", () => {
    const f = FOCUS_BY_ID.kensei;
    const all = [...Object.values(f.roles), ...(f.two_day ?? [])].flatMap((r) => r.blocks).flatMap(slotsOf);
    expect(all.some((s) => /burpee/i.test(s.name) || s.checkpoint === "t-burpees")).toBe(false);
  });

  it("der Burpee-Test kommt alle 28 Tage als Messpunkt am Ende", () => {
    expect(TEST_BY_ID["t-burpees"]).toBeTruthy();
    const none = { tests: {}, checkpoints: {} };
    const end = messFor(none, profile, "2026-12-22").end;
    expect(end).toBeTruthy();
    const def = (messFor({ tests: {}, checkpoints: {} }, profile, "2026-12-22", { skip: [] }).end)!;
    expect(def.pos).toBe("end");
    const burpees = { id: "t-burpees", every: 28, pos: "end" as const, ok: () => true, how: "" };
    const after = { tests: {}, checkpoints: { "t-burpees": [{ date: "2026-12-01", value: 20 }] } } as never;
    expect(messDue(after, burpees as never, "2026-12-22")).toBe(false);
    expect(messDue(after, burpees as never, "2026-12-29")).toBe(true);
  });
});
