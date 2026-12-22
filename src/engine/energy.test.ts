import { describe, expect, it } from "vitest";
import { FOCUS_BY_ID } from "../data";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import type { AppState, Slot } from "../types";
import { beastClass, drillPool, pickBeast, roleDrills } from "./plan";
import { focusFor } from "./weekplan";
import { estimateRole } from "./duration";
import { resolveSlot } from "./resolve";

const gym = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
const home = { ...EQUIPMENT_PRESETS[1].make(), id: "h" };
function assassin(extra: Partial<AppState> = {}): AppState {
  const s = emptyState();
  return {
    ...s, equipment: [gym, home], schedule: { Mo: "g", Di: "g", Mi: "h", Do: "h", Fr: "g" },
    plan: [{ id: "b1", focusId: "assassin", label: "x", start: "2026-09-21", end: "2026-11-29", load: "high", travel: false }],
    ...extra,
  };
}
// Cardio-Erhalt (1.93) hat eigene Regeln und ersetzt hier die Bonus-Bestie: geprüft wird die Bestie aus dem Orden
const beastBlocks = (s: AppState, rk: string) => { const own = focusFor(s, s.plan[0], 1)!.roles[rk].blocks.filter((b) => b.type === "beast" && !b.cardioKeep); return own.length ? own : FOCUS_BY_ID[s.plan[0].focusId].roles[rk].blocks.filter((b: { type: string }) => b.type === "beast"); };

describe("Warm-up und Cool-down anpassen", () => {
  it("entfernt und ergänzt dauerhaft für diesen Tag, die Dauer folgt", () => {
    const s0 = assassin();
    const r0 = focusFor(s0, s0.plan[0], 1)!.roles.kraft_a;
    const wu0 = roleDrills(r0, "wu", gym, s0.user, 1);
    const extra = drillPool("wu", gym).find((d) => !wu0.some((x) => x.id === d.id))!;
    const s = assassin({ drillEdits: { "assassin:kraft_a": { wu: { off: [wu0[0].id], add: [extra.id] } } } });
    const r = focusFor(s, s.plan[0], 1)!.roles.kraft_a;
    const wu = roleDrills(r, "wu", gym, s.user, 1);
    expect(wu.some((d) => d.id === wu0[0].id)).toBe(false);
    expect(wu.at(-1)!.id).toBe(extra.id);
    // anderer Tag bleibt unberührt
    expect(roleDrills(focusFor(s, s.plan[0], 1)!.roles.kraft_b, "wu", gym, s.user, 1)).toEqual(roleDrills(focusFor(s0, s0.plan[0], 1)!.roles.kraft_b, "wu", gym, s0.user, 1));
    // alles entfernt: Warm-up kürzer
    const sAll = assassin({ drillEdits: { "assassin:kraft_a": { wu: { off: wu0.map((d) => d.id), add: [] } } } });
    expect(estimateRole(focusFor(sAll, sAll.plan[0], 1)!.roles.kraft_a, gym).warmup).toBe(0);
  });
  it("Cool-down-Katalog und Warm-up-Katalog sind getrennt", () => {
    const cd = drillPool("cd"), wu = drillPool("wu");
    expect(cd.length).toBeGreaterThan(0);
    expect(cd.some((d) => wu.some((w) => w.id === d.id))).toBe(false);
  });
});

describe("Bestien an Tag 5 und Energie", () => {
  it("−1 Satz ändert die Plagen am Bonustag nicht", () => {
    const s = assassin();
    for (const b of beastBlocks(s, "bonus")) for (let w = 1; w <= 9; w++) {
      if (b.type !== "beast") continue;
      const o = { blockId: "b1", week: w, profile: home, state: s, downgrade: false };
      expect(pickBeast(b, { ...o, reduced: true })?.id).toBe(pickBeast(b, { ...o, reduced: false })?.id);
    }
  });
  it("viel Energie: Bestie eine Klasse länger, bei −1 Satz wirkungslos", () => {
    const s = assassin();
    let longer = 0;
    for (const b of beastBlocks(s, "bonus")) for (let w = 1; w <= 9; w++) {
      if (b.type !== "beast") continue;
      const o = { blockId: "b1", week: w, profile: home, state: s, downgrade: false, reduced: false };
      const n = pickBeast(b, o)!, x = pickBeast(b, { ...o, boost: true })!;
      expect(beastClass(n.minutes)).toBe("plage");
      if (x.minutes > n.minutes) longer++;
      expect(pickBeast(b, { ...o, reduced: true, boost: true })?.id).toBe(pickBeast(b, { ...o, reduced: true })?.id);
    }
    // 1.64: Assassins Bonus hat nur noch eine Bestie (vorher zwei)
    expect(longer).toBeGreaterThan(6);
  });
});

describe("Defizit braucht Griffe", () => {
  it("ohne Griffe: Banded Push-Up, ohne Band: Push-Up mit einem Satz mehr", async () => {
    const { resolveSlot } = await import("./resolve");
    const reise = EQUIPMENT_PRESETS[2].make();
    const slot = { id: "t", name: "Push-Up (Deficit)", sets: 3, reps: "AMRAP", prog: "reps" as const };
    const bare = { ...reise, dumbbells: [], kettlebells: [], has: { ...reise.has, rings: false, handles: false } };
    expect(resolveSlot(slot, { ...bare, bands: ["leicht"] })).toMatchObject({ name: "Band Push-Up", sets: 3, missingEquipment: false });
    expect(resolveSlot(slot, { ...bare, bands: [] })).toMatchObject({ name: "Push-Up", sets: 4, missingEquipment: false });
    expect(resolveSlot(slot, { ...bare, has: { ...bare.has, handles: true } })?.name).toBe("Push-Up (Deficit)");
    expect(resolveSlot(slot, { ...bare, has: { ...bare.has, rings: true } })?.name).toBe("Push-Up (Deficit)");
    // Leiter: Stufe wird getauscht, Länge bleibt
    const lad = { id: "l", name: "Push-Up", sets: 3, reps: "10-25", prog: "ladder" as const, ladder: ["Push-Up", "Push-Up (Deficit)", "Archer Push-Up"] };
    expect(resolveSlot(lad, { ...bare, bands: [], tier: "gym" as const })?.ladder).toEqual(["Push-Up", "Push-Up", "Archer Push-Up"]);
  });
});

describe("Geführt bei hoher Last: Hälfte des Tages", () => {
  it("Assassin Kraft B bei hoher Last: Swing und Cossack Squat bleiben frei, höchstens der Dip wird geführt", async () => {
    const { FOCUS_BY_ID } = await import("../data");
    const { guidedKeys, resolveSlot } = await import("./resolve");
    const role = FOCUS_BY_ID.assassin.roles.kraft_b;
    const list = role.blocks.flatMap((b, g) => (b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : []).map((s) => ({ s, group: b.type === "superset" ? g : undefined })))
      .map(({ s, group }) => ({ r: resolveSlot(s, gym)!, contrast: false, group }));
    expect([...guidedKeys(list, gym)].every((k) => k.endsWith("|Dip"))).toBe(true);
  });
});

describe("Rückmeldung „Zu schwer“", () => {
  it("wirkt wie „Schwer“ mit der nachgefragten Zahl, zweimal hintereinander nimmt 5 % weg", async () => {
    const { advance } = await import("./progression");
    const { resolveSlot } = await import("./resolve");
    const r = resolveSlot({ id: "t", name: "Leg Press", sets: 3, reps: "10-12", prog: "double" }, gym)!;
    const st0 = { weight: 100, target: 12, stage: 0, fb: [], topHits: 0, updated: "" };
    const e = (fb: "zuschwer") => ({ key: r.key, slotId: "t", name: r.name, prog: r.prog, feedback: fb, sets: [12, 12, 7].map((reps) => ({ done: true, reps, weight: 100 })) });
    const s1 = advance(r, st0, e("zuschwer"), gym, "2026-10-12");
    expect(s1.weight).toBeLessThan(100); // 7 ≤ 10 − 2: eine Stufe runter
    const s2 = advance(r, { ...st0, fb: ["zuschwer"] }, { ...e("zuschwer"), sets: [12, 12, 11].map((reps) => ({ done: true, reps, weight: 100 })) }, gym, "2026-10-13");
    expect(s2.weight).toBeLessThan(100); // zweimal hart
    expect(s2.fb.at(-1)).toBe("zuschwer");
  });
});

describe("Orte ohne Kategorie (0.45)", () => {
  const slot = (x: Partial<Slot> & { name: string }): Slot => ({ id: "t", sets: 3, reps: "5", prog: "double", ...x });
  it("nimmt die Übung des Ordens, wenn das Equipment reicht, sonst die nächste Variante", () => {
    const s = slot({ name: "DB Row (Chest-Supported)", home: "DB Single-Arm Row" });
    expect(resolveSlot(s, home)?.name).toBe("DB Row (Chest-Supported)");
    expect(resolveSlot(s, { ...home, has: { ...home.has, bench: false } })?.name).toBe("DB Single-Arm Row");
  });
  it("Dip braucht Barren: zuhause Ringe, sonst Chair Dip", () => {
    const s = slot({ name: "Dip", home: "Ring Dip", reps: "8-12" });
    expect(resolveSlot(s, gym)?.name).toBe("Dip");
    expect(resolveSlot(s, { ...home, has: { ...home.has, rings: true } })?.name).toBe("Ring Dip");
    expect(resolveSlot(s, home)?.name).toBe("Chair Dip");
  });
  it("Zusatzlast ohne Weste: eigene Fassung des Ordens, sonst ohne Last", () => {
    const own = slot({ name: "Pull-Up", load: "plate", home: { name: "Pull-Up", reps: "AMRAP-2" } });
    expect(resolveSlot(own, home)?.reps).toBe("AMRAP-2");
    expect(resolveSlot(own, { ...home, vest: [10] })?.reps).toBe("5");
    const plain = slot({ name: "Pull-Up", load: "plate", home: "Band Pulldown" });
    const r = resolveSlot(plain, home)!;
    expect([r.name, r.equip]).toEqual(["Pull-Up", "bodyweight"]);
  });
});
