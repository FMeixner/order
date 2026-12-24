/* 2.3 (Friedrich 23.12.2026): Lernweg Reißen und Umsetzen bei Olympian, Fokusmuskeln ab 12 Sätzen */
import { describe, expect, it } from "vitest";
import { EXERCISES, FOCI, FOCUS_BY_ID } from "../data";
import { emptyState, EQUIPMENT_PRESETS } from "../store";
import type { AppState, PlanBlock, Session, Slot } from "../types";
import { stageIndex } from "./lernweg";
import { blockSlots } from "./patterns";
import { doseAt, plannedRoles } from "./plan";
import { focusFor } from "./weekplan";

const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
const b = (id: string): PlanBlock => ({ id: "b", focusId: id, label: "", start: "2027-01-04", end: "2027-03-14", load: "medium", travel: false }) as PlanBlock;
const run = (name: string, date: string, feedback = "ok"): Session => ({ id: `${name}${date}`, date, blockId: "x", focusId: "olympian", week: 1, role: "r", profileId: "g", drills: {}, done: true, entries: { a: { key: "a", slotId: "a", name, prog: "weight", feedback, sets: [{ done: true, reps: 3, weight: 40 }] } } }) as unknown as Session;
const st = (id: string, sessions: Session[] = []): AppState => ({ ...emptyState(), equipment: [g], schedule: { Mo: "g", Di: "g", Do: "g", Fr: "g" }, plan: [b(id)], sessions }) as unknown as AppState;
const slot = FOCUS_BY_ID.olympian.roles.power_hinge.blocks.flatMap(blockSlots).find((s: Slot) => s.stages)!;

describe("Lernweg (2.3)", () => {
  it("Olympian: Reißen und Umsetzen stehen an den Krafttagen vorn, alle Stufen im Katalog", () => {
    const f = focusFor(st("olympian"), b("olympian"), 1)!;
    expect(blockSlots(f.roles.power_unten.blocks[0])[0].name).toBe("BB Muscle Snatch");
    expect(blockSlots(f.roles.power_hinge.blocks[0])[0].name).toBe("BB Jump Shrug");
    for (const o of FOCI) for (const r of Object.values(o.roles)) for (const s of r.blocks.flatMap(blockSlots)) for (const x of s.stages ?? []) expect(EXERCISES[x.name], x.name).toBeTruthy();
  });
  it("die nächste Stufe braucht ihre Woche, zwei Einheiten und eine Rückmeldung unter „schwer“", () => {
    const two = (fb = "ok") => [run("BB Jump Shrug", "2027-01-07"), run("BB Jump Shrug", "2027-01-14", fb)];
    const at = (s: Session[], w: number) => stageIndex(st("olympian", s), b("olympian"), w, slot);
    expect(at([], 9)).toBe(0);
    expect(at(two(), 2)).toBe(0);
    expect(at(two(), 3)).toBe(1);
    expect(at(two("schwer"), 3)).toBe(0);
  });
  it("Geschafftes bleibt beim nächsten Orden, zu schwer geht eine Stufe zurück", () => {
    const at = (s: Session[], w: number) => stageIndex(st("olympian", s), b("olympian"), w, slot);
    expect(at([run("BB Power Clean", "2026-06-01")], 1)).toBe(2);
    expect(at([run("BB Clean", "2026-06-01", "zuschwer")], 1)).toBe(2);
  });
  it("innerhalb der Woche springt nichts um", () => {
    expect(stageIndex(st("olympian", [run("BB Jump Shrug", "2027-01-07"), run("BB Jump Shrug", "2027-01-18")]), b("olympian"), 3, slot)).toBe(0);
  });
});

describe("Fokusmuskeln (2.3)", () => {
  for (const f of Object.values(FOCUS_BY_ID).filter((x) => x.focus_muscles)) it(`${f.id}: Fokus im Plan ab 12 Sätzen, der Rest ohne eigenes Aufbauziel`, () => {
    const s = st(f.id), have: Record<string, number> = {};
    for (const r of plannedRoles(s, b(f.id), 2)) for (const [m, v] of Object.entries(r.sets)) have[m] = (have[m] ?? 0) + v;
    for (const m of f.focus_muscles!) expect(have[m], m).toBeGreaterThanOrEqual(["Bizeps", "Trizeps"].includes(m) ? 8 : 12); // Arme 8 bis 10 (2.6)
    const d = doseAt(s, b(f.id), 2)!;
    for (const m of ["Brust", "Rücken", "Schultern", "Bizeps", "Trizeps", "Quadrizeps", "Beinbeuger", "Gesäß"].filter((x) => !f.focus_muscles!.includes(x))) expect(d.muscle[m], m).toBe(Math.max(5, Math.round((d.fixed[m] ?? 0) * 2) / 2));
  });
});
