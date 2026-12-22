import { afterEach, describe, expect, it, vi } from "vitest";
import { DM_VARIANTS, DRILL_LISTS, EXERCISES, FOCUS_BY_ID, SWORD } from "../data";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import type { AppState, EquipmentProfile, Focus, PlanBlock, Role, UserProfile } from "../types";
import { dayMods, setSkip, toggleMod, withDay } from "./dayadj";
import { drillSeconds, estimateRole } from "./duration";
import { dayRoleMap, KENSEI_SWORD_CAP, limitKenseiSwordPrep, roleDrills, type DrillView } from "./plan";
import { focusFor } from "./weekplan";

const base = EQUIPMENT_PRESETS[1].make();
const profile = (has: Partial<EquipmentProfile["has"]> = {}): EquipmentProfile => ({
  ...base, id: "p", name: "Prep-Test", has: { ...base.has, rings: true, sword: true, ...has },
});
const withSword = profile();
const withoutRings = profile({ rings: false, trx: false });
const withoutSword = profile({ sword: false });
const withoutSwordOrRings = profile({ sword: false, rings: false, trx: false });
const userAt = (level: number): UserProfile => ({
  name: "Prep-Test",
  skills: SWORD.levels.slice(1, level + 1).map((l) => l.skill).filter((s): s is string => !!s),
});
const kensei = () => FOCUS_BY_ID.kensei;
const seconds = (drills: DrillView[]) => drills.reduce((sum, d) => sum + drillSeconds(d, d.groups), 0);
const ids = (drills: DrillView[]) => drills.map((d) => d.id);
const warm = (role: Role, p: EquipmentProfile, user = userAt(0), week = 1) => roleDrills(role, "wu", p, user, week);
const classic = (role: Role): Role => ({ ...role, warmup: (role.warmup ?? []).filter((l) => l !== "kensei_sword") });

const block: PlanBlock = { id: "b", focusId: "kensei", label: "Prep-Test", start: "2026-12-21", end: "2027-02-15", load: "medium", travel: false };
function stateFor(b: PlanBlock = block): AppState {
  return {
    ...emptyState(), user: userAt(0), equipment: [withSword],
    schedule: { Mo: "p", Di: "p", Do: "p", Fr: "p" }, plan: [b],
  };
}

describe("Kensei Prep (1.81, Balance 1.85)", () => {
  it("klassischer Kern: Ring Push-Up kommt aus dem Katalog und wird ohne Schlinge durch Backfill ersetzt", () => {
    const role = classic(kensei().roles.ziehen);
    const withRings = warm(role, withSword);
    expect(ids(withRings)).toEqual(["dm-wrist", "wu-elbow", "wu-wallslide", "wu-ring-pushup"]);
    expect(withRings).toHaveLength(4);
    const ring = withRings.find((d) => d.id === "wu-ring-pushup")!;
    expect(ring.name).toBe("Ring Push-Up");
    expect(ring.value).toBe(5);
    expect(ring.desc).toBe(EXERCISES["Ring Push-Up"].desc);
    const raw = DRILL_LISTS.kensei_prep.find((d) => d.id === "wu-ring-pushup")!;
    expect(raw.exerciseRef).toBe("Ring Push-Up");
    expect(raw.desc).toBeUndefined();

    const without = warm(role, withoutRings);
    expect(without).toHaveLength(4);
    expect(ids(without).slice(0, 3)).toEqual(["dm-wrist", "wu-elbow", "wu-wallslide"]);
    expect(ids(without)).not.toContain("wu-ring-pushup");
    expect(without.some((d) => ["Push-Up", "Push-Up (Deficit)"].includes(d.name))).toBe(false);
  });

  it("Drücken ohne Schwert: klassischer Kern plus genau ein Gleitschritt, keine Skill-Mitte", () => {
    for (const p of [withoutSword, withoutSwordOrRings]) {
      const drills = warm(kensei().roles.druecken, p);
      expect(drills).toHaveLength(5);
      expect(ids(drills).slice(0, 2)).toEqual(["dm-wrist", "wu-elbow"]);
      expect(ids(drills).at(-1)).toBe("dm-glide");
      expect(ids(drills).filter((id) => id === "dm-glide")).toHaveLength(1);
      expect(drills.some((d) => /^(md-|ls-|sb-|sword-einnorden)/.test(d.id))).toBe(false);
    }
  });

  it("Sword-Prep Stufe 0 (1.85): ein Schrittdrill im A/B-Wechsel, Abschluss Schulter, Handgelenk, Ellbogen", () => {
    for (const role of [kensei().roles.druecken, kensei().roles.ziehen]) {
      expect(ids(warm(role, withSword, userAt(0), 2))[0]).toBe("dm-still");
      const drills = warm(role, withSword, userAt(0), 1);
      expect(ids(drills)).toEqual(["dm-glide", "md-zornhau", "md-zwerchhau", "md-scheitelhau", "wu-dislocate", "dm-wrist", "wu-elbow"]);
      expect(seconds(drills)).toBe(388);
      for (const d of drills.filter((x) => ["md-zornhau", "md-zwerchhau", "md-scheitelhau"].includes(x.id))) {
        expect(d.value).toBe(8);
        expect(d.groups.every((g) => g.sets === 1)).toBe(true);
        expect(d.note).toContain("Zeitlupe");
      }
    }
  });

  it("Sword-Prep: alle zehn Stufen in A und B mit exakten Sekunden, Cap und ohne Bahnen oder Stab", () => {
    const expected = [388, 351, 364, 381, 384, 399, 414, 384, 414, 418];
    for (const role of [kensei().roles.druecken, kensei().roles.ziehen]) for (let level = 0; level < 10; level++) for (const week of [1, 2]) {
      const drills = warm(role, withSword, userAt(level), week);
      expect({ role: role.name, level, week, seconds: seconds(drills) }).toEqual({ role: role.name, level, week, seconds: expected[level] });
      expect(seconds(drills)).toBeLessThanOrEqual(KENSEI_SWORD_CAP);
      expect(ids(drills)[0]).toBe(week === 1 ? "dm-glide" : "dm-still");
      expect(ids(drills).slice(-3)).toEqual(["wu-dislocate", "dm-wrist", "wu-elbow"]);
      expect(drills.some((d) => /bahn$/.test(d.id) || d.id.startsWith("sb-"))).toBe(false);
      expect(drills.every((d) => d.groups.every((g) => g.sets === 1))).toBe(true);
      expect(drills.every((d) => d.weekly_step === undefined && d.max === undefined)).toBe(true);
    }
  });

  it("ab Stufe 1: Originaldosis und normales Tempo, aber ein Satz ohne Wochenprogression", () => {
    const drills = warm(kensei().roles.druecken, withSword, userAt(1), 1);
    const stitch = drills.find((d) => d.id === "md-oberstich")!;
    const raw = DM_VARIANTS.stiche.find((d) => d.id === "md-oberstich")!;
    expect(stitch.value).toBe(raw.value);
    expect(stitch.rep_s).toBe(raw.rep_s);
    expect(stitch.groups).toEqual([{ label: "Links", value: raw.value, sets: 1 }, { label: "Rechts", value: raw.value, sets: 1 }]);
    expect(stitch.note?.includes("Zeitlupe") ?? false).toBe(false);
    expect(stitch.weekly_step).toBeUndefined();
    expect(stitch.max).toBeUndefined();
  });

  it("Wochenbalance (1.85): jeder Kensei-Tag hat Handgelenk-Prep, Schwert nur an Drücken, Ziehen, Ganzkörper; andere Orden unberührt", () => {
    for (const role of [...(kensei().two_day ?? []), ...Object.values(kensei().roles)]) {
      expect({ role: role.name, wrist: ids(warm(role, withoutSword)).includes("dm-wrist") }).toEqual({ role: role.name, wrist: true });
    }
    for (const role of [...(kensei().two_day ?? []), kensei().roles.beine_rumpf, kensei().roles.bonus]) {
      expect(role.warmup?.includes("kensei_sword") ?? false).toBe(false);
      expect(warm(role, withSword).some((d) => /^(md-|ls-|sb-|sword-einnorden)/.test(d.id))).toBe(false);
    }
    for (const role of [kensei().roles.beine_rumpf, kensei().roles.bonus]) expect(ids(warm(role, withSword))).not.toContain("wu-ring-pushup");
    const knight = FOCUS_BY_ID.knight.roles.push;
    expect(knight.warmup?.some((l) => l.startsWith("kensei_")) ?? false).toBe(false);
  });

  it("manuelle Drill-Overrides bleiben stärker als der automatische Prep", () => {
    const role: Role = { ...kensei().roles.druecken, drillEdit: { wu: { off: ["dm-glide", "dm-wrist"], add: ["wu-catcow"] } } };
    const drills = warm(role, withSword);
    expect(ids(drills)).not.toContain("dm-glide");
    expect(ids(drills)).not.toContain("dm-wrist");
    expect(ids(drills)).toContain("wu-catcow");
  });

  it("Wochenwahl (1.85): höchstens zwei Sword-Tage in fester Vorrangfolge, nur mit Schwert am Ort, sonst keiner", () => {
    const f = JSON.parse(JSON.stringify(kensei())) as Focus;
    const day = (role: string, eligible = true, sword = true) => ({ role, eligible, sword });
    const sword = (x: Focus) => Object.keys(x.roles).filter((rk) => x.roles[rk].warmup?.includes("kensei_sword"));
    expect(sword(limitKenseiSwordPrep(f, [day("druecken"), day("beine_rumpf"), day("ziehen"), day("ganzkoerper")]))).toEqual(["druecken", "ziehen"]);
    // Ziehen unterwegs ohne Schwert: Ganzkörper rückt nach
    expect(sword(limitKenseiSwordPrep(f, [day("druecken"), day("ziehen", true, false), day("ganzkoerper")]))).toEqual(["druecken", "ganzkoerper"]);
    // Nur ein Schwert-Tag: zu selten, Sword-Prep entfällt für die Woche, Gleitschritt bleibt als Fußarbeit
    const once = limitKenseiSwordPrep(f, [day("druecken"), day("ziehen", true, false), day("ganzkoerper", false)]);
    expect(sword(once)).toEqual([]);
    for (const rk of ["druecken", "ziehen", "ganzkoerper"]) expect(once.roles[rk].warmup).toContain("kensei_steps");
    expect(ids(warm(once.roles.druecken, withSword)).filter((id) => id === "dm-glide")).toHaveLength(1);
    expect(warm(once.roles.druecken, withSword).some((d) => d.id.startsWith("md-"))).toBe(false);
    // Profil ohne Angabe (Altaufrufe) gilt als Schwert vorhanden
    expect(sword(limitKenseiSwordPrep(f, [{ role: "druecken", eligible: true }, { role: "ziehen", eligible: true }]))).toEqual(["druecken", "ziehen"]);
  });

  it("doppelter gleicher Role-Key gibt den Sword-Prep nicht zweimal aus", () => {
    const out = limitKenseiSwordPrep(kensei(), [{ role: "druecken", eligible: true }, { role: "druecken", eligible: true }, { role: "ziehen", eligible: true }]);
    expect(out.roles.druecken.warmup).not.toContain("kensei_sword");
    expect(out.roles.druecken.warmup).toContain("kensei_prep");
  });

  it("Tages-Gates: Intensiv und Kein Platz behalten Prep, Kurz, Leise, Schonend und Skip nicht", () => {
    for (const mod of ["normal", "intense", "tight", "short", "quiet", "gentle", "skip"] as const) {
      let state = stateFor();
      if (mod === "skip") state = setSkip(state, block, 1, "druecken", true);
      else if (mod !== "normal") state = toggleMod(state, block, 1, "druecken", "Mo", mod);
      const f = focusFor(state, block, 1)!;
      const day = dayRoleMap(state, block, f, 1).find((d) => d.role === "druecken");
      const mods = dayMods(state, block, 1, "druecken", day?.day);
      const p = withDay(withSword, mods);
      const role = f.roles.druecken;
      const drills = warm(role, p, state.user, 1);
      const kept = ["normal", "intense", "tight"].includes(mod);
      expect({ mod, kept, marker: role.warmup?.includes("kensei_sword") ?? false }).toEqual({ mod, kept, marker: kept });
      expect({ mod, glide: ids(drills).includes("dm-glide") }).toEqual({ mod, glide: kept });
      expect({ mod, wrist: ids(drills).includes("dm-wrist") }).toEqual({ mod, wrist: kept });
      expect({ mod, ring: ids(drills).includes("wu-ring-pushup") }).toEqual({ mod, ring: false });
      if (kept) {
        expect(seconds(drills)).toBe(388);
        expect(estimateRole(role, p, state.user, 1, false, mod === "intense").total).toBeCloseTo(48.65, 6);
      }
    }
  });

  afterEach(() => vi.useRealTimers());

  it("Zwei-Tage-Woche: klassischer Prep ohne Schwert; eingefrorene alte Phasen bekommen keinen neuen Prep", () => {
    // Die Zwei-Tage-Woche wählt offene Tage ab heute: Datum vor Wochenbeginn einfrieren (lief ab 22.12.2026 rot)
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-20T12:00:00"));
    const twoState = stateFor();
    twoState.dayAdj = { "b:1:beine_rumpf": { skip: true, two: true } };
    const two = focusFor(twoState, block, 1)!;
    expect(two.roles.druecken.name).toBe("Ganzkörper A");
    expect(two.roles.ganzkoerper.name).toBe("Ganzkörper B");
    for (const key of ["druecken", "ganzkoerper"]) {
      expect(two.roles[key].warmup).toContain("kensei_prep");
      expect(two.roles[key].warmup).not.toContain("kensei_sword");
      const drills = warm(two.roles[key], withSword, twoState.user);
      expect(ids(drills).slice(0, 2)).toEqual(["dm-wrist", "wu-elbow"]);
      expect(drills.some((d) => d.id.startsWith("md-"))).toBe(false);
    }

    const old = JSON.parse(JSON.stringify(kensei())) as Focus;
    for (const role of Object.values(old.roles)) role.warmup = (role.warmup ?? []).filter((l) => !l.startsWith("kensei_"));
    const frozenBlock: PlanBlock = { ...block, frozen: { at: "2026-12-20", foci: { kensei: old } } };
    const frozenState = stateFor(frozenBlock);
    const frozen = focusFor(frozenState, frozenBlock, 1)!;
    expect(frozen.roles.druecken.warmup?.some((l) => l.startsWith("kensei_")) ?? false).toBe(false);
    expect(ids(warm(frozen.roles.druecken, withSword, frozenState.user))).not.toContain("wu-ring-pushup");
  });

  it("Duration: echte Engine-Fenster für Sword-Prep, klassische Kerne und Fallbacks", () => {
    const cases = [
      { role: "druecken", p: withSword, min: 48.0333333333, max: 49.15 },
      { role: "druecken", p: withoutRings, min: 49.4333333333, max: 50.55 },
      { role: "ziehen", p: withSword, min: 59.00000000000001, max: 60.116666666666674 },
      { role: "ziehen", p: withoutRings, min: 59.00000000000001, max: 60.116666666666674 },
      { role: "druecken", p: withoutSword, min: 46.1666666667, max: 46.1666666667 },
      { role: "druecken", p: withoutSwordOrRings, min: 48.3166666667, max: 48.3166666667 },
      { role: "ziehen", p: withoutSword, min: 57.13333333333334, max: 57.13333333333334 },
      { role: "ziehen", p: withoutSwordOrRings, min: 57.38333333333334, max: 57.38333333333334 },
    ] as const;
    for (const c of cases) {
      const role = kensei().roles[c.role];
      const totals: number[] = [];
      for (let level = 0; level < 10; level++) for (const week of [1, 2]) totals.push(estimateRole(role, c.p, userAt(level), week).total);
      const r6 = (x: number) => Math.round(x * 1e6) / 1e6;
      expect({ role: c.role, min: r6(Math.min(...totals)) }).toEqual({ role: c.role, min: r6(c.min) });
      expect({ role: c.role, max: r6(Math.max(...totals)) }).toEqual({ role: c.role, max: r6(c.max) });
      for (const total of totals) {
        expect(total).toBeGreaterThanOrEqual(role.minutes - 8);
        expect(total).toBeLessThanOrEqual(role.minutes + 8);
      }
    }
  });
});
