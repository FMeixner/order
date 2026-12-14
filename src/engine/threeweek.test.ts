import { describe, expect, it } from "vitest";
import { emptyState, EQUIPMENT_PRESETS } from "../store";
import { focusFor } from "./weekplan";
import type { AppState, Block, Role } from "../types";

// 1.72: „Diese Woche nur drei Tage“ – der ausfallende Tag wird wie in der Drei-Tage-Form eingearbeitet
const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" }, h = { ...EQUIPMENT_PRESETS[1].make(), id: "h" };
const names = (r: Role) => r.blocks.flatMap((b: Block) => b.type === "single" ? [b.slot.name] : b.type === "superset" ? b.slots.map((s) => s.name) : b.type === "module" ? [`${b.module}:${b.variant}`] : []);
const st = (focusId: string, adj: AppState["dayAdj"] = {}) => {
  const b = { id: "b", focusId, label: "", start: "2027-01-04", end: "2027-03-28", load: "medium" as const, travel: false };
  return { s: { ...emptyState(), equipment: [g, h], schedule: { Mo: "g", Di: "g", Do: "h", Fr: "g" }, plan: [b], dayAdj: adj } as unknown as AppState, b };
};

describe("Diese Woche nur drei Tage (1.72)", () => {
  it("Troubadour: fällt der harte Lauf aus, wechselt er sich mit dem ruhigen ab, statt zu verschwinden", () => {
    const { s, b } = st("troubadour", { "b:1:ausdauer_intensiv": { skip: true, three: true } });
    const f = focusFor(s, b as never, 1)!;
    expect(f.roles.ausdauer_intensiv.blocks).toHaveLength(0);
    expect(f.roles.ausdauer_intensiv.skipped).toBeTruthy();
    const all = f.week_4.flatMap((k) => names(f.roles[k]));
    expect(all.some((n) => n.startsWith("run:"))).toBe(true);
  });
  it("Kraftübungen des Tages landen auf den anderen Tagen (Slayer, Arme und Schultern)", () => {
    const { s, b } = st("slayer", { "b:1:arme_kurz": { skip: true, three: true } });
    const f = focusFor(s, b as never, 1)!;
    const rep = f.roles.arme_kurz.skipped!;
    expect(rep.moved.length).toBeGreaterThan(0);
  });
});
