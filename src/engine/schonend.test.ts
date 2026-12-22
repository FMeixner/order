import { describe, expect, it } from "vitest";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import type { AppState, Block, Slot } from "../types";
import { dayRoleMap } from "./plan";
import { toggleMod } from "./dayadj";
import { focusFor } from "./weekplan";

const gym = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
function st(): AppState {
  return {
    ...emptyState(), equipment: [gym], schedule: { Mo: "g", Mi: "g", Fr: "g" },
    plan: [{ id: "b1", focusId: "kensei", label: "x", start: "2026-12-14", end: "2027-02-07", load: "medium", travel: false }],
  };
}
const slots = (b: Block): Slot[] => (b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : b.type === "contrast" ? [b.heavy, b.explosive] : []);

describe("Schonend-Tag (1.79)", () => {
  it("formt den Tag leicht: keine Bestie, kein Kontrast, höchstens zwei leichte Sätze, Auslauf am Ende, kein Ausgleich", () => {
    const s0 = st();
    const f0 = focusFor(s0, s0.plan[0], 2)!;
    const ds = dayRoleMap(s0, s0.plan[0], f0, 2);
    const d = ds.find((x) => f0.roles[x.role] && !f0.roles[x.role].optional)!;
    const s = toggleMod(s0, s0.plan[0], 2, d.role, d.day, "gentle");
    const f = focusFor(s, s.plan[0], 2)!;
    const r = f.roles[d.role];
    expect(r.name).toContain("(Schonend)");
    expect(r.blocks.some((b) => b.type === "beast")).toBe(false);
    expect(r.blocks.some((b) => b.type === "contrast")).toBe(false);
    expect(r.blocks.some((b) => b.type === "superset" && b.finisher)).toBe(false);
    for (const b of r.blocks) for (const sl of slots(b)) if ((sl.kind ?? "strength") === "strength") expect(sl.sets ?? 3).toBeLessThanOrEqual(2);
    expect(r.blocks.some((b) => slots(b).some((sl) => sl.name === "Lockeres Gehen oder Radeln"))).toBe(true);
    // Andere Tage bleiben unangetastet, der Schonend-Tag gleicht nichts aus
    for (const o of ds.filter((x) => x.role !== d.role && f0.roles[x.role] && !f0.roles[x.role].optional))
      // Kernübungen; Bestien, Sockel und Ergänzungen verteilt die Woche (1.96, 1.99)
      expect(f.roles[o.role].blocks.flatMap(slots).filter((x) => x.core).map((x) => [x.id, x.sets])).toEqual(f0.roles[o.role].blocks.flatMap(slots).filter((x) => x.core).map((x) => [x.id, x.sets]));
  });
  it("gewinnt gegen Kurz und verträgt sich mit Leise", () => {
    const s0 = st();
    const f0 = focusFor(s0, s0.plan[0], 2)!;
    const ds = dayRoleMap(s0, s0.plan[0], f0, 2);
    const d = ds.find((x) => f0.roles[x.role] && !f0.roles[x.role].optional)!;
    let s = toggleMod(s0, s0.plan[0], 2, d.role, d.day, "short");
    s = toggleMod(s, s.plan[0], 2, d.role, d.day, "gentle");
    s = toggleMod(s, s.plan[0], 2, d.role, d.day, "quiet");
    const r = focusFor(s, s.plan[0], 2)!.roles[d.role];
    expect(r.name).toContain("(Schonend)");
    expect(r.name).not.toContain("(Kurztag)");
  });
  it("Zeitfahrten entfallen: Burpees auf Zeit ist am Schonend-Tag raus (1.79.1)", () => {
    const s0 = st();
    const f0 = focusFor(s0, s0.plan[0], 2)!;
    const ds = dayRoleMap(s0, s0.plan[0], f0, 2);
    const z = ds.find((x) => x.role === "ziehen")!;
    const s = toggleMod(s0, s0.plan[0], 2, "ziehen", z.day, "gentle");
    const r = focusFor(s, s0.plan[0], 2)!.roles["ziehen"];
    expect(r.blocks.some((b) => slots(b).some((sl) => sl.name === "Burpees auf Zeit"))).toBe(false);
    expect(r.blocks.some((b) => b.type === "beast")).toBe(false);
    expect(r.blocks.some((b) => slots(b).some((sl) => sl.name === "Lockeres Gehen oder Radeln"))).toBe(true);
  });
});
