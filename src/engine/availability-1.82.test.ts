import { describe, expect, it } from "vitest";
import { EXERCISES, FOCI, FOCUS_BY_ID } from "../data";
import { loadScale } from "./loads";
import { EQUIPMENT_PRESETS } from "../store";
import type { EquipmentProfile, Focus, Slot } from "../types";
import { available, resolveSlot, swapOptions } from "./resolve";

const bands = { ...EQUIPMENT_PRESETS[2].make(), id: "bands", name: "Unterwegs mit Bändern" };
const bare: EquipmentProfile = { ...bands, id: "bare", name: "Unterwegs ohne Bänder", bands: [] };
const withBar: EquipmentProfile = { ...bands, id: "bar", has: { ...bands.has, bar: true } };
const quiet: EquipmentProfile = { ...bare, id: "quiet", quiet: true };
const deficit: EquipmentProfile = { ...bare, id: "deficit", has: { ...bare.has, handles: true } };

function kenseiSlot(id: string): Slot {
  const f = FOCUS_BY_ID.kensei;
  for (const role of [...Object.values(f.roles), ...(f.two_day ?? [])]) {
    for (const b of role.blocks) {
      if (b.type === "single" && b.slot.id === id) return b.slot;
      if (b.type === "superset") for (const s of b.slots) if (s.id === id) return s;
      if (b.type === "contrast") for (const s of [b.heavy, b.explosive]) if (s.id === id) return s;
    }
  }
  throw new Error(`Slot nicht gefunden: ${id}`);
}

function resolved(id: string, p: EquipmentProfile) {
  const r = resolveSlot(kenseiSlot(id), p);
  expect(r).toBeTruthy();
  expect(available(r!.name, p)).toBe(true);
  expect(r!.missingEquipment).toBe(false);
  return r!;
}

describe("Verbindliche Kensei-Ersatzwege (1.82)", () => {
  it("Pull-Up: mit Stange das Original, ohne Stange Band Pulldown aus dem Pool (2.0), ohne Band der aktivierende Notfall", () => {
    expect(resolved("ke-z-1", withBar).name).toBe("Pull-Up");
    expect(resolved("ke-z-1", bands).name).toBe("Band Pulldown");
    const fallback = resolved("ke-z-1", bare);
    expect(fallback.name).toBe("Y-T-W (Prone)");
    expect(fallback.emergency).toBe(true);
    expect(fallback.activation).toBe(true);
    expect(fallback.original).toBe("Pull-Up");
  });

  it("Fehlender Klimmzug-Skill blockiert den verfügbaren aktivierenden Katalog-Notfall nicht", () => {
    const skills = new Set<string>();
    const cases = [
      [FOCUS_BY_ID.smith, "kraft_1", "pf-1-3"],
      [FOCUS_BY_ID.smith, "kraft_3", "pf-3-3"],
      [FOCUS_BY_ID.mercenary, "power_skill", "me-c-4"],
    ] as const;
    for (const [f, role, id] of cases) for (const p of [bands, bare]) {
      const slot = f.roles[role].blocks.flatMap((b) => (b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : [])).find((s) => s.id === id);
      if (!slot) throw new Error(`Slot nicht gefunden: ${id}`);
      const r = resolveSlot(slot, p, false, undefined, skills);
      const expected = id === "pf-1-3" || p.id === "bare" ? "Y-T-W (Prone)" : "Band Pulldown";
      expect(r?.name, `${f.id}/${id}/${p.id}`).toBe(expected);
      if (expected === "Y-T-W (Prone)") expect(r?.activation).toBe(true);
      else expect(r?.emergency).toBeUndefined();
      expect(available(r!.name, p, skills)).toBe(true);
    }
  });

  it("Ring Row und Archer Ring Row behalten ihre kuratierte Bandkette", () => {
    expect(resolved("ke-z-2", bands).name).toBe("Band Row");
    expect(resolved("ke-g-2", bands).name).toBe("Band Archer Row (One-Arm)");
    // Ohne Band und Ringe: Table Row aus dem Pool (2.0) statt nur Aktivierung
    expect(resolved("ke-g-2", bare).name).toBe("Table Row");
  });

  it("Ring Fly und DB Fly: Band Fly vor Deficit und Push-Up", () => {
    expect(resolved("ke-g-3", bands).name).toBe("Band Fly");
    expect(resolved("ke-g-3", deficit).name).toBe("Push-Up (Deficit)");
    const fallback = resolved("ke-g-3", bare);
    expect(fallback.name).toBe("Push-Up");
    expect(fallback.emergency).toBe(true);
    expect(fallback.activation).toBe(false);
    const db = resolveSlot({ id: "db-fly", name: "DB Fly", sets: 3, reps: "8-12", prog: "reps" }, bands);
    expect(db?.name).toBe("Band Fly");
  });

  it("Romanian Deadlift: Band vor Single-Leg, auch ausgehend von der Kurzhantel", () => {
    const bb = resolved("ke-g-4", bands);
    expect(bb.name).toBe("Band Romanian Deadlift");
    expect(bb.original).toBe("BB Romanian Deadlift");
    const fallback = resolved("ke-g-4", bare);
    expect(fallback.name).toBe("Single-Leg Romanian Deadlift");
    expect(fallback.emergency).toBe(true);
    expect(fallback.activation).toBe(false);
    const db = resolveSlot({ id: "db-rdl", name: "DB Romanian Deadlift", sets: 3, reps: "8-10", prog: "double" }, bands);
    expect(db?.name).toBe("Band Romanian Deadlift");
  });

  it("KB Goblet Jump Squat: ohne Freigewicht regulär Squat Jump (1.84), leise Bodyweight Squat", () => {
    const jump = resolved("ke-g-5", bare);
    expect(jump.name).toBe("Squat Jump");
    expect(jump.emergency).toBeFalsy();
    expect(jump.reps).toBe("AMRAP");
    expect(jump.original).toBe("KB Goblet Jump Squat");
    const lowImpact = resolved("ke-g-5", quiet);
    expect(lowImpact.name).toBe("Bodyweight Squat");
    expect(lowImpact.emergency).toBe(true);
    expect(lowImpact.activation).toBe(true);
  });

  it("Curls und Rear Delts: Bandlösung vor nicht lastgleichem Notfall", () => {
    expect(resolved("ke-z-3", bands).name).toBe("Band Curl");
    const curl = resolved("ke-z-3", bare);
    expect(curl.name).toBe("Self-Resisted Curl");
    expect(curl.emergency).toBe(true);
    expect(curl.activation).toBe(true);
    expect(resolved("ke-z-4", bands).name).toBe("Band Face Pull");
    const rear = resolved("ke-z-4", bare);
    expect(rear.name).toBe("Y-T-W (Prone)");
    expect(rear.activation).toBe(true);
  });

  it("DB Wrist Curl: Band Reverse Curl vor Wrist Prep; Wrist Prep bleibt als Notfall sichtbar", () => {
    expect(resolved("ke-z-5", bands).name).toBe("Band Reverse Curl");
    const fallback = resolved("ke-z-5", bare);
    expect(fallback.name).toBe("Wrist Prep");
    expect(fallback.replaced).toBe(true);
    expect(fallback.emergency).toBe(true);
    expect(fallback.activation).toBe(true);
    expect(fallback.original).toBe("DB Wrist Curl");
  });

  it("Ring Push-Up: Band Push-Up, dann Deficit mit Erhöhung, sonst Push-Up", () => {
    expect(resolved("ke-d-3", bands).name).toBe("Band Push-Up");
    expect(resolved("ke-d-3", deficit).name).toBe("Push-Up (Deficit)");
    const fallback = resolved("ke-d-3", bare);
    expect(fallback.name).toBe("Push-Up");
    expect(fallback.emergency).toBe(true);
    expect(fallback.activation).toBe(false);
  });

  it("Ein Ersatz erbt weder Burpee-Timer noch Messpunkt oder Originalanleitung", () => {
    // Seit 1.92 kein wöchentlicher Burpee-Slot mehr bei Kensei; die Erbregeln gelten weiter für jeden Slot dieser Art
    const slot: Slot = { id: "ke-z-6", name: "Burpees in 60 s", sets: 1, reps: "AMRAP", prog: "reps", amrapSeconds: 60, checkpoint: "t-burpees", note: "4 s Countdown, dann 60 s." } as Slot;
    const original = resolveSlot(slot, bare)!;
    expect(original.name).toBe("Burpees in 60 s");
    expect(original.amrapSeconds).toBe(60);
    expect(original.checkpoint).toBe("t-burpees");
    const fallback = resolveSlot(slot, quiet)!;
    expect(fallback.name).toBe("Mountain Climber");
    expect(fallback.amrapSeconds).toBeUndefined();
    expect(fallback.checkpoint).toBeUndefined();
    expect(fallback.note).toBeUndefined();
    const swapped = resolveSlot(slot, bare, false, "Push-Up")!;
    expect(swapped.amrapSeconds).toBeUndefined();
    expect(swapped.checkpoint).toBeUndefined();
    expect(swapped.note).toBeUndefined();
  });

  it("Hanging Leg Raise nutzt die vorhandene Reise-Variante als Hold", () => {
    const fallback = resolved("ke-z-2b", bare);
    expect(fallback.name).toBe("Hollow Hold");
    expect(fallback.kind).toBe("hold");
    expect(fallback.prog).toBe("hold");
  });
});

describe("Verfügbarkeit und manuelle Swaps (1.82)", () => {
  it("keine aktive Karte und keine Leiterstufe verletzt das Equipment-Profil", () => {
    const studio = { ...EQUIPMENT_PRESETS[0].make(), id: "studio" };
    const home = { ...EQUIPMENT_PRESETS[1].make(), id: "home" };
    const tight = { ...bands, id: "tight", tight: true };
    const profiles = [studio, home, bands, bare, quiet, tight];
    let checks = 0;
    const gaps: string[] = [];
    const slotsOf = (f: Focus): Slot[] => [...Object.values(f.roles), ...(f.two_day ?? [])].flatMap((role) => role.blocks.flatMap((b) =>
      b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : b.type === "contrast" ? [b.heavy, b.explosive] : []));
    for (const f of FOCI) for (const s of slotsOf(f)) for (const p of profiles) {
      const r = resolveSlot(s, p);
      if (!r) { gaps.push(`${f.id}/${s.id}/${p.id}`); continue; }
      checks++;
      expect(available(r.name, p)).toBe(true);
      expect(r.missingEquipment).toBe(false);
      for (const name of r.ladder ?? []) expect(available(name, p)).toBe(true);
    }
    expect(gaps).toEqual([]);
    expect(checks).toBeGreaterThan(1000);
  });

  it("verfügbare manuelle Swaps gewinnen; nicht verfügbare bleiben nur ein Hinweis", () => {
    const slot = kenseiSlot("ke-z-3");
    const swapped = resolveSlot(slot, bands, false, "Band Row");
    expect(swapped?.name).toBe("Band Row");
    expect(swapped?.swapped).toBe(true);
    expect(swapped?.replaced).toBe(false);
    const unavailable = resolveSlot(slot, bands, false, "DB Fly");
    expect(unavailable?.name).toBe("Band Curl");
    expect(unavailable?.swapUnavailable).toBe("DB Fly");
    expect(available(unavailable!.name, bands)).toBe(true);
  });

  it("Notfalllösungen werden nicht als gleichwertige manuelle Swap-Option angeboten", () => {
    const r = resolved("ke-z-3", bands);
    const names = swapOptions(r, bare).map((x) => x.name);
    expect(names).not.toContain("Self-Resisted Curl");
    expect(names).not.toContain("Wrist Prep");
  });
});

describe("Kurzhantel und Kettlebell (1.83.2)", () => {
  const kbOnly: EquipmentProfile = { ...bands, id: "kb", kettlebells: [16] };
  const dbOnly: EquipmentProfile = { ...bands, id: "db", dumbbells: [8, 12, 16] };

  it("Eine einzelne Kettlebell macht keine Kurzhantel-Übung verfügbar", () => {
    expect(available("DB Romanian Deadlift", kbOnly)).toBe(false);
    const r = resolved("ke-g-4", kbOnly);
    expect(r.name).toBe("KB Romanian Deadlift");
    expect(r.equip).toBe("kettlebell");
  });

  it("Ganz ohne Freigewichte bleibt der Ganzkörper-Tag frei von DB- und KB-Karten", () => {
    for (const id of ["ke-g-4", "ke-g-5"]) {
      const r = resolved(id, bands);
      expect(["dumbbell", "kettlebell"]).not.toContain(r.equip);
    }
  });

  it("Kurzhanteln springen für Kettlebell-Übungen ohne eigenen DB-Zwilling ein", () => {
    expect(available("KB Swing", dbOnly)).toBe(true);
    expect(available("DB Romanian Deadlift", dbOnly)).toBe(true);
    // Mit Zwilling im Katalog läuft die Übung unter ihrem ehrlichen Namen (1.84)
    expect(available("KB Goblet Squat", dbOnly)).toBe(false);
  });
});

describe("Ersatzleiter Freigewicht (1.84)", () => {
  const kb: EquipmentProfile = { ...bands, id: "kb", kettlebells: [16] };
  const db: EquipmentProfile = { ...bands, id: "db", dumbbells: [16] };
  const vest: EquipmentProfile = { ...bands, id: "vest", vest: [10] };

  it("KB Goblet Jump Squat → DB Goblet Jump Squat → Squat Jump (mit Weste beladbar) → leise Bodyweight Squat", () => {
    expect(resolved("ke-g-5", kb).name).toBe("KB Goblet Jump Squat");
    const d = resolved("ke-g-5", db);
    expect(d.name).toBe("DB Goblet Jump Squat");
    expect(d.equip).toBe("dumbbell");
    expect(d.chain).toEqual(["DB Goblet Jump Squat", "DB Goblet Squat", "Bodyweight Squat", "Bodyweight Squat (Assisted)"]);
    const v = resolved("ke-g-5", vest);
    expect(v.name).toBe("Squat Jump");
    expect(EXERCISES["Squat Jump"].weighted).toBe(true);
    expect(loadScale(vest, "plate")).toBeTruthy();
    const b = resolved("ke-g-5", bands);
    expect(b.name).toBe("Squat Jump");
    expect(b.chain).toEqual(["Squat Jump", "Bodyweight Squat", "Bodyweight Squat (Assisted)"]);
    expect(loadScale(bands, "plate")).toBeNull();
  });

  it("Zwilling vor den Ordensvarianten mit weniger Equipment: Monk KB Goblet Squat zu Hause als DB Goblet Squat", () => {
    const home = EQUIPMENT_PRESETS[1].make();
    const block = FOCUS_BY_ID.monk.two_day![0].blocks[0];
    if (block.type !== "single") throw new Error("Slot fehlt");
    expect(resolveSlot(block.slot, home)?.name).toBe("DB Goblet Squat");
  });
});
