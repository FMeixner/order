import { describe, expect, it } from "vitest";
import { FOCUS_BY_ID } from "../data";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import type { AppState, Block, EquipmentProfile, Focus, PlanBlock } from "../types";
import { collectItems } from "../ui/session/items";
import { AXIS_ORDER, orderProfile } from "./axes";
import { setSkip, toggleMod } from "./dayadj";
import { setDeload } from "./deload";
import { estimateRole } from "./duration";
import { dayRoleMap } from "./plan";
import { SLOT_BUDGET } from "./sharpen";
import { focusFor } from "./weekplan";

const gym = { ...EQUIPMENT_PRESETS[0].make(), id: "gym" };
const home = { ...EQUIPMENT_PRESETS[1].make(), id: "home" };
const travel = { ...EQUIPMENT_PRESETS[2].make(), id: "travel" };
const equipment = [gym, home, travel];
const schedule = { Mo: "home", Di: "gym", Do: "home", Fr: "home" };
const block: PlanBlock = { id: "b", focusId: "kensei", label: "Schwerpunkt-Test", start: "2026-12-21", end: "2027-02-15", load: "medium", travel: false };

function setup(extra: object = {}, focusId = "kensei"): { state: AppState; b: PlanBlock } {
  const b = { ...block, focusId, ...extra } as PlanBlock;
  const state: AppState = {
    ...emptyState(), user: { ...emptyState().user, skills: [] }, equipment,
    schedule: { ...schedule }, plan: [b],
  };
  return { state, b };
}

type SharpenBlock = Extract<Block, { type: "module" }>;
const sharpenBlocks = (f: Focus, role?: string) => Object.entries(f.roles).flatMap(([rk, r]) =>
  (role && rk !== role ? [] : r.blocks.filter((b): b is SharpenBlock => b.type === "module" && b.module === "sharpen").map((block) => ({ role: rk, block }))));
const profileFor = (state: AppState, b: PlanBlock, f: Focus, role: string): EquipmentProfile => {
  const day = dayRoleMap(state, b, f, 1).find((d) => d.role === role);
  const pid = state.profileFor?.[`b:1:${role}`] ?? day?.profileId;
  return state.equipment.find((p) => p.id === pid) ?? home;
};
const itemsFor = (state: AppState, b: PlanBlock, f: Focus, role: string, reduced = false) => collectItems({
  state, block: b, focus: f, week: 1, roleKey: role, profile: profileFor(state, b, f, role), date: "2026-12-21", reduced,
} as never);
const skillCards = (state: AppState, b: PlanBlock, f: Focus, role: string, reduced = false) =>
  itemsFor(state, b, f, role, reduced).filter((x) => x.fill?.startsWith("Schwerpunkt: Skill"));
const skillSets = (state: AppState, b: PlanBlock, f: Focus, role: string, reduced = false) =>
  skillCards(state, b, f, role, reduced).flatMap((x) => x.resolved.map((r) => r.sets));
const capOf = (f: Focus, role: string) => f.roles[role].cap ?? Math.max(f.roles[role].minutes, f.session_min);
const minutesOf = (state: AppState, b: PlanBlock, f: Focus, role: string) => estimateRole(f.roles[role], profileFor(state, b, f, role), state.user, 1).total;
const rounded = (n: number) => Math.round(n * 100) / 100;
const durations = (state: AppState, b: PlanBlock, f: Focus, roles: string[]) => Object.fromEntries(roles.map((rk) => [rk, rounded(minutesOf(state, b, f, rk))]));
const caps = (f: Focus, roles: string[]) => Object.fromEntries(roles.map((rk) => [rk, capOf(f, rk)]));
const rolesOf = (state: AppState, b: PlanBlock, f: Focus) => dayRoleMap(state, b, f, 1).map((d) => d.role);
const weekMinutes = (state: AppState, b: PlanBlock, f: Focus) => rolesOf(state, b, f).reduce((sum, rk) => sum + minutesOf(state, b, f, rk), 0);
const expectWindows = (state: AppState, b: PlanBlock, f: Focus) => {
  for (const rk of rolesOf(state, b, f)) expect(minutesOf(state, b, f, rk), rk).toBeLessThanOrEqual(capOf(f, rk) + 0.01);
};

const roles = ["druecken", "beine_rumpf", "ziehen", "ganzkoerper"];

describe("Manuelle Schwerpunkte mit sichtbarer Wirkung (1.82)", () => {
  it("Automatik bleibt unverändert: keine Vertiefung, kein manueller Finisher, keine Cap-Änderung", () => {
    const { state, b } = setup();
    const f = focusFor(state, b, 1)!;
    expect(sharpenBlocks(f).map((x) => [x.role, x.block.variant])).toEqual(roles.map((rk) => [rk, "skill"]));
    expect(sharpenBlocks(f).every((x) => !x.block.deep)).toBe(true);
    expect(caps(f, roles)).toEqual({ druecken: 50, beine_rumpf: 50, ziehen: 90, ganzkoerper: 60 });
    for (const rk of roles) expect(skillSets(state, b, f, rk).every((n) => n === 2)).toBe(true);
  });

  it("Skill vertieft vorhandene Module von zwei auf drei sichtbare Sätze, ohne Zusatzblock", () => {
    const auto = setup();
    const manual = setup({ sharpen: "skill", sharpenS2: "off" });
    const a = focusFor(auto.state, auto.b, 1)!;
    const f = focusFor(manual.state, manual.b, 1)!;
    for (const rk of roles) {
      expect(sharpenBlocks(f, rk)).toHaveLength(sharpenBlocks(a, rk).length);
      expect(sharpenBlocks(f, rk).every((x) => x.block.variant === "skill" && x.block.deep)).toBe(true);
      expect(skillSets(manual.state, manual.b, f, rk).every((n) => n === 3)).toBe(true);
      expect(skillSets(auto.state, auto.b, a, rk).every((n) => n === 2)).toBe(true);
    }
    expect(durations(manual.state, manual.b, f, roles)).toEqual({ druecken: 53.32, beine_rumpf: 54.54, ziehen: 84.19, ganzkoerper: 58.84 });
    expect(caps(f, roles)).toEqual({ druecken: 55, beine_rumpf: 55, ziehen: 90, ganzkoerper: 60 });
    expectWindows(manual.state, manual.b, f);
    expect(FOCUS_BY_ID.kensei.roles.druecken.cap).toBeUndefined();
  });

  it("Ausdauer setzt genau einen sichtbaren 15-Minuten-Finisher trotz ordens-eigener Skill-Module", () => {
    const { state, b } = setup({ sharpen: "aerob", sharpenS2: "off" });
    const f = focusFor(state, b, 1)!;
    const aerob = sharpenBlocks(f).filter((x) => x.block.variant === "aerob");
    expect(aerob).toHaveLength(1);
    // am kürzesten Tag; seit 1.96 trägt Ganzkörper die gewanderte zweite Bestie, also Drücken
    expect(aerob[0].role).toBe("druecken");
    expect(f.roles.druecken.blocks.at(-1)).toBe(aerob[0].block);
    expect(sharpenBlocks(f).filter((x) => x.block.variant === "skill").every((x) => !x.block.deep)).toBe(true);
    for (const rk of roles) expect(skillSets(state, b, f, rk).every((n) => n === 2)).toBe(true);
    const card = itemsFor(state, b, f, "druecken").find((x) => x.block.type === "module" && x.block.module === "sharpen" && x.block.variant === "aerob");
    expect(card?.drills?.[0]).toMatchObject({ id: "sh-ae-1", name: "Rad oder Rudern im Sprechtempo", value: 900 });
    expect(rounded(minutesOf(state, b, f, "druecken"))).toBe(64.23);
    expect(caps(f, roles)).toEqual({ druecken: 65, beine_rumpf: 50, ziehen: 90, ganzkoerper: 60 });
    expectWindows(state, b, f);
  });

  it("Skill und Ausdauer zusammen behalten beide Wirkungen und erweitern nur die benötigten Fenster", () => {
    const auto = setup();
    const manual = setup({ sharpen: "skill", sharpenS2: "aerob" });
    const a = focusFor(auto.state, auto.b, 1)!;
    const f = focusFor(manual.state, manual.b, 1)!;
    expect(sharpenBlocks(f).filter((x) => x.block.variant === "aerob")).toHaveLength(1);
    expect(sharpenBlocks(f).filter((x) => x.block.variant === "skill" && x.block.deep)).toHaveLength(4);
    for (const rk of roles) expect(skillSets(manual.state, manual.b, f, rk).every((n) => n === 3)).toBe(true);
    expect(durations(manual.state, manual.b, f, roles)).toEqual({ druecken: 69.23, beine_rumpf: 54.54, ziehen: 84.19, ganzkoerper: 58.84 });
    expect(caps(f, roles)).toEqual({ druecken: 70, beine_rumpf: 55, ziehen: 90, ganzkoerper: 60 });
    expectWindows(manual.state, manual.b, f);
    const beast = (state: AppState, b: PlanBlock, focus: Focus) => itemsFor(state, b, focus, "ziehen").flatMap((x) => x.beast ? [x.beast.id] : []);
    expect(beast(manual.state, manual.b, f)).toEqual(beast(auto.state, auto.b, a));
    const extra = (weekMinutes(manual.state, manual.b, f) - weekMinutes(auto.state, auto.b, a)) / weekMinutes(manual.state, manual.b, f);
    expect(extra).toBeLessThan(SLOT_BUDGET + 0.01);
  });

  it("Orden ohne Skill-Module bekommt weiterhin eine normale Skill-Karte, keine Vertiefung und kein neues Cap", () => {
    const { state, b } = setup({ sharpen: "skill", sharpenS2: "off" }, "slayer");
    const f = focusFor(state, b, 1)!;
    const skill = sharpenBlocks(f).filter((x) => x.block.variant === "skill");
    expect(skill.length).toBeGreaterThan(0);
    expect(skill.every((x) => !x.block.deep)).toBe(true);
    for (const { role } of skill) {
      expect(skillSets(state, b, f, role).length).toBeGreaterThan(0);
      expect(skillSets(state, b, f, role).every((n) => n === 2)).toBe(true);
    }
    // Cardio-Erhalt (1.93) erweitert nur das Fenster seines Tages
    // Cardio-Erhalt und gewanderte zweite Bestie (1.96) erweitern nur die Fenster ihrer Tage
    const own = (rk: string, id: string) => FOCUS_BY_ID.slayer.roles[rk]?.blocks.some((x) => x.type === "beast" && x.id === id);
    for (const [rk, r] of Object.entries(f.roles)) if (!r.blocks.some((x) => x.type === "beast" && (x.cardioKeep || !own(rk, x.id)))) expect(r.cap).toBe(FOCUS_BY_ID.slayer.roles[rk]?.cap);
  });

  it("Kurz behält Vorrang: keine drei Skill-Sätze und kein voller Ausdauer-Finisher am Kurztag", () => {
    const initial = setup({ sharpen: "skill", sharpenS2: "aerob" });
    const normal = focusFor(initial.state, initial.b, 1)!;
    for (const rk of roles) {
      const day = dayRoleMap(initial.state, initial.b, normal, 1).find((d) => d.role === rk)!.day;
      const state = toggleMod(initial.state, initial.b, 1, rk, day, "short");
      const f = focusFor(state, initial.b, 1)!;
      expect(skillSets(state, initial.b, f, rk).every((n) => n < 3), rk).toBe(true);
      expect(sharpenBlocks(f, rk).filter((x) => x.block.variant === "aerob").every((x) => x.block.short), rk).toBe(true);
      expectWindows(state, initial.b, f);
    }
  });

  it("Deload und Zwei-Tage-Woche lassen die manuellen Zusätze vollständig ruhen", () => {
    const manual = setup({ sharpen: "skill", sharpenS2: "aerob" });
    const auto = setup();
    const md = setDeload(manual.state, manual.b, 1, "ja");
    const ad = setDeload(auto.state, auto.b, 1, "ja");
    const m = focusFor(md, manual.b, 1)!;
    const a = focusFor(ad, auto.b, 1)!;
    expect(sharpenBlocks(m).some((x) => x.block.deep || x.block.variant === "aerob")).toBe(false);
    for (const rk of roles) {
      expect(skillSets(md, manual.b, m, rk, true)).toEqual(skillSets(ad, auto.b, a, rk, true));
      expect(capOf(m, rk)).toBe(capOf(a, rk));
    }

    const mt = setSkip(manual.state, manual.b, 1, "druecken", true, false, false, true);
    const at = setSkip(auto.state, auto.b, 1, "druecken", true, false, false, true);
    const two = focusFor(mt, manual.b, 1)!;
    const twoAuto = focusFor(at, auto.b, 1)!;
    expect(Object.values(two.roles).filter((r) => r.note?.includes("Diese Woche nur zwei Tage"))).toHaveLength(2);
    expect(sharpenBlocks(two)).toEqual([]);
    expect(two.roles).toEqual(twoAuto.roles);
  });

  it("Wochenbudget und Reinheits-Gate werden mit echten Engine-Werten geprüft", () => {
    const auto = setup();
    const a = focusFor(auto.state, auto.b, 1)!;
    const baseWeek = weekMinutes(auto.state, auto.b, a);
    const cases = [
      { extra: { sharpen: "skill", sharpenS2: "off" }, week: 250.89 },
      { extra: { sharpen: "aerob", sharpenS2: "off" }, week: 246.81 },
      { extra: { sharpen: "skill", sharpenS2: "aerob" }, week: 266.81 },
    ];
    expect(rounded(baseWeek)).toBe(230.89);
    for (const c of cases) {
      const manual = setup(c.extra);
      const f = focusFor(manual.state, manual.b, 1)!;
      const week = weekMinutes(manual.state, manual.b, f);
      expect(rounded(week)).toBe(c.week);
      expect((week - baseWeek) / week).toBeLessThan(SLOT_BUDGET + 0.01);
      expectWindows(manual.state, manual.b, f);
    }
    const both = setup({ sharpen: "skill", sharpenS2: "aerob" });
    const f = focusFor(both.state, both.b, 1)!;
    // Manuelle Schwerpunkte ändern das Profil der Woche nicht (der Cardio-Erhalt 1.93 steht in beiden Fassungen);
    // das Reinheits-Gate gilt für den Orden selbst
    expect(orderProfile(f)).toEqual(orderProfile(a));
    const p = orderProfile(FOCUS_BY_ID.kensei);
    const main = [...AXIS_ORDER].sort((x, y) => p[y] - p[x])[0];
    expect(main).toBe("muskel");
    expect(p[main]).toBeGreaterThanOrEqual(40);
    expect(AXIS_ORDER.filter((x) => x !== main && p[x] >= 20)).toEqual(["skill"]);
  });
});
