import { describe, expect, it } from "vitest";
import { FOCUS_BY_ID } from "../data";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import type { AppState, Block, Focus, PlanBlock, Slot } from "../types";
import { toggleMod } from "./dayadj";
import { deloadShape, setDeload } from "./deload";
import { blockSeconds } from "./duration";
import { TEST_BY_ID } from "./messpunkte";
import { dayRoleMap, defaultRoles } from "./plan";
import { schonendShape } from "./schonend";
import { shortDay, shortDeload } from "./shortday";
import { focusFor } from "./weekplan";

const profile = { ...EQUIPMENT_PRESETS[1].make(), id: "p" };
const block: PlanBlock = { id: "b", focusId: "kensei", label: "AMRAP-Test", start: "2026-12-21", end: "2027-02-15", load: "medium", travel: false };
const state = (): AppState => ({ ...emptyState(), equipment: [profile], schedule: { Mo: "p", Di: "p", Do: "p", Fr: "p" }, plan: [block] });
const slotsOf = (b: Block): Slot[] => b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : b.type === "contrast" ? [b.heavy, b.explosive] : [];
const timedInRoles = (f: Focus) => Object.values(f.roles).flatMap((r) => r.blocks).flatMap(slotsOf).filter((s) => s.amrapSeconds != null);
const burpeeSlot = () => FOCUS_BY_ID.kensei.roles.ziehen.blocks.flatMap(slotsOf).find((s) => s.id === "ke-z-6")!;

describe("Wöchentlicher 60-s-AMRAP (1.82)", () => {
  it("Protokoll, Timer, Dauer und Messpunkt-Referenz sind eindeutig; die Bestie bleibt", () => {
    const slot = burpeeSlot();
    expect(slot).toMatchObject({ name: "Burpees in 60 s", sets: 1, reps: "AMRAP", amrapSeconds: 60, checkpoint: "t-burpees" });
    expect(TEST_BY_ID["t-burpees"].timer).toEqual({ mode: "fixed", seconds: 60 });
    expect(TEST_BY_ID["t-burpees"].desc).toContain("nicht reine Maximalgeschwindigkeit");
    expect(blockSeconds({ type: "single", slot }, profile)).toBe(105); // 45 s Umbau + 60 s Arbeit, ein Satz ohne Pause
    expect(FOCUS_BY_ID.kensei.roles.ziehen.blocks.some((b) => b.type === "beast")).toBe(true);
  });

  it("Kurz, Kurz-Deload, Deload und Schonend entfernen die Zeitfahrt statt sie umzudosieren", () => {
    const f = FOCUS_BY_ID.kensei;
    const user = emptyState().user;
    const short = shortDay(f, "ziehen", user, defaultRoles(f, 4));
    expect(timedInRoles(short.focus)).toEqual([]);
    expect(short.report.dropped).toContain("Burpees in 60 s");
    expect(timedInRoles(shortDeload(f, "ziehen"))).toEqual([]);
    expect(timedInRoles(deloadShape(f))).toEqual([]);
    expect(timedInRoles(schonendShape(f, "ziehen"))).toEqual([]);
  });

  it("dieselben Vorrangregeln greifen im echten Wochenplan", () => {
    const initial = state();
    const normal = focusFor(initial, block, 1)!;
    expect(timedInRoles(normal)).toHaveLength(1);
    const day = dayRoleMap(initial, block, normal, 1).find((d) => d.role === "ziehen")!.day;
    const short = toggleMod(initial, block, 1, "ziehen", day, "short");
    expect(timedInRoles(focusFor(short, block, 1)!)).toEqual([]);
    const gentle = toggleMod(initial, block, 1, "ziehen", day, "gentle");
    expect(timedInRoles(focusFor(gentle, block, 1)!)).toEqual([]);
    const deload = setDeload(initial, block, 1, "ja");
    expect(timedInRoles(focusFor(deload, block, 1)!)).toEqual([]);
  });
});
