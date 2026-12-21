import { describe, expect, it } from "vitest";
import { FOCUS_BY_ID } from "../../data";
import { EQUIPMENT_PRESETS, emptyState } from "../../store";
import { collectItems, isIsolation } from "./items";
import { available } from "../../engine/resolve";

describe("Ohne verfügbare Übung entfällt die Karte sichtbar (1.82)", () => {
  it("ganz ohne Gerät: kuratierte Ersatzketten retten die Karte, keine nicht verfügbare Übung bleibt aktiv", () => {
    const base = EQUIPMENT_PRESETS[0].make();
    const bare = { ...base, id: "x", name: "Nichts", dumbbells: [], kettlebells: [], barbell: null, bands: [], vest: [],
      has: Object.fromEntries(Object.keys(base.has).map((k) => [k, false])) as typeof base.has };
    const s = emptyState();
    const b = { id: "b1", focusId: "slayer", label: "", start: "2026-11-16", end: "2027-01-24", load: "medium" as const, travel: false };
    const items = collectItems({ state: { ...s, equipment: [bare], plan: [b] }, block: b, focus: FOCUS_BY_ID.slayer, week: 1, roleKey: "arme_kurz", profile: bare, date: "2026-11-17", reduced: false } as never);
    // Die kuratierten Notfallketten retten hier auch die Isolation; sichtbar bleibt der Ersatz, nicht das ursprüngliche Gerät.
    expect(items.flatMap((x) => x.resolved).some((r) => r.replaced)).toBe(true);
    expect(items.flatMap((x) => x.resolved).every((r) => available(r.name, bare))).toBe(true);
    expect(items.flatMap((x) => x.resolved).filter((r) => r.missingEquipment)).toEqual([]);
  });
  it("eine echte Kataloglücke wird als entfallene Originalübung gemeldet, nicht als aktive Karte", () => {
    const bare = { ...EQUIPMENT_PRESETS[2].make(), id: "bare", bands: [] };
    const s = emptyState();
    const b = { id: "b1", focusId: "slayer", label: "", start: "2026-11-16", end: "2027-01-24", load: "medium" as const, travel: false };
    const base = FOCUS_BY_ID.slayer;
    const focus = { ...base, roles: { ...base.roles, arme_kurz: { ...base.roles.arme_kurz, blocks: [
      { type: "single" as const, slot: { id: "gap", name: "DB Single-Arm Row", sets: 3, reps: "8-12", prog: "double" as const } },
    ] } } };
    const items = collectItems({ state: { ...s, equipment: [bare], plan: [b] }, block: b, focus, week: 1, roleKey: "arme_kurz", profile: bare, date: "2026-11-17", reduced: false } as never);
    expect(items.flatMap((x) => x.resolved)).toEqual([]);
    expect(items.flatMap((x) => x.dropped ?? [])).toEqual(["DB Single-Arm Row"]);
  });
  it("Mehrgelenkübungen sind keine Isolation", () => {
    expect(isIsolation("DB Hammer Curl")).toBe(true);
    expect(isIsolation("BB Bench Press")).toBe(false);
  });
});
