import { describe, expect, it } from "vitest";
import { FOCUS_BY_ID } from "../data";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import type { EquipmentProfile, Session, Slot } from "../types";
import { advance, EMPTY_STATE, suggest } from "./progression";
import { available, resolveSlot, scaleReps } from "./resolve";
import { placeOf } from "./plan";

const home = EQUIPMENT_PRESETS[1].make();
const wall: EquipmentProfile = { ...home, id: "wall", has: { ...home.has, box: true, wall: true } };
const noWall: EquipmentProfile = { ...wall, id: "nowall", has: { ...wall.has, wall: false } };
const noWallNoBox: EquipmentProfile = { ...noWall, id: "bare", has: { ...noWall.has, box: false } };

function slot(id: string): Slot {
  for (const b of FOCUS_BY_ID.kensei.roles.druecken.blocks) if (b.type === "single" && b.slot.id === id) return b.slot;
  throw new Error(id);
}
const atTop = { ...EMPTY_STATE, stage: 3, target: 8 };

describe("Wand (1.87)", () => {
  it("Wall Handstand Push-Ups brauchen eine Wand; ohne Angabe gilt sie als vorhanden", () => {
    expect(available("Wall Handstand Push-Up", wall)).toBe(true);
    expect(available("Wall Handstand Push-Up", { ...wall, has: { ...wall.has, wall: undefined } })).toBe(true);
    expect(available("Wall Handstand Push-Up", noWall)).toBe(false);
    expect(available("Wall Handstand (Toes Free)", noWall)).toBe(false);
  });

  it("Stufe 4 von 4 ohne Wand: Elevated Pike ×2, ohne Box Pike ×2,5; Stand der Leiter bleibt", () => {
    const withW = resolveSlot(slot("ke-d-2"), wall)!;
    expect(suggest(withW, atTop, 1, wall).name).toBe("Wall Handstand Push-Up");
    const r = resolveSlot(slot("ke-d-2"), noWall)!;
    const s = suggest(r, atTop, 1, noWall);
    expect(s.name).toBe("Pike Push-Up (Feet Elevated)");
    expect(s.targetReps).toBe(16); // Ziel 8 × 2
    expect(s.repsLabel).toMatch(/^12/); // Bereich 6-10 × 2
    const r2 = resolveSlot(slot("ke-d-2"), noWallNoBox)!;
    expect(suggest(r2, atTop, 1, noWallNoBox).name).toBe("Pike Push-Up");
    expect(suggest(r2, atTop, 1, noWallNoBox).targetReps).toBe(20); // Ziel 8 × 2,5
    // Abschließen ohne Wand verändert Stufe und Ziel nicht
    const after = advance(r, atTop, { sets: [{ done: true, reps: 20 }, { done: true, reps: 20 }, { done: true, reps: 20 }], feedback: "ok" } as never, noWall, "2026-12-22");
    expect(after.stage).toBe(3);
    expect(after.target).toBe(8);
  });

  it("Bereich hochskalieren", () => {
    expect(scaleReps("6-10", 2)).toBe("12-20");
    expect(scaleReps("8/Seite", 1.5)).toBe("12/Seite");
    expect(scaleReps("AMRAP", 2)).toBe("AMRAP");
  });
});

describe("Erledigt ist eingefroren (1.87)", () => {
  it("der Ort einer erledigten Einheit bleibt, auch wenn der Wochenplan den Ort des Tages ändert", () => {
    const st = emptyState();
    const done: Session = { id: "b:1:druecken", date: "2026-12-21", blockId: "b", focusId: "kensei", week: 1, role: "druecken", profileId: "studio", entries: {}, drills: {}, done: true };
    st.sessions = [done];
    st.profileFor = { "b:1:druecken": "unterwegs" };
    expect(placeOf(st, "b", 1, "druecken", "zuhause")).toBe("studio");
    expect(placeOf(st, "b", 1, "ziehen", "zuhause")).toBe("zuhause");
    st.sessions = [{ ...done, done: false }];
    expect(placeOf(st, "b", 1, "druecken", "zuhause")).toBe("unterwegs");
  });
});
