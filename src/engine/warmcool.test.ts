import { describe, expect, it } from "vitest";
import { DRILL_LISTS, FOCUS_BY_ID } from "../data";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import type { Role } from "../types";
import { coolDrills, isHardEnd, roleDrills } from "./plan";
import { warmupKeys } from "./warmup";
import { halfOf } from "./warmup";
import { isStrength } from "./slots";

describe("Warm-up und Cool-down (1.5)", () => {
  it("Warm-up-Listen enthalten keine Kraft- oder Aufbauübungen", () => {
    for (const gone of ["neck_complex", "core_prep", "db_er", "muscleup_tech"]) expect(DRILL_LISTS[gone]).toBeUndefined();
    for (const f of Object.values(FOCUS_BY_ID)) for (const r of Object.values(f.roles)) for (const l of r.warmup ?? []) if (l !== "auto") expect(DRILL_LISTS[l], `${f.id}: ${l}`).toBeDefined();
  });
  it("Cool-down: große Dehnungen 45–60 s", () => {
    for (const l of ["cd_general", "cd_upper", "cd_lower"]) for (const d of DRILL_LISTS[l]) if (d.mode === "hold") expect(d.value).toBeGreaterThanOrEqual(45);
  });
  it("Oberkörpertag dehnt den Oberkörper, Unterkörpertag den Unterkörper", () => {
    expect(FOCUS_BY_ID.knight.roles.push.cooldown).toEqual(["cd_upper"]);
    expect(FOCUS_BY_ID.knight.roles.legs.cooldown).toEqual(["cd_lower"]);
  });
  it("Ohne Black Roll: Brustwirbelsäule im Stehen statt auf der Rolle", () => {
    const user = emptyState().user;
    const role = { ...FOCUS_BY_ID.barbarian.roles.oben_b, drillEdit: undefined };
    const base = EQUIPMENT_PRESETS[0].make();
    const p = { ...base, has: { ...base.has, roll: false } };
    const names = roleDrills(role, "wu", p, user, 1).map((d) => d.name);
    expect(names.some((n) => n.includes("Foamroller"))).toBe(false);
    expect(names.some((n) => n.includes("im Stehen"))).toBe(true);
  });
});

describe("Isolation zum Einstieg", () => {
  it("Knight Vorderseite A beginnt mit Cable Lateral Raise, dann Schulterdrücken", () => {
    const bl = FOCUS_BY_ID.knight.roles.push.blocks;
    expect(bl[0].type === "single" && bl[0].slot.name).toBe("Cable Lateral Raise");
    expect(bl[1].type === "single" && bl[1].slot.name).toBe("Smith Machine Shoulder Press");
  });
  it("höchstens zwei Isolationsübungen vor der ersten Grundübung", () => {
    for (const f of Object.values(FOCUS_BY_ID)) for (const [k, r] of Object.entries(f.roles)) {
      const singles = r.blocks.filter((b) => b.type === "single" || b.type === "superset" || b.type === "contrast");
      const firstCompound = singles.findIndex((b) => b.type !== "single" || (isStrength(b.slot) && !!halfOf(b.slot.name)));
      if (firstCompound > 0) expect(firstCompound, `${f.id}.${k}`).toBeLessThanOrEqual(2);
    }
  });
  it("Isolation vorweg spart einen Aufwärmsatz", () => {
    const row = { key: "row", name: "BB Row", kind: "strength" as const, equip: "barbell" as const, loadable: true, reps: "8", prog: "double" as const };
    const curl = { key: "curl", name: "Cable Curl", kind: "strength" as const, equip: "cable" as const, loadable: true, reps: "12", prog: "double" as const };
    expect(warmupKeys([row], () => 60).get("row")).toBe(1);
    expect(warmupKeys([curl, row], () => 60).get("row")).toBeUndefined();
    expect(warmupKeys([curl, row], () => 90).get("row")).toBe(1);
  });
});

describe("Ausklang (1.29)", () => {
  const user = emptyState().user;
  const p = EQUIPMENT_PRESETS[0].make();
  const slot = { id: "s1", name: "BB Bench Press", sets: 3, reps: "8-10" };
  const role = (blocks: Role["blocks"]): Role => ({ name: "Test", location: "gym", minutes: 45, cooldown: ["cd_upper"], blocks });
  it("seit 1.51.8 kein lockeres Gehen mehr vorneweg, auch nach harter Bestie", () => {
    const r = role([{ type: "single", slot }, { type: "beast", id: "x" }]);
    expect(isHardEnd(r, 1)).toBe(true);
    expect(coolDrills(r, p, user, 1).some((d) => d.id === "cd-walk")).toBe(false);
  });
  it("Bauchatmung aus der Bibliothek: Minuten aus dem Profil, Standard 3, ganz am Ende", () => {
    const r = { ...role([{ type: "single", slot }]), drillEdit: { cd: { off: [], add: ["cd-belly"] } } } as Role;
    const cd = coolDrills(r, p, user, 1);
    expect(cd[cd.length - 1]).toMatchObject({ id: "cd-belly" });
    expect(cd[cd.length - 1].groups[0].value).toBe(180);
    expect(coolDrills(r, p, { ...user, breathMin: 5 }, 1).at(-1)!.groups[0].value).toBe(300);
    expect(coolDrills(role([{ type: "single", slot }]), p, user, 1).some((d) => d.id === "cd-belly")).toBe(false);
  });
  it("Finisher nur in seiner Woche (only: A)", () => {
    const r = role([{ type: "superset", slots: [slot, { ...slot, id: "s2" }], finisher: { pool: ["huldra"], only: "A" } }]);
    expect(isHardEnd(r, 1)).toBe(true);
    expect(isHardEnd(r, 2)).toBe(false);
  });
});

describe("Warm-up und Cool-down des Tages (1.60): schlank, passend, engere Seite hält länger", () => {
  const user = emptyState().user;
  const gym = { ...EQUIPMENT_PRESETS[0].make(), has: { ...EQUIPMENT_PRESETS[0].make().has, sprint: false } };
  const wu = (rk: string, p = gym, mob = {}) => roleDrills({ ...FOCUS_BY_ID.slayer.roles[rk], drillEdit: undefined }, "wu", p, user, 1, mob);
  const cd = (rk: string, mob = {}) => roleDrills({ ...FOCUS_BY_ID.slayer.roles[rk], drillEdit: undefined }, "cd", gym, user, 1, mob);
  it("höchstens vier Übungen im Warm-up, Cool-down zwei Halte", () => {
    for (const rk of Object.keys(FOCUS_BY_ID.slayer.roles)) {
      expect(wu(rk).length, rk).toBeLessThanOrEqual(4);
      expect(cd(rk).length, rk).toBeLessThanOrEqual(2);
    }
  });
  it("Oberkörpertag (Slayer Mo): nichts am Unterkörper; am Schluss High Jumps ohne Sprintstrecke, Sprint mit", () => {
    const n = wu("kraft_a").map((d) => d.name);
    expect(n).toContain("Türrahmen-Dehnung");
    expect(n.join()).not.toMatch(/Kneeling Knight|Frosch|90\/90|Knee-to-Wall/);
    expect(n.at(-1)).toBe("High Jumps");
    expect(wu("kraft_a", { ...gym, has: { ...gym.has, sprint: true } }).at(-1)!.name).toBe("Sprint 2 × 40 m");
  });
  it("Kraft Kontrast (Fr): Sprunggelenk und Hüftscharnier für Kniebeuge und Kreuzheben", () => {
    const n = wu("kraft_contrast").map((d) => d.name);
    expect(n).toContain("Knee-to-Wall (Sprunggelenk)");
    expect(n.join()).toMatch(/Squat to Toe Touch|90\/90/);
  });
  it("Leise: keine Sprungvorbereitung", () => {
    expect(wu("kraft_contrast", { ...gym, quiet: true }).map((d) => d.id)).not.toContain("wu-askip");
  });
  it("engere Schulter (Hand unten): Cross-Body im Warm-up, Handtuch im Cool-down, rechts zuerst und länger, ohne Extra-Satz", () => {
    const mob = { shoulder: { side: "rechts" as const, where: "unten" as const, diff: 8 } };
    const cb = wu("kraft_a", gym, mob).find((d) => d.id === "wu-crossbody")!;
    expect(cb.groups[0].label).toMatch(/^Rechts/);
    expect(cb.groups[0].value).toBeGreaterThan(cb.groups[1].value);
    expect(cb.groups.every((g) => g.sets === 1)).toBe(true);
    const tw = cd("kraft_a", mob).find((d) => d.id === "cd-towel")!;
    expect(tw.groups[0].label).toMatch(/^rechte Hand unten/);
  });
});
