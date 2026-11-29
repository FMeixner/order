import { describe, expect, it } from "vitest";
import { FOCUS_BY_ID } from "../../data";
import { EQUIPMENT_PRESETS, emptyState } from "../../store";
import { musclesOf } from "../../engine/volume";
import { resolveSlot, toGuided } from "../../engine/resolve";
import { collectItems } from "./items";

const gym = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
const mk = (extra: object) => ({ id: "b1", focusId: "slayer", label: "", start: "2026-11-16", end: "2027-01-24", load: "medium" as const, travel: false, ...extra });
const at = (b: ReturnType<typeof mk>, roleKey: string, extraState: object = {}, focus = "slayer") => {
  const st = { ...emptyState(), equipment: [gym], plan: [b], ...extraState };
  return collectItems({ state: st, block: b, focus: FOCUS_BY_ID[focus], week: 1, roleKey, profile: gym, date: "2026-11-21", reduced: false } as never);
};
const names = (items: ReturnType<typeof collectItems>) => items.flatMap((x) => x.resolved.map((r) => r.name));

describe("Seiten ausgleichen (1.51)", () => {
  it("ohne Option bleibt alles beidseitig", () => {
    expect(names(at(mk({}), "kraft_contrast"))).toContain("Seated Leg Curl");
  });
  it("mit Option: Beinbeuger einseitig mit Hinweis, Hauptübungen bleiben", () => {
    const n = at(mk({ unilateral: true }), "kraft_contrast");
    const all = n.flatMap((x) => x.resolved);
    const uni = all.find((r) => r.name === "Single-Leg Seated Leg Curl");
    expect(uni?.note).toMatch(/schwächere Seite zuerst/);
    expect(names(n)).toContain("Back Squat");
    expect(names(n)).not.toContain("Seated Leg Curl");
  });
  it("höchstens eine je Körperhälfte und Einheit", () => {
    const b = { ...mk({ unilateral: true }), focusId: "gladiator" };
    const n = names(at(b, "lasten", {}, "gladiator"));
    expect(n.filter((x) => x === "1-Arm DB Row" || x === "Goblet Reverse Lunge").length).toBeLessThanOrEqual(2);
  });
  it("die einseitige Beinbeuger-Übung zählt für die Beinbeuger", () => {
    expect(Object.keys(musclesOf("Single-Leg Seated Leg Curl")).length).toBeGreaterThan(0);
  });
});

describe("Slayer Samstag: dynamische Beine, Plage (1.51.14)", () => {
  const b = mk({});
  const has = (x: { resolved: { name: string }[] }, part: string) => x.resolved.some((r) => r.name.includes(part));
  it("keine Alt-Wahl, Plage am Ende, Waden direkt hinter dem Quad-Slot", () => {
    const items = at(b, "wochenende_kondition");
    expect(items.some((x) => (x as { alt?: unknown }).alt)).toBe(false);
    expect(items[items.length - 1].block.type).toBe("beast");
    const ip = items.findIndex((x) => has(x, "Pistol Squat"));
    const ic = items.findIndex((x) => has(x, "Deficit Calf Raise"));
    expect(ip).toBeGreaterThanOrEqual(0);
    expect(ic).toBeGreaterThan(ip);
  });
  it("Rumpf als Kontrastpaar: erst Plate Cocoon, 20 s, dann Jackknife, 1 Min Pause", () => {
    const items = at(b, "wochenende_kondition");
    const c = items.find((x) => (x.block as { type?: string }).type === "contrast" && has(x, "Plate Cocoon"));
    expect(c).toBeDefined();
    const blk = c!.block as { type: string; transfer: number; rest: number };
    expect(blk.transfer).toBe(20);
    expect(blk.rest).toBe(60);
    expect(c!.resolved[0].name).toBe("Plate Cocoon");
    expect(c!.resolved[1].name).toBe("Jackknife");
  });
  it("Pistol wird bei hoher Last geführt, Zuhause bleibt sie frei", () => {
    const slot = { id: "w-sa-2", name: "Pistol Squat (Box)", sets: 3, reps: "3-6/Seite", prog: "ladder", ladder: ["Pistol Squat (Box)", "Pistol Squat (Gegengewicht)", "Pistol Squat"], guided: "high" } as never;
    expect(toGuided(resolveSlot(slot, gym)!, gym)?.name).toBe("Single-Leg Leg Extension");
    const home = { ...EQUIPMENT_PRESETS[1].make(), id: "h" };
    expect(toGuided(resolveSlot(slot, home)!, home)).toBeNull();
  });
});
