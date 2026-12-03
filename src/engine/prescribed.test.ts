import { describe, expect, it } from "vitest";
import { EQUIPMENT_PRESETS } from "../store";
import { parseWeightList } from "./loads";
import { advance, EMPTY_STATE, sharedState, suggest } from "./progression";
import { resolveSlot } from "./resolve";
import type { SessionEntry, SlotState } from "../types";

// 1.52.2: Wer das vorgegebene Ziel schafft, wird nicht zurückgestuft — auch wenn es nach einer Ortsumrechnung
// oder einem großen Sprung unter dem Bereich lag (Friedrich: Seitheben 8 kg × 9 im Labor → danach 5,5 kg zuhause).
const base = EQUIPMENT_PRESETS[0].make();
const home = { ...base, id: "home", dumbbells: parseWeightList("4-41,5/1,5") };
const lab = { ...base, id: "lab", dumbbells: [2, 4, 6, 8, 12, 16, 20] };
const slot = { id: "lat", name: "DB Lateral Raise", sets: 3, reps: "12-15", prog: "double" as const };
const entry = (key: string, reps: number, weight: number | null, feedback: SessionEntry["feedback"]) =>
  ({ key, slotId: "x", name: "DB Lateral Raise", prog: "double", feedback, sets: [0, 1, 2].map(() => ({ done: true, reps, weight })) }) as SessionEntry;

describe("Vorgegebenes Ziel zählt (1.52.2)", () => {
  it("Ortsumrechnung unter den Bereich: geschafft heißt nicht verfehlt", () => {
    const rH = { ...resolveSlot(slot, home)!, key: "A|DB Lateral Raise" };
    const rL = { ...resolveSlot({ ...slot, id: "lat2" }, lab)!, key: "B|DB Lateral Raise" };
    const slots: Record<string, SlotState> = {
      "B|DB Lateral Raise": { ...EMPTY_STATE, weight: 8, target: 11, updated: "2026-11-17", fb: ["ok"] },
      "A|DB Lateral Raise": { ...EMPTY_STATE, weight: 7, target: 14, updated: "2026-11-26", fb: ["ok"] },
    };
    const stL = sharedState(slots, rL)!;
    const sL = suggest(rL, stL, 1, lab);
    expect([sL.weight, sL.targetReps]).toEqual([8, 9]);
    slots[rL.key] = advance(rL, stL, entry(rL.key, 9, 8, "ok"), lab, "2026-12-01");
    expect(slots[rL.key].weight).toBe(8);
    const sH = suggest(rH, sharedState(slots, rH), 1, home);
    expect(sH.weight).toBe(7);
    expect(sH.targetReps!).toBeGreaterThanOrEqual(12);
  });
  it("Deutlich verfehlt bleibt verfehlt: 2 unter dem Vorgegebenen → eine Stufe runter", () => {
    const rL = { ...resolveSlot(slot, lab)!, key: "B|DB Lateral Raise" };
    const st: SlotState = { ...EMPTY_STATE, weight: 7, target: 14, updated: "2026-11-26", fb: ["ok"] };
    expect(advance(rL, st, entry(rL.key, 7, 8, "zuschwer"), lab, "2026-12-01").weight).toBe(6);
  });
  it("Nach einem großen Sprung mit Landung unter dem Bereich: geschafft hält das neue Gewicht", () => {
    const studio = { ...base, dumbbells: parseWeightList("1-10/1; 12-40/2") };
    const r = { ...resolveSlot(slot, studio)!, key: "A|DB Lateral Raise" };
    let st: SlotState = { ...EMPTY_STATE, weight: 10, target: 16, fb: ["ok"] };
    st = advance(r, st, entry(r.key, 16, 10, "ok"), studio, "2026-12-01");
    expect(st.weight).toBe(12);
    const s = suggest(r, st, 1, studio);
    const next = advance(r, st, entry(r.key, s.targetReps!, 12, "ok"), studio, "2026-12-03");
    expect(next.weight).toBe(12);
  });
});
