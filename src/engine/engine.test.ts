import { describe, expect, it } from "vitest";
import { SHELF, fociWith, BEASTS, FOCI, FOCUS_BY_ID, SKILLS } from "../data";
import { EQUIPMENT_PRESETS, emptyState, migrate } from "../store";
import type { AppState } from "../types";
import type { EquipmentProfile, SessionEntry, Slot } from "../types";
import { parseWeightList, snapDown, stepLoad } from "./loads";
import { advance, EMPTY_STATE, packetStage, suggest } from "./progression";
import { parseReps, resolveSlot } from "./resolve";
import { blockAt, dayRoleMap, defaultRoles, expandDrills, isTestWeek, pickBeast, weekInBlock } from "./plan";

const gym = EQUIPMENT_PRESETS[0].make();
const home = EQUIPMENT_PRESETS[1].make();
const reise = EQUIPMENT_PRESETS[2].make();

/** Anonymes Beispieljahr für die Tests */
function sample(): AppState {
  const s = emptyState();
  const g = { ...gym, id: "g" }, h = { ...home, id: "h" }, r = { ...reise, id: "r" };
  return {
    ...s,
    user: { ...s.user, asym: { hip: "L" } },
    equipment: [g, h, r],
    schedule: { Mo: "g", Di: "g", Do: "h", Fr: "g" },
    plan: [
      { id: "b1", focusId: "assassin", label: "Herbst", start: "2026-09-22", end: "2026-11-30", load: "high", travel: false },
      { id: "b2", focusId: "troubadour", label: "Ferien", start: "2027-02-24", end: "2027-03-31", load: "low", travel: false, schedule: { Mo: "g", Mi: "h", Fr: "g", Sa: "h" } },
    ],
  };
}

describe("Lasten", () => {
  it("liest Hantelstaffeln mit Bereichen und Dezimalkomma", () => {
    expect(parseWeightList("2; 4; 6-10/2; 12,5")).toEqual([2, 4, 6, 8, 10, 12.5]);
    expect(parseWeightList("4 8 12 16")).toEqual([4, 8, 12, 16]);
  });
  it("steigert Kurzhanteln auf die nächste vorhandene Hantel", () => {
    const p: EquipmentProfile = { ...home, dumbbells: [10, 12.5, 15, 20] };
    expect(stepLoad(p, "dumbbell", 15, 1)).toBe(20);
    expect(stepLoad(p, "dumbbell", 15, 2)).toBe(20);
    expect(stepLoad(p, "dumbbell", 12.5, 2)).toBe(20);
    expect(snapDown(p, "dumbbell", 14)).toBe(12.5);
  });
  it("Langhantel in Schritten von zwei kleinsten Scheiben", () => {
    expect(stepLoad(gym, "barbell", 60, 1)).toBe(62.5);
    expect(snapDown(gym, "barbell", 61.9)).toBe(60);
  });
  it("Kabel mit fester Schrittweite", () => {
    expect(stepLoad(gym, "cable", 30, 1)).toBe(32.5);
  });
});

describe("Übungsauswahl", () => {
  const slot: Slot = { id: "x", name: "BB Bench Press", home: "DB Bench Press", reise: { name: "Push-Up", reps: "AMRAP", prog: "reps" }, sets: 3, reps: "8-10", prog: "double" };
  it("wählt je Profil die passende Stufe", () => {
    expect(resolveSlot(slot, gym)!.name).toBe("BB Bench Press");
    expect(resolveSlot(slot, home)!.name).toBe("DB Bench Press");
    expect(resolveSlot(slot, reise)!.name).toBe("Push-Up");
    expect(resolveSlot(slot, reise)!.prog).toBe("reps");
  });
  it("fällt auf eine machbare Stufe zurück, wenn Equipment fehlt", () => {
    const labor: EquipmentProfile = { ...gym, barbell: null, dumbbells: [], kettlebells: [], has: { ...gym.has, bench: false } };
    expect(resolveSlot(slot, labor)!.name).toBe("Push-Up");
  });
  it("−1 Satz", () => {
    expect(resolveSlot(slot, gym, true)!.sets).toBe(2);
  });
  it("zerlegt Wiederholungsangaben", () => {
    expect(parseReps("8-10/Seite")).toMatchObject({ lo: 8, hi: 10, suffix: "/Seite" });
    expect(parseReps("AMRAP-2")).toMatchObject({ amrap: true, minus: 2 });
    expect(parseReps("12")).toMatchObject({ lo: 12, hi: 12 });
  });
});

describe("Progression", () => {
  const slot: Slot = { id: "s", name: "DB Bench Press", sets: 3, reps: "8-10", prog: "double" };
  const r = resolveSlot(slot, home)!;
  const entry = (reps: number[], w: number, fb?: SessionEntry["feedback"]): SessionEntry => ({
    key: r.key, slotId: "s", name: r.name, prog: "double", feedback: fb,
    sets: reps.map((x) => ({ done: true, reps: x, weight: w })),
  });
  it("oberes Ende in allen Sätzen: eine Stufe hoch, Wiederholungen unten (kleiner Sprung)", () => {
    const fine: EquipmentProfile = { ...home, dumbbells: [16, 16.5, 17, 18, 20] };
    const s = advance(r, undefined, entry([10, 10, 10], 16), fine, "2026-10-01");
    expect(s.weight).toBe(16.5);
    expect(s.target).toBe(8);
  });
  it("Lückenregel (1.50): Wiederholungen steigen, bis der Sprung höchstens 2 unter dem Bereich landet — ohne feste Obergrenze", async () => {
    const { gapCeiling, landingReps } = await import("./progression");
    const studio: EquipmentProfile = { ...gym, dumbbells: parseWeightList("1-10/1; 12-40/2") };
    expect(gapCeiling(studio, "dumbbell", 10, 8, 10)).toBe(14);
    expect(gapCeiling(studio, "dumbbell", 20, 8, 10)).toBe(10);
    expect(gapCeiling(studio, "dumbbell", 38, 8, 10)).toBe(10);
    const lr = resolveSlot({ id: "lat", name: "DB Lateral Raise", sets: 3, reps: "8-10", prog: "double" }, studio)!;
    const e = (reps: number[], fb?: SessionEntry["feedback"]): SessionEntry => ({ key: lr.key, slotId: "lat", name: lr.name, prog: "double", feedback: fb, sets: reps.map((x) => ({ done: true, reps: x, weight: 10 })) });
    let st = advance(lr, undefined, e([10, 10, 10]), studio, "d1");
    expect(st.weight).toBe(10);
    expect(st.target).toBe(11);
    expect(suggest(lr, st, 1, studio).gap).toContain("12 kg");
    // Seit 1.52: Seitheben ist ein kleiner Muskel — Landung auf mindestens 8 statt lo − 2
    expect(suggest(lr, st, 1, studio).gap).toBe("→ bis 3 × 16, dann 12 kg");
    // Wiederholungsphase: OK und Leicht +1, Sehr leicht +2, Schwer gleiches Ziel
    expect(advance(lr, st, e([12, 12, 12]), studio, "x").target).toBe(13);
    expect(advance(lr, st, e([12, 12, 12], "leicht"), studio, "x").target).toBe(13);
    expect(advance(lr, st, e([12, 12, 12], "sehrleicht"), studio, "x").target).toBe(14);
    expect(advance(lr, st, e([12, 12, 12], "schwer"), studio, "x").target).toBe(12);
    st = advance(lr, st, e([15, 15, 15]), studio, "d2");
    expect(st.weight).toBe(10); // kleiner Muskel: erst bei 16 springen, damit 12 kg auf 8 landet (1.52)
    st = advance(lr, st, e([16, 16, 16]), studio, "d3");
    expect(st.weight).toBe(12);
    expect(st.target).toBe(8);
    expect(landingReps(10, 12, "ok", 12, 8)).toBe(6);
    const home2: EquipmentProfile = { ...home, dumbbells: parseWeightList("4-41,5/1,5") };
    expect(gapCeiling(home2, "dumbbell", 4, 8, 10)).toBe(20);
    // Seitheben 12–15 mit 1,5-kg-Stufen: mit 4 kg bis 23 Wdh, dann 5,5 kg ab 8 (kleiner Muskel, 1.52);
    // ohne Übungsname gilt Hypertrophie (mindestens 6): bis 20
    expect(gapCeiling(home2, "dumbbell", 4, 12, 15, "DB Lateral Raise")).toBe(23);
    expect(gapCeiling(home2, "dumbbell", 4, 12, 15)).toBe(20);
  });
  it("Lückenregel bei festen Wiederholungen: erst mehr Wiederholungen, dann Last", () => {
    const studio: EquipmentProfile = { ...gym, dumbbells: parseWeightList("1-10/1; 12-40/2") };
    const fr = resolveSlot({ id: "f", name: "DB Shoulder Press", sets: 3, reps: "6", prog: "weight" }, studio)!;
    const e = (fb: SessionEntry["feedback"]): SessionEntry => ({ key: fr.key, slotId: "f", name: fr.name, prog: "weight", feedback: fb, sets: [6, 6, 6].map((x) => ({ done: true, reps: x, weight: 10 })) });
    let st = advance(fr, undefined, e("leicht"), studio, "d1");
    expect(st.weight).toBe(10);
    expect(st.target).toBe(7);
    st = advance(fr, st, e("leicht"), studio, "d2");
    expect(st.target).toBe(8);
    st = advance(fr, st, e("leicht"), studio, "d3");
    expect(st.weight).toBe(12);
    expect(st.target).toBe(6);
  });
  it("sonst Wiederholungen hocharbeiten, Gewicht halten", () => {
    const s = advance(r, undefined, entry([9, 8, 8], 16, "ok"), home, "2026-10-01");
    expect(s.weight).toBe(16);
    expect(s.target).toBe(9);
    expect(suggest(r, s).targetReps).toBe(9);
  });
  it("zweimal schwer: −5 % auf die nächste vorhandene Hantel darunter", () => {
    const s1 = advance(r, undefined, entry([8, 7, 6], 20, "schwer"), home, "d1");
    const s2 = advance(r, s1, entry([8, 7, 6], 20, "schwer"), home, "d2");
    expect(s2.weight).toBe(18);
  });
  it("Leiter steigt nach zwei Einheiten am oberen Ende", () => {
    const ls: Slot = { id: "l", name: "Push-Up (Incline)", sets: 2, reps: "8-12", prog: "ladder", ladder: ["Push-Up (Incline)", "Push-Up (Kneeling)", "Push-Up"] };
    const lr = resolveSlot(ls, home)!;
    const e: SessionEntry = { key: lr.key, slotId: "l", name: lr.name, prog: "ladder", sets: [{ done: true, reps: 12 }, { done: true, reps: 12 }] };
    const a = advance(lr, undefined, e, home, "d1");
    expect(a.stage).toBe(0);
    const b = advance(lr, a, e, home, "d2");
    expect(b.stage).toBe(1);
    expect(suggest(lr, b).name).toBe("Push-Up (Kneeling)");
  });
  it("Päckchen-Anker: frische Leiter startet eine Stufe höher", () => {
    const ls: Slot = { id: "pr", name: "Push-Up (Incline)", sets: 3, reps: "8-12", prog: "ladder", ladder: ["Push-Up (Incline)", "Push-Up (Kneeling)", "Push-Up"] };
    const lr = resolveSlot(ls, home)!;
    expect(packetStage(lr, undefined, { "Push-Up (Incline)": 15 })).toBe(1);
    expect(packetStage(lr, undefined, { "Push-Up (Incline)": 12 })).toBeNull(); // Päckchen noch im Bereich
    expect(packetStage(lr, { ...EMPTY_STATE, target: 8 }, { "Push-Up (Incline)": 15 })).toBeNull(); // eigener Stand bleibt
    const seeded = suggest(lr, { ...EMPTY_STATE, stage: 1 }, 1, home);
    expect(seeded.name).toBe("Push-Up (Kneeling)");
    expect(seeded.targetReps).toBe(8);
  });
  it("Päckchen-Anker: advance übernimmt die gezeigte Stufe", () => {
    const ls: Slot = { id: "pr", name: "Push-Up (Incline)", sets: 3, reps: "8-12", prog: "ladder", ladder: ["Push-Up (Incline)", "Push-Up (Kneeling)", "Push-Up"] };
    const lr = resolveSlot(ls, home)!;
    const e: SessionEntry = { key: lr.key, slotId: "pr", name: "Push-Up (Kneeling)", prog: "ladder", stage: 1, sets: [8, 8, 8].map((x) => ({ done: true, reps: x })) };
    const s = advance(lr, undefined, e, home, "d1");
    expect(s.stage).toBe(1);
    expect(suggest(lr, s).name).toBe("Push-Up (Kneeling)");
  });
});

describe("Orden und Plan", () => {
  it("zehn Orden sind wählbar, sechzehn liegen auf Halde (2.7)", () => {
    expect(FOCI.map((f) => f.id).sort()).toEqual(["acrobat", "dancer", "freelancer", "gladiator", "kensei", "king", "olympian", "outrider", "skirmisher", "smith"]);
    expect(SHELF.length).toBe(16);
    expect(fociWith("slayer")[0].id).toBe("slayer");
  });
  it("jede Rolle ist mit jedem Standardprofil auflösbar", () => {
    for (const f of FOCI) for (const role of Object.values(f.roles)) for (const b of role.blocks) {
      const slots = b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : b.type === "contrast" ? [b.heavy, b.explosive] : [];
      for (const s of slots) for (const p of [gym, home, reise]) expect(resolveSlot(s, p), `${f.id}/${s.id}`).not.toBeNull();
    }
  });
  it("Rollen für 3, 4 und 5 Tage", () => {
    const w = FOCUS_BY_ID.slayer;
    expect(defaultRoles(w, 3)).toEqual(w.week_3);
    expect(defaultRoles(w, 4)).toEqual(w.week_4);
    expect(defaultRoles(w, 5)).toContain("wochenende_kondition");
  });
  it("Beispieljahr: Block, Woche, Tage", () => {
    const s = { ...sample(), onboarded: true };
    const b = blockAt(s.plan, "2026-09-28")!;
    expect(b.focusId).toBe("assassin");
    expect(weekInBlock(b, "2026-09-28")).toBe(2);
    expect(dayRoleMap(s, b).map((x) => x.day)).toEqual(["Mo", "Di", "Do", "Fr"]);
    expect(isTestWeek(FOCUS_BY_ID.assassin, b, 10)).toBe(true);
    const tb = s.plan.find((x) => x.focusId === "troubadour")!;
    expect(dayRoleMap(s, tb).map((x) => x.day)).toEqual(["Mo", "Mi", "Fr", "Sa"]);
  });
  it("beide Seiten gleich, alte Asymmetrie-Angaben werden beim Laden entfernt", () => {
    const s = migrate(sample());
    expect(s.user.asym).toBeUndefined();
    const d = expandDrills(["base"], s.user, 1).find((x) => x.id === "wu-9090")!;
    expect(d.groups[0]).toMatchObject({ label: "Links", value: 25 });
    expect(d.groups[1]).toMatchObject({ label: "Rechts", value: 25 });
  });
  it("Bestie passt zum Equipment", () => {
    const st = emptyState();
    const b = pickBeast({ type: "beast", id: "t", classes: ["bestie"], }, { blockId: "x", week: 1, profile: reise, state: st, reduced: false, downgrade: false });
    expect(b).not.toBeNull();
    // Unterwegs gibt es keine Sprints und kein Springseil: Bestien mit Sprints werden gar nicht gewählt,
    // Row- und Bike-Elemente sind auf die Laufstrecke umgerechnet (Bestie zählt als mutiert)
    expect(b!.work).not.toMatch(/sprint/i);
    expect(b!.work).not.toMatch(/\d\s?(m|c)\s+row\b/i);
    expect(b!.work).not.toMatch(/\d\s?(m|k)\s+bike\b/i);
  });
});

describe("Geführte Varianten bei hoher Last", () => {
  it("etwa die Hälfte der freien Übungen, erster Lift bleibt frei", async () => {
    const { FOCUS_BY_ID } = await import("../data");
    const { guidedKeys, resolveSlot, toGuided } = await import("./resolve");
    const role = FOCUS_BY_ID.slayer.roles.kraft_a;
    const list = role.blocks.flatMap((b, g) => (b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : []).map((s) => ({ s, group: b.type === "superset" ? g : undefined })))
      .map(({ s, group }) => ({ r: resolveSlot(s, gym)!, contrast: false, group }));
    const keys = guidedKeys(list, gym);
    const names = list.filter((x) => keys.has(x.r.key)).map((x) => toGuided(x.r, gym)!.name);
    // Bankdrücken ist der erste Lift und bleibt frei; geführt wird u. a. der Chin-Up (seit 2.1 im Superset mit Bankdrücken; je Superset höchstens eine)
    expect(names).toContain("Cable Lat Pulldown (Close-Grip)");
    expect(names).not.toContain("Chest Press Machine");
    expect(guidedKeys(list, home).size).toBe(0);
  });
  it("Doppelmesser-Schalter wird zu Schwert am Heim-Profil", async () => {
    const { migrate } = await import("../store");
    const s = migrate({ ...emptyState(), user: { ...emptyState().user, doppelmesser: true }, equipment: [{ ...home, tier: "home" as const }, { ...gym, tier: "gym" as const }] });
    expect(s.equipment.find((e) => e.id === home.id)!.has.sword).toBe(true);
    expect(s.equipment.find((e) => e.id === gym.id)!.has.sword).toBe(false);
  });
});

describe("Übung tauschen", () => {
  const slot: Slot = { id: "x1", name: "DB Bulgarian Split Squat", home: "DB Split Squat", sets: 3, reps: "8-10", prog: "double" };
  it("Tausch ersetzt die Übung, eigene Historie, Dosis bleibt", () => {
    const r = resolveSlot(slot, gym, false, "DB Reverse Lunge")!;
    expect(r.name).toBe("DB Reverse Lunge");
    expect(r.key).toBe("x1|DB Reverse Lunge");
    expect(r.swapped).toBe(true);
    expect(r.original).toBe("DB Bulgarian Split Squat");
    expect(r.sets).toBe(3);
    expect(r.reps).toBe("8-10");
  });
  it("nicht machbarer Tausch fällt aufs Original zurück", () => {
    const r = resolveSlot(slot, reise, false, "Leg Press")!;
    expect(r.swapped).toBeFalsy();
    expect(r.swapUnavailable).toBe("Leg Press");
  });
  it("Körpergewicht → Hantel wird gewichtsgesteuert", () => {
    const r = resolveSlot({ id: "x2", name: "Push-Up", sets: 3, reps: "AMRAP-2", prog: "reps" }, gym, false, "DB Bench Press")!;
    expect(r.loadable).toBe(true);
    expect(r.prog).toBe("double");
  });
  it("Optionen aus der Tauschgruppe, verfügbare zuerst", async () => {
    const { swapOptions } = await import("./resolve");
    const opts = swapOptions(resolveSlot(slot, home)!, home);
    expect(opts.find((o) => o.name === "Single-Leg Leg Press")?.available).toBe(false);
    expect(opts[0].available).toBe(true);
    expect(opts.map((o) => o.name)).toContain("DB Reverse Lunge");
  });
  it("getauschte Stelle wird bei hoher Last nicht geführt", async () => {
    const { guidedKeys } = await import("./resolve");
    const a = resolveSlot({ id: "a", name: "BB Back Squat", sets: 3, reps: "5", prog: "double" }, gym)!;
    const b = resolveSlot({ id: "b", name: "BB Bench Press", sets: 3, reps: "8", prog: "double" }, gym, false, "DB Bench Press")!;
    expect(guidedKeys([{ r: a, contrast: false }, { r: b, contrast: false }], gym).size).toBe(0);
  });
});

describe("Normen", () => {
  it("Sportabzeichen, Perzentile, 5RM relativ zum Körpergewicht", async () => {
    const { findNorm, normScore } = await import("./norms");
    const push = findNorm("t-pushups", undefined, "m", 37)!;
    expect(normScore(push, 30, null)!.label).toBe("Silber-Niveau");
    expect(normScore(findNorm("t-pushups", undefined, "w", 37)!, 16, null)!.label).toBe("Gold-Niveau");
    expect(findNorm("t-5rm-squat", "legpress", "w", 37)?.type).toBe("cat"); // Frauen: Kategorien
    expect(findNorm("t-5rm-squat", "legpress", "w", 65)).toBeNull();
    expect(findNorm("t-pushups", undefined, "m", 45)).toBeNull();
    const lp = findNorm("t-5rm-squat", "legpress", "m", 37)!;
    // 5RM 125 kg bei 84 kg: 1RM ≈ 145,8 → 1,74 × KG ≈ Mittelwert → P50
    expect(Math.abs(normScore(lp, 125, 84)!.score - 50)).toBeLessThanOrEqual(1);
    const coop = findNorm("t-cooper", undefined, "m", 35)!;
    expect(normScore(coop, 3000, null)!.label).toBe("exzellent");
  });
  it("Auswertung: schwächster Bereich und Vorschlag", async () => {
    const { evaluateBlock } = await import("./norms");
    const s = sample();
    s.user = { ...s.user, sex: "m", birthYear: 1989 };
    const T = (value: number, variant?: string) => [{ date: "2026-11-25", blockId: "b1", value, raw: String(value), ...(variant ? { variant } : {}) }];
    s.tests = { "t-bodyweight": T(84), "t-broad": T(170), "t-highjump": T(30), "t-medball": T(5), "t-cooper": T(2600) };
    const ev = evaluateBlock(s, "b1");
    expect(ev.weakest?.id).toBe("power");
    expect(ev.suggestions.length).toBeGreaterThan(0);
    expect(ev.suggestions[0].goals.primary).toBe("power");
    const noProfile = evaluateBlock(sample(), "b1");
    expect(noProfile.missingProfile).toBe(true);
  });
});

describe("Jahresbalance", () => {
  const blk = (id: string, focusId: string, start: string, end: string) => ({ id, focusId, start, end, label: "", load: "medium" as const, travel: false });
  it("fünfmal Slayer ist spezialisiert, ein gemischtes Jahr breiter", async () => {
    const { balanceOf } = await import("./balance");
    const slayer5 = ["2026-09-28", "2026-12-07", "2027-02-22", "2027-05-03", "2027-07-12"].map((s, i) => blk(`w${i}`, "slayer", s, i < 4 ? ["2026-12-06", "2027-02-21", "2027-05-02", "2027-07-11"][i] : "2027-09-26"));
    const a = balanceOf(slayer5, "2026-09-28", "2027-09-27");
    expect(a.label).toBe("spezialisiert");
    expect(a.share.muskel).toBeGreaterThan(0.5);
    expect(a.share.beweglichkeit).toBeGreaterThan(0.05);
    const mixed = [blk("1", "assassin", "2026-09-28", "2026-12-06"), blk("2", "slayer", "2026-12-07", "2027-02-23"), blk("3", "troubadour", "2027-02-24", "2027-03-31"), blk("4", "knight", "2027-04-01", "2027-07-15"), blk("5", "conqueror", "2027-07-16", "2027-09-24")];
    const b = balanceOf(mixed, "2026-09-28", "2027-09-27");
    expect(b.score!).toBeGreaterThan(a.score!);
    expect(b.label).not.toBe("spezialisiert");
  });
});

describe("Letzter Satz verfehlt", () => {
  it("schwächster Satz setzt das Ziel, deutlich verfehlt → eine Stufe runter", () => {
    const fine: EquipmentProfile = { ...home, dumbbells: [14, 15, 16, 17, 18] };
    const r = resolveSlot({ id: "m", name: "DB Bench Press", sets: 3, reps: "8-10", prog: "double" }, fine)!;
    const e = (reps: number[]): SessionEntry => ({ key: r.key, slotId: "m", name: r.name, prog: "double", feedback: "ok", sets: reps.map((x) => ({ done: true, reps: x, weight: 16 })) });
    const a = advance(r, undefined, e([9, 9, 7]), fine, "d1");
    expect(a.weight).toBe(16);
    expect(a.target).toBe(8);
    const b = advance(r, undefined, e([8, 7, 6]), fine, "d1");
    expect(b.weight).toBe(15);
    expect(b.target).toBe(8);
  });
  it("großer Sprung nach unten (8 → 5 kg): im Landebereich bleibt das Gewicht, die Wiederholungen steigen (1.65)", () => {
    const coarse: EquipmentProfile = { ...home, dumbbells: [5, 8, 10] };
    const r = resolveSlot({ id: "lr", name: "DB Lateral Raise", sets: 3, reps: "12-15", prog: "double" }, coarse)!;
    const e = (reps: number[]): SessionEntry => ({ key: r.key, slotId: "lr", name: r.name, prog: "double", feedback: "ok", sets: reps.map((x) => ({ done: true, reps: x, weight: 8 })) });
    const a = advance(r, { weight: 5, target: 30, stage: 0, fb: [] } as never, e([10, 9, 9]), coarse, "d1");
    expect(a.weight).toBe(8);
    expect(a.target).toBe(10);
    const b = advance(r, { weight: 8, target: 12, stage: 0, fb: [] } as never, e([7, 6, 6]), coarse, "d1");
    expect(b.weight).toBe(5);
  });
});

describe("Skillcheck", () => {
  const none = new Set<string>();
  it("ohne Klimmzug: leichtere Variante ohne Zusatzlast statt Klimmzug mit Zusatzlast", () => {
    const slot: Slot = { id: "k", name: "Pull-Up", load: "plate", home: { name: "Pull-Up", load: "plate" }, sets: 3, reps: "5-6", prog: "double" };
    const r = resolveSlot(slot, gym, false, undefined, none)!;
    expect(r.name).not.toBe("Pull-Up");
    expect(r.regressedFrom).toBe("Pull-Up");
    expect(r.equip).not.toBe("plate");
    const w = resolveSlot(slot, gym, false, undefined, new Set(["pullup"]))!;
    expect([w.name, w.equip, w.loadable]).toEqual(["Pull-Up", "plate", true]);
  });
  it("Leiter: leichtere Stufe davor ohne Skill, höherer Start mit Skill", () => {
    const pl: Slot = { id: "p", name: "Pistol Squat (Box)", sets: 3, reps: "3-6/Seite", prog: "ladder", ladder: ["Pistol Squat (Box)", "Pistol Squat (Counterweight)", "Pistol Squat"] };
    const withSkill = resolveSlot(pl, home, false, undefined, new Set(["pistol"]))!;
    expect(suggest(withSkill, undefined).name).toBe("Pistol Squat");
    const pu: Slot = { id: "q", name: "Pull-Up", sets: 3, reps: "3-8", prog: "ladder", ladder: ["Pull-Up", "Chest-to-Bar Pull-Up", "Muscle-Up-Übergang (Band)"] };
    const noSkill = resolveSlot(pu, home, false, undefined, none)!;
    expect(noSkill.ladder![0]).toBe("Band Pull-Up");
    expect(suggest(noSkill, undefined).name).toBe("Band Pull-Up");
  });
  it("Bestien mit Muscle-Ups nur mit Skill", async () => {
    const { beastOk, beastSkills } = await import("./skills");
    const { BEASTS } = await import("../data");
    const mu = BEASTS.filter((b) => beastSkills(b).includes("muscle_up"));
    expect(mu.length).toBeGreaterThan(0);
    expect(mu.every((b) => !beastOk(b, none))).toBe(true);
    expect(mu.every((b) => beastOk(b, null))).toBe(true);
    const free = BEASTS.filter((b) => beastOk(b, none));
    expect(free.length).toBeGreaterThan(20);
  });
});

describe("Bestien-Serien", () => {
  it("ohne passende Bestie: Serie aus kürzeren, in der Zielklasse", async () => {
    const { pickBeast, beastById, beastClass } = await import("./plan");
    const { beastOk } = await import("./skills");
    const s = sample();
    s.user = { ...s.user, skills: [] };
    // kaum eine einzelne Bestie dauert 40–60 Minuten: Serien kommen vor
    const blk = { type: "beast" as const, id: "t", classes: ["verfluchte" as const] };
    const b = pickBeast(blk, { blockId: "b1", week: 2, profile: gym, state: s, reduced: false, downgrade: false })!;
    expect(!!b.parts || !!b.repeat).toBe(true);
    expect(beastClass(b.minutes)).toBe("verfluchte");
    // ohne Skills: jeder Teil ist Basis ohne Skill oder hexed
    const units = b.parts ? b.parts.map((p) => beastById(p.id)!) : [b];
    expect(units.every((u) => u.id.includes("~hex") || beastOk(beastById(u.id.split("×")[0])!, new Set()))).toBe(true);
    expect(beastById(b.id)?.name).toBe(b.name);
    const b2 = pickBeast(blk, { blockId: "b1", week: 3, profile: gym, state: s, reduced: false, downgrade: false })!;
    expect(b2.id).not.toBe(b.id);
    // Reihenfolge der Paare wechselt: über viele Wochen kommt jede Bestie auch mal zuerst
    const firsts = new Set<string>(), seconds = new Set<string>();
    // 40 Wochen genügen (Serien aus kürzeren sind teuer): Die Paare wechseln, und keine Bestie steht immer vorn
    for (let w = 1; w <= 40; w++) { const x = pickBeast(blk, { blockId: "b1", week: w, profile: gym, state: s, reduced: false, downgrade: false })!; if (x.parts?.length === 2) { firsts.add(x.parts[0].id); seconds.add(x.parts[1].id); } }
    expect(firsts.size).toBeGreaterThan(1);
    expect(seconds.size).toBeGreaterThan(1);
  }, 30000);
});

describe("Doppel und Triple", () => {
  it("am Stück, eigene Id und Bestzeit, keine Pause eingerechnet", async () => {
    const { beastById, repeatBeast } = await import("./plan");
    const { BEASTS } = await import("../data");
    const b = BEASTS[0];
    const d = repeatBeast(b, 2);
    expect(d.id).toBe(`${b.id}×2`);
    expect(d.minutes).toBe(b.minutes * 2);
    expect(d.parts).toBeUndefined();
    expect(beastById(d.id)?.name).toBe(`${b.name} ×2`);
    const pair = beastById(`${BEASTS[0].id}+${BEASTS[1].id}`)!;
    expect(pair.parts?.length).toBe(2);
    expect(pair.minutes).toBe(BEASTS[0].minutes + BEASTS[1].minutes + 2);
  });
});

describe("Blockfolge", () => {
  it("füllt offene Phasen, lässt laufende stehen, keine Wiederholung hintereinander", async () => {
    const { suggestSequence } = await import("./sequence");
    const blk = (id: string, focusId: string, start: string, end: string, load: "high" | "medium" | "low", travel = false) => ({ id, focusId, start, end, label: "", load, travel });
    const plan = [blk("1", "assassin", "2026-09-28", "2026-12-06", "high"), blk("2", "", "2026-12-07", "2027-02-23", "high"), blk("3", "", "2027-02-24", "2027-03-31", "low"), blk("4", "", "2027-04-01", "2027-07-15", "high"), blk("5", "", "2027-07-16", "2027-09-24", "medium")];
    const r = suggestSequence(plan, "2026-09-29", "allround");
    expect(r.items[0]).toMatchObject({ focusId: "assassin", locked: true });
    expect(r.items.every((x) => !!FOCUS_BY_ID[x.focusId])).toBe(true);
    for (let i = 1; i < r.items.length; i++) expect(r.items[i].focusId).not.toBe(r.items[i - 1].focusId);
    const mob = suggestSequence(plan, "2026-09-29", "beweglichkeit");
    expect(mob.balance.share.beweglichkeit).toBeGreaterThan(r.balance.share.beweglichkeit);
  });
});

describe("hexed und Grundlagentempo", () => {
  it("hexed ersetzt Muscle-Ups, eigene Id, wieder auflösbar", async () => {
    const { BEASTS } = await import("../data");
    const { beastSkills, hexFor } = await import("./skills");
    const { beastById } = await import("./plan");
    const mu = BEASTS.find((b) => beastSkills(b).length === 1 && beastSkills(b)[0] === "muscle_up")!;
    const h = hexFor(mu, new Set())!;
    expect(h.name).toBe(`${mu.name} mutiert`);
    expect(h.work).toContain("Assisted Muscle-Ups (Band oder Kipping)");
    expect(h.id).toBe(`${mu.id}~hex`);
    expect(beastById(h.id)?.work).toBe(h.work);
    expect(hexFor(mu, new Set(["muscle_up"]))).toBeNull();
  });
  it("fehlt ein Skill, kommt die Bestie hexed in die Rotation statt herauszufallen", async () => {
    const { pickBeast, beastFamily } = await import("./plan");
    const s = sample();
    s.user = { ...s.user, skills: [] };
    const blk = { type: "beast" as const, id: "t", classes: ["bestie" as const] };
    const ws = Array.from({ length: 8 }, (_, i) => pickBeast(blk, { blockId: "b1", week: i + 1, profile: gym, state: s, reduced: false, downgrade: false })!);
    expect(ws.some((x) => x.id.endsWith("~hex"))).toBe(true);
    for (let i = 1; i < ws.length; i++) expect(beastFamily(ws[i].id).some((f) => beastFamily(ws[i - 1].id).includes(f))).toBe(false);
  });
  it("Assassin: Einzel, Doppel und Serien gemischt, ohne Wiederholung", async () => {
    const { pickBeast, beastFamily } = await import("./plan");
    // Der Bestientag mit Schwert (sonst füllt der Ersatzblock das Zeitbudget)
    const s0 = sample();
    const s = { ...s0, equipment: s0.equipment.map((e) => (e.id === "g" ? { ...e, has: { ...e.has, sword: true } } : e)), schedule: { Mo: "g", Di: "g", Do: "g", Fr: "g" } as AppState["schedule"] };
    const all = SKILLS.skills.map((x) => x.id);
    for (const skills of [all, all.filter((x) => x !== "muscle_up")]) {
      const st = { ...s, user: { ...s.user, skills } };
      const b = Object.values(FOCUS_BY_ID.assassin.roles).flatMap((r) => r.blocks).find((x) => x.type === "beast" && x.id === "sk-beast") as Extract<import("../types").Block, { type: "beast" }>;
      const prof = st.equipment.find((e) => e.id === "g")!;
      const ws = Array.from({ length: 10 }, (_, i) => pickBeast(b, { blockId: "b1", week: i + 1, profile: prof, state: st, reduced: false, downgrade: false })!);
      const fams = ws.flatMap((x) => [...new Set(beastFamily(x.id))]);
      expect(new Set(fams).size).toBe(fams.length);
      const kinds = new Set(ws.map((x) => (x.parts ? "pair" : x.repeat ? "double" : "single")));
      expect(kinds.size).toBeGreaterThanOrEqual(2);
    }
  });
  it("hexed mit Faktor: Pistols ×2 Squats, Dragon Flags ×3 Leg Raises, eine Id, Dragon Flags in der Basis", async () => {
    const { beastById } = await import("./plan");
    const { hexFor } = await import("./skills");
    const lw = BEASTS.find((b) => b.name === "Lindwurm")!;
    const hx = hexFor(lw, new Set(["pullup"]))!;
    expect(hx.id).toBe("ng-thor~hex");
    expect(hx.work).toContain("100/80/60 Squats");
    expect(beastById(hx.id)?.name).toBe("Lindwurm mutiert");
    const wj = BEASTS.find((b) => b.name === "Wilde Jagd")!;
    expect(wj.work).toContain("4 Dragon Flags");
    expect(hexFor(wj, new Set(["pullup", "hspu"]))!.work).toContain("12 Leg Raises");
  });
  it("Kurzformen: weniger Runden, wenn die volle Bestie nicht ins Fenster passt; eigene Id, Familie bleibt", async () => {
    const { pickBeast, beastFamily, beastById, shortBeast, canShorten } = await import("./plan");
    const s = sample();
    const blk = { type: "beast" as const, id: "t", classes: ["plage" as const] };
    const ws = Array.from({ length: 12 }, (_, i) => pickBeast(blk, { blockId: "b1", week: i + 1, profile: { ...gym, id: "g" }, state: s, reduced: false, downgrade: false })!);
    expect(ws.some((x) => x.id.includes("~r"))).toBe(true);
    expect(new Set(ws.map((x) => beastFamily(x.id)[0])).size).toBeGreaterThanOrEqual(10);
    const sb = ws.find((x) => x.id.includes("~r"))!;
    expect(beastById(sb.id)?.name).toBe(sb.name);
    expect(shortBeast(BEASTS.find((b) => b.name === "Nachzehrer")!, 2)?.work).toBe("21/15 Pullups · 21/15 Handstand Pushups"); // Leiter: erste Stufen
    expect(shortBeast(BEASTS.find((b) => b.name === "Klabautermann")!, 3)?.work).toContain("Buy-out: 100 Single Unders"); // Buy-in/-out bleiben
    expect(canShorten(BEASTS.find((b) => b.name === "Undine")!)).toBe(false);
    expect(shortBeast(BEASTS.find((b) => b.name === "Banshee")!, 2)?.rounds).toBe(2);
  });
  it("spontaner fünfter Tag am Sonntag kommt nach den erledigten Einheiten, nicht in die Wochenmitte", () => {
    const s = sample();
    const b = { id: "bz", focusId: "assassin", label: "", start: "2026-09-28", end: "2026-12-06", load: "medium" as const, travel: false };
    const four = { ...s, plan: [b] };
    const f = FOCUS_BY_ID.assassin;
    const planned4 = dayRoleMap(four, b, f, 1);
    const dates: Record<string, string> = { Mo: "2026-09-28", Di: "2026-09-29", Do: "2026-10-01", Fr: "2026-10-02" };
    const sessions = planned4.map((d) => ({ id: `bz:1:${d.role}`, date: dates[d.day], blockId: "bz", focusId: "assassin", week: 1, role: d.role, profileId: d.profileId, entries: {}, drills: {}, done: true }));
    const five = { ...four, schedule: { ...four.schedule, So: "h" } as AppState["schedule"], sessions };
    const m = dayRoleMap(five, b, f, 1);
    expect(m.find((d) => d.day === "So")?.role).toBe("bonus");
    for (const d of planned4) expect(m.find((x) => x.day === d.day)?.role).toBe(d.role);
    // ohne erledigte Einheiten bleibt die geplante Reihenfolge (Bonus in der Wochenmitte)
    expect(dayRoleMap({ ...five, sessions: [] }, b, f, 1).find((d) => d.day === "So")?.role).not.toBe("bonus");
  });
  it("jeder Orden hat mindestens eine Bestie pro Woche", () => {
    for (const f of FOCI.filter((x) => !x.medley && !x.manual)) for (const ab of ["A", "B"]) {
      // 1.64: In den Lauf-Orden (Troubadour) trägt der Lauf, was sonst die Bestie trägt
      const n = f.week_4.flatMap((rk) => f.roles[rk].blocks).filter((b) => (b.type === "beast" || (b.type === "module" && b.module === "run")) && (!b.rotation || b.rotation === ab)).length;
      expect(n, `${f.id} ${ab}`).toBeGreaterThanOrEqual(1);
    }
  });
  it("kein Laufen: Laufblock wird Bestie", async () => {
    const { collectItems } = await import("../ui/session/items");
    const { sessionId } = await import("../ui/session/ctx");
    const s = sample();
    const block = { id: "bx", focusId: "conqueror", start: "2026-09-28", end: "2026-12-06", label: "", load: "medium" as const, travel: false };
    s.plan = [block];
    const focus = FOCUS_BY_ID.conqueror;
    s.noRun = { [sessionId("bx", 2, "ausdauer")]: true };
    const items = collectItems({ state: s, update: () => {}, block, focus, week: 2, roleKey: "ausdauer", profile: gym, date: "2026-10-06", reduced: false });
    expect(items.some((it) => it.block.type === "beast")).toBe(true);
  });
});

describe("Testwoche als eigener Block", () => {
  it("letzte Woche wird Testwoche, nichts verschiebt sich; Blockfolge lässt sie stehen", async () => {
    const { followedByTest, isTestBlock } = await import("./plan");
    const { setTestWeek } = await import("./stack");
    const { suggestSequence } = await import("./sequence");
    const s = sample();
    const plan = setTestWeek(s.plan, "b1", true, "t2");
    expect(plan.find((b) => b.id === "b1")!.end).toBe("2026-11-23");
    expect(plan.find((b) => b.id === "t2")).toMatchObject({ start: "2026-11-24", end: "2026-11-30", focusId: "test" });
    expect(plan.find((b) => b.id === "b2")!.start).toBe(s.plan[1].start);
    expect(isTestBlock(plan.find((b) => b.id === "t2"))).toBe(true);
    expect(followedByTest(plan, plan.find((b) => b.id === "b1")!)).toBe(true);
    const r = suggestSequence(plan, "2026-09-29", "allround");
    expect(r.items.find((x) => x.id === "t2")).toMatchObject({ focusId: "test", locked: true });
  });
});

describe("Wochenform", () => {
  it("drei Tage: vierter Tag eingearbeitet, in der Zeit, Bestie bleibt", async () => {
    const { shapeFocus } = await import("./weekplan");
    const { estimateRole } = await import("./duration");
    const P = { gym, home, reise };
    for (const f of FOCI.filter((x) => !x.medley && !x.manual)) {
      const s = shapeFocus(f, 3);
      for (const k of s.week_3) expect(estimateRole(s.roles[k], P[s.roles[k].location]).total, `${f.id}.${k}`).toBeLessThanOrEqual(Math.max(f.roles[k].minutes, 60) + 8);
      expect(s.week_3.some((k) => s.roles[k].blocks.some((b) => b.type === "beast" || (b.type === "module" && b.module === "run"))), f.id).toBe(true);
    }
    const k3 = shapeFocus(FOCUS_BY_ID.knight, 3);
    const names = k3.week_3.flatMap((k) => k3.roles[k].blocks.flatMap((b) => (b.type === "single" ? [b.slot.name] : b.type === "superset" ? b.slots.map((x) => x.name) : [])));
    // Vorderseite/Rückseite (1.76): die kurze Vorderseite A geht in den anderen drei Tagen auf
    expect(names).toContain("Smith Machine Shoulder Press");
  });
  it("fünf Tage: Zusatztag in der Mitte", () => {
    expect(defaultRoles(FOCUS_BY_ID.knight, 5)).toEqual(["pull", "push", "bonus", "pump", "legs"]);
  });
  it("Harlequin: jede Woche ein anderer Orden", async () => {
    const { focusFor, medleySequence } = await import("./weekplan");
    const s = sample();
    const b = { ...s.plan[0], focusId: "harlequin" };
    const seq = medleySequence(s, b);
    expect(focusFor(s, b, 1)!.id).toBe(seq[0]);
    expect(focusFor(s, b, 2)!.id).toBe(seq[1]);
    expect(seq[0]).not.toBe(seq[1]);
    expect(focusFor(s, b, seq.length + 1)!.id).toBe(seq[0]);
  });
});

describe("Wochenvolumen", () => {
  it("jede Kraftübung in den Orden zählt für mindestens einen Muskel", async () => {
    const { musclesOf } = await import("./volume");
    const { EXERCISES } = await import("../data");
    const missing = new Set<string>();
    for (const f of FOCI) for (const r of Object.values(f.roles)) for (const b of r.blocks) {
      const slots = b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : b.type === "contrast" ? [b.heavy] : [];
      for (const s of slots) {
        if ((s.prog ?? "none") === "none" || (s.kind ?? "strength") !== "strength") continue;
        const eq = EXERCISES[s.name]?.equip;
        if (eq === "cardio" || eq === "skill") continue;
        if (!Object.keys(musclesOf(s.name)).length) missing.add(s.name);
      }
    }
    expect([...missing]).toEqual([]);
  });
  it("zählt Sätze pro Muskel, mitbeteiligte halb, Richtwert nach Erfahrung", async () => {
    const { weeklyVolume, volumeRange } = await import("./volume");
    const s = sample();
    const e = (name: string, n: number): SessionEntry => ({ key: `x|${name}`, slotId: "x", name, prog: "double", sets: Array.from({ length: n }, () => ({ done: true, reps: 8, weight: 20 })) });
    s.sessions = [{ id: "s1", date: "2026-09-29", blockId: "b1", focusId: "knight", week: 2, role: "upper_a", profileId: "g", entries: { a: e("BB Bench Press", 4), b: e("Cable Lat Pulldown", 3) }, drills: {}, done: true }];
    const [w] = weeklyVolume(s, "2026-10-10");
    expect(w.sets.Brust).toBe(4);
    expect(w.sets.Trizeps).toBe(2);
    expect(w.sets.Rücken).toBe(3);
    expect(volumeRange({ ...s.user, level: "einsteiger" })).toEqual([6, 10]);
    expect(volumeRange({ ...s.user, volumeRange: [12, 16] })).toEqual([12, 16]);
  });
});

describe("Messfehler in der Testauswertung", () => {
  it("kleine Unterschiede gelten als gleich", async () => {
    const { evaluateBlock } = await import("./norms");
    const s = sample();
    s.tests = { "t-sprint30": [{ date: "2026-06-01", blockId: "b0", value: 4.32, raw: "4.32" }, { date: "2026-11-25", blockId: "b1", value: 4.29, raw: "4.29" }],
      "t-broad": [{ date: "2026-06-01", blockId: "b0", value: 200, raw: "200" }, { date: "2026-11-25", blockId: "b1", value: 212, raw: "212" }] };
    const ev = evaluateBlock(s, "b1");
    const t = Object.fromEntries(ev.domains.flatMap((d) => d.tests).map((x) => [x.test.id, x.change]));
    expect(t["t-sprint30"]).toBe("same");
    expect(t["t-broad"]).toBe("better");
  });
});

describe("Gleiche Übung, gleiche Gewichtsdaten", () => {
  it("Ersatz an anderer Stelle nimmt das jüngste Gewicht dieser Übung, auf die Stufen des Profils gelegt", async () => {
    const { sharedState } = await import("./progression");
    const homeP: EquipmentProfile = { ...home, dumbbells: [4, 5.5, 7, 8.5, 10, 11.5, 13] };
    const r = resolveSlot({ id: "x", name: "DB Lateral Raise", sets: 3, reps: "12-15", prog: "double" }, homeP)!;
    const slots = {
      "a|DB Lateral Raise": { weight: 10, target: 13, stage: 0, fb: [], topHits: 0, updated: "2026-10-01" },
      "b|DB Lateral Raise": { weight: 12, target: 12, stage: 0, fb: [], topHits: 0, updated: "2026-10-05" },
      "c|Cable Lateral Raise": { weight: 30, target: 12, stage: 0, fb: [], topHits: 0, updated: "2026-10-09" },
    };
    const st = sharedState(slots, r)!;
    expect(st.weight).toBe(12);
    expect(suggest(r, st, 1, homeP).weight).toBe(11.5);
  });
});

describe("Ortswechsel und OK-Steigerung", () => {
  const studio: EquipmentProfile = { ...gym, dumbbells: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20] };
  const homeP: EquipmentProfile = { ...home, dumbbells: [4, 5.5, 7, 8.5, 10, 11.5, 13, 14.5] };
  const slot = { id: "lr", name: "DB Lateral Raise", sets: 3, reps: "12-15", prog: "double" as const };
  const entry = (r: ReturnType<typeof resolveSlot>, w: number, reps: number[], fb: "ok" | "leicht"): SessionEntry =>
    ({ key: r!.key, slotId: "lr", name: r!.name, prog: "double", feedback: fb, sets: reps.map((x) => ({ done: true, reps: x, weight: w })) });
  it("12 kg im Studio leicht: Sprung auf 14 kg, Landung auf mindestens 8 (1.52), zuhause 13 kg mit mehr Wiederholungen", () => {
    const rs = resolveSlot(slot, studio)!;
    const st = advance(rs, undefined, entry(rs, 12, [12, 12, 12], "leicht"), studio, "2026-10-01");
    const gymS = suggest(rs, st, 1, studio);
    expect(gymS.weight).toBe(14);
    expect(gymS.targetReps).toBeGreaterThanOrEqual(8);
    expect(gymS.targetReps).toBeLessThanOrEqual(12);
    const rh = resolveSlot(slot, homeP)!;
    const homeS = suggest(rh, st, 1, homeP);
    expect(homeS.weight).toBe(13);
    expect(homeS.targetReps).toBeGreaterThanOrEqual(9);
  });
  it("12 kg im Studio OK: zuhause 11,5 kg mit mehr Wiederholungen", () => {
    const rs = resolveSlot(slot, studio)!;
    const st = advance(rs, undefined, entry(rs, 12, [12, 12, 12], "ok"), studio, "2026-10-01");
    const homeS = suggest(resolveSlot(slot, homeP)!, st, 1, homeP);
    expect(homeS.weight).toBe(11.5);
    expect(homeS.targetReps).toBeGreaterThanOrEqual(14);
  });
  it("weight: erstes „OK“ steigert schon, „Schwer“ hält", () => {
    const r = resolveSlot({ id: "bp", name: "BB Bench Press", sets: 3, reps: "5", prog: "weight" }, gym)!;
    const e = (fb: "ok" | "schwer", w: number): SessionEntry =>
      ({ key: r.key, slotId: "bp", name: r.name, prog: "weight", feedback: fb, sets: [5, 5, 5].map((x) => ({ done: true, reps: x, weight: w })) });
    const st = advance(r, undefined, e("ok", 80), gym, "d1");
    expect(st.weight! > 80).toBe(true);
    expect(st.target).toBe(5);
    const st2 = advance(r, st, e("schwer", st.weight!), gym, "d2");
    expect(st2.weight).toBe(st.weight);
    expect(st2.target).toBe(5);
  });
});

describe("Bestien: Ausrüstung und Wochenvolumen", () => {
  it("Zahhak braucht Ringe und Band", async () => {
    const { beastFits, beastNeeds } = await import("./plan");
    const k = BEASTS.find((b) => b.name === "Zahhak")!;
    expect([...beastNeeds(k)].sort()).toEqual(["band", "band_or_cable", "rings"]);
    const withRings: EquipmentProfile = { ...home, has: { ...home.has, rings: true }, bands: ["mittel"] };
    expect(beastFits(k, withRings)).toBe(true);
    expect(beastFits(k, { ...withRings, has: { ...withRings.has, rings: false } })).toBe(false);
    const undine = BEASTS.find((b) => b.name === "Undine")!;
    // Rudergerät schließt die Bestie nicht aus: fehlt es, werden nur die Row-Elemente am Ort ersetzt (Bestie zählt als mutiert)
    expect(beastFits(undine, { ...withRings, has: { ...withRings.has, rower: false } })).toBe(true);
    expect(beastFits(undine, { ...withRings, has: { ...withRings.has, rower: true } })).toBe(true);
  });
  it("Füllt der Ort eine Cardio-Lücke durch nichts, wird die Bestie dort nicht gewählt", async () => {
    const { pickBeast } = await import("./plan");
    const st = emptyState();
    const nothing: EquipmentProfile = { ...home, has: { ...home.has, run: false, rope: false } };
    // Undine braucht das Row-Element, Puck die Sprints: ohne Strecke, Geräte und Springseil passt keine von beiden
    for (const id of ["ng-nanna", "ng-loki"]) {
      const b = pickBeast({ type: "beast", id: "t", classes: ["bestie"], pool: [id], strict: true }, { blockId: "x", week: 1, profile: nothing, state: st, reduced: false, downgrade: false });
      expect(b, id).toBeNull();
    }
    // Mit Springseil füllt das Seil die Lücke (mutiert)
    const rope = { ...nothing, has: { ...nothing.has, rope: true } };
    const undine = pickBeast({ type: "beast", id: "t", classes: ["bestie"], pool: ["ng-nanna"], strict: true }, { blockId: "x", week: 1, profile: rope, state: st, reduced: false, downgrade: false });
    expect(undine!.id).toBe("ng-nanna~hex");
    expect(undine!.work).toContain("Seilspringen");
  });
  it("Bestien zählen nach Päckchen: Undine (10 Muscle-Ups · 100 Squats · 10 Muscle-Ups · Rudern)", async () => {
    const { beastSets } = await import("./volume");
    // Fortgeschritten: Muscle-Ups 3 am Stück → je 4 Päckchen, zweimal = 8 halbe Sätze; Squats 40 → 3 Päckchen
    const v = beastSets("ng-nanna");
    const mu = (await import("./volume")).musclesOf("Muscle-Ups");
    expect(v.Rücken).toBeCloseTo(8 * 0.5 * (mu.Rücken ?? 0));
    expect(v.Quadrizeps).toBeCloseTo(3 * 0.5 * ((await import("./volume")).musclesOf("Squats").Quadrizeps ?? 0));
    expect(v.Brust ?? 0).toBe(0); // Rudern zählt nicht
  });
});

describe("Lastbestien", () => {
  it("Item, Timecap, 1RM-Prozent, Rekord nur im Timecap", async () => {
    const { capOf, loadKind, pctLift, oneRM, suggestLoad, loadRecord } = await import("./loadbeast");
    const by = (n: string) => BEASTS.find((b) => b.name === n)!;
    expect(loadKind(by("Kusarikku"))).toBe("kettlebell");
    expect(loadKind(by("Anzu"))).toBe("dumbbell");
    expect(loadKind(by("Ugallu"))).toBe("barbell");
    expect(loadKind(by("Peri"))).toBe("band");
    expect(loadKind(by("Pazuzu"))).toBe("sandbag");
    expect(loadKind(by("Undine"))).toBeNull();
    expect(capOf(by("Lamassu"))).toBe(17);
    expect(capOf(by("Undine"))).toBeNull();
    const lam = by("Lamassu");
    expect(pctLift(lam)).toEqual({ exercise: "BB Bench Press", pct: 0.5 });
    const s = sample();
    expect(suggestLoad(s, lam, gym)).toBeNull(); // 1RM unbekannt: selbst festlegen
    const withRM = { ...s, oneRM: { "BB Bench Press": { kg: 100, date: "2026-10-01" } } };
    expect(suggestLoad(withRM, lam, gym)?.kg).toBe(50);
    const logged = { ...s, sessions: [{ id: "x", date: "2026-10-01", blockId: "b1", focusId: "knight", week: 1, role: "a", profileId: "g", drills: {}, done: true,
      entries: { k: { key: "k", slotId: "k", name: "BB Bench Press", prog: "double" as const, sets: [{ done: true, reps: 5, weight: 90 }] } } }] };
    expect(oneRM(logged, "BB Bench Press")?.kg).toBe(105);
    const rec = loadRecord(lam, [{ date: "a", seconds: 900, kg: 50 }, { date: "b", seconds: 1200, kg: 60 }, { date: "c", seconds: 1000, kg: 55 }]);
    expect(rec?.kg).toBe(55); // 60 kg lag über dem Timecap von 17 Min
  });
  it("Vorschlag liegt auf vorhandenen Hanteln: Technik gut → eine höher, unsauber oder Timecap gerissen → eine tiefer", async () => {
    const { suggestLoad } = await import("./loadbeast");
    const anzu = BEASTS.find((b) => b.name === "Anzu")!; // Kurzhantel, Timecap 14 Min
    const p: EquipmentProfile = { ...home, dumbbells: [8, 10, 12.5, 15, 17.5], kettlebells: [] };
    const s = sample();
    const at = (t: Partial<import("../types").BeastTime>) => ({ ...s, beastTimes: { [anzu.id]: [{ date: "a", seconds: 600, kg: 12.5, ...t }] } });
    expect(suggestLoad(s, anzu, p)?.kg).toBe(12.5); // Startwert 12 → nächste vorhandene
    expect(suggestLoad(at({ tech: "gut" }), anzu, p)?.kg).toBe(15);
    expect(suggestLoad(at({ tech: "schlecht" }), anzu, p)?.kg).toBe(10);
    expect(suggestLoad(at({ tech: "gut", seconds: 900 }), anzu, p)?.kg).toBe(10);
    expect(suggestLoad(at({}), anzu, p)?.kg).toBe(12.5);
  });
});

describe("Keine Bestie zweimal hintereinander", () => {
  it("alle Orden, 12 Wochen, mit und ohne Skill-Training, auch nach Entlastungswochen: Vorwoche und Folgewoche teilen keine Bestie", async () => {
    const { beastFamily } = await import("./plan");
    const s = sample();
    const users = [s.user, { ...s.user, skills: [], skillTraining: true }, { ...s.user, skills: ["pullup", "dip"], skillTraining: true }];
    const bad: string[] = [];
    for (const f of FOCI) {
      const blocks = Object.values(f.roles).flatMap((r) => r.blocks).filter((x) => x.type === "beast") as Extract<import("../types").Block, { type: "beast" }>[];
      for (const b of blocks) for (const user of users) for (const prof of [{ ...gym, id: "g" }, { ...reise, id: "r" }]) {
        const st = { ...s, user };
        for (let w = 2; w <= 12; w++) for (const prevRed of [false, true]) {
          const o = (week: number, reduced: boolean) => pickBeast(b, { blockId: `b-${f.id}`, week, profile: prof, state: st, reduced, downgrade: false });
          const a = o(w - 1, prevRed), c = o(w, false);
          if (!a || !c) continue;
          const fa = new Set(beastFamily(a.id));
          if (beastFamily(c.id).some((x) => fa.has(x))) bad.push(`${f.id}/${b.id} W${w - 1}${prevRed ? "(entl.)" : ""}→W${w}: ${a.name} → ${c.name}`);
        }
      }
    }
    if (bad.length) console.log(bad.join("\n"));
    expect(bad).toEqual([]);
  }, 60000);
  it("geloggte Bestie der Vorwoche zählt, auch aus der vorigen Phase", () => {
    const s = sample();
    const b = Object.values(FOCUS_BY_ID.assassin.roles).flatMap((r) => r.blocks).find((x) => x.type === "beast" && x.id === "sk-beast") as Extract<import("../types").Block, { type: "beast" }>;
    const plan = [{ id: "b-assassin", focusId: "assassin", label: "", start: "2026-10-05", end: "2026-11-29", load: "medium" as const, travel: false }];
    const st = { ...s, plan };
    const opts = { blockId: "b-assassin", week: 1, profile: { ...gym, id: "g" }, state: st, reduced: false, downgrade: false };
    const w1 = pickBeast(b, opts)!;
    const prev = { id: "x:9:a", date: "2026-10-02", blockId: "x", focusId: "slayer", week: 9, role: "a", profileId: "g", entries: {}, drills: {}, done: true, beast: { id: w1.id, seconds: 900 } };
    const w1b = pickBeast(b, { ...opts, state: { ...st, sessions: [prev] } })!;
    expect(w1b.id).not.toBe(w1.id);
  });
});

describe("Nord und Süd", () => {
  it("Morgenlandbestien haben externen Widerstand, Nordbestien nicht, und die Namen passen", async () => {
    const { beastRegion } = await import("./plan");
    const sued = BEASTS.filter((b) => beastRegion(b) === "sued").map((b) => b.name).sort();
    expect(sued).toEqual(["Alû", "Anzu", "Asag", "Bahamut", "Bakhtak", "Basmu", "Burak", "Div", "Edimmu", "Ghaddar", "Ghul", "Girtablullu", "Gugalanna", "Huma", "Humbaba", "Ifrit", "Karkadann", "Kingu", "Kusarikku", "Lahmu", "Lamaschtu", "Lamassu", "Lilitu", "Mantikor", "Marid", "Nasnas", "Pazuzu", "Peri", "Qarin", "Rabisu", "Roch", "Schahmaran", "Schedu", "Sila", "Simurgh", "Sirrusch", "Tiamat", "Ugallu", "Utukku", "Zahhak"]);
    expect(BEASTS.filter((b) => beastRegion(b) === "nord").length).toBe(66);
    expect(beastRegion(BEASTS.find((b) => b.name === "Undine")!)).toBe("nord");
  });
});

describe("Zeitbudget der Bestie", () => {
  it("Bestie plus Rest der Einheit bleibt in der Tagesdauer (Rolle, mindestens Orden-Richtwert)", async () => {
    const { pickBeast, beastBudget, beastMinutes } = await import("./plan");
    const { estimateRole, blockSeconds } = await import("./duration");
    const { rotationLetter, focusFor } = await import("./weekplan");
    const s = sample();
    for (const f of FOCI) for (const [rk, role] of Object.entries(f.roles)) for (const b of role.blocks) {
      if (b.type !== "beast" || b.pool?.length) continue;
      const st = { ...s, plan: [{ id: "b1", focusId: f.id, label: "", start: "2026-09-28", end: "2026-12-20", load: "medium" as const, travel: false }] };
      for (const prof of st.equipment) for (const week of [1, 2]) {
        // Cardio-Erhalt (1.93): ersetzte Bestien stehen diese Woche nicht im Plan
        // … und eine gewanderte zweite Bestie (1.96) steht an einem anderen Tag mit eigenem Zeitfenster
        if (!focusFor(st as never, st.plan[0] as never, week)!.roles[rk]?.blocks.some((x) => x.type === "beast" && x.id === b.id)) continue;
        const opts = { blockId: "b1", week, profile: prof, state: st, reduced: false, downgrade: false };
        const x = pickBeast(b, opts);
        if (!x) continue;
        const budget = beastBudget(b, opts);
        // A/B je Tag nach erledigten Einheiten (1.71): die Rolle so, wie die Woche sie zeigt
        const ab = rotationLetter(st as never, st.plan[0] as never, rk, week);
        if (b.rotation && b.rotation !== ab) continue; // Bestie der anderen Rotation ist diese Woche nicht da
        const shown = { ...role, blocks: role.blocks.filter((x) => !x.rotation || x.rotation === ab).map((x) => ({ ...x, rotation: undefined })) };
        const rest = estimateRole(shown, prof, st.user, week).total - blockSeconds(b, prof) / 60;
        if (budget < 6) continue; // Tag ohne Platz: kürzeste Bestie
        expect(rest + beastMinutes(x, undefined).min, `${f.id}.${rk} ${prof.id} W${week} ${x.name}`).toBeLessThanOrEqual((role.cap ?? Math.max(role.minutes, f.session_min)) + 0.5);
      }
    }
  }, 120000);
});

describe("Normen für Frauen", () => {
  it("jede Norm für Männer hat ein Gegenstück für Frauen", async () => {
    const norms = (await import("../../data/modules/norms.json")).default as { norms: { test: string; variant?: string; sex: string }[] };
    const key = (n: { test: string; variant?: string }) => `${n.test}|${n.variant ?? ""}`;
    const w = new Set(norms.norms.filter((n) => n.sex === "w").map(key));
    expect(norms.norms.filter((n) => n.sex === "m").map(key).filter((k) => !w.has(k))).toEqual([]);
  });
});

describe("Wiederholungs-Progression", () => {
  it("zählt vom Geschafften: 2 × 20 bei Ziel 15 → 21; Sehr leicht +2; Schwer hält; verfehlt bleibt das Ziel", async () => {
    const { advance } = await import("./progression");
    const r = resolveSlot({ id: "nk", name: "Neck Curl", sets: 2, reps: "15-25", prog: "reps" }, gym)!;
    const e = (reps: number[], fb?: SessionEntry["feedback"]): SessionEntry => ({ key: r.key, slotId: "nk", name: r.name, prog: "reps", feedback: fb, sets: reps.map((x) => ({ done: true, reps: x })) });
    expect(advance(r, undefined, e([20, 20], "ok"), gym, "2026-10-08").target).toBe(21);
    expect(advance(r, undefined, e([20, 20], "sehrleicht"), gym, "2026-10-08").target).toBe(22);
    expect(advance(r, undefined, e([20, 20], "schwer"), gym, "2026-10-08").target).toBe(20);
    const st = advance(r, undefined, e([20, 20], "ok"), gym, "2026-10-08");
    expect(advance(r, st, e([21, 18], "ok"), gym, "2026-10-09").target).toBe(21);
  });
});

describe("Zusatzlast nach der Wiederholungsgrenze", () => {
  it("Neck Curl: bis 30, dann mit Zusatzlast 15–20; Liegestütz schon ab 20", async () => {
    const { advance, loadPhase, repCap } = await import("./progression");
    expect([repCap("Neck Curl"), repCap("Hanging Leg Raise"), repCap("Push-Up")]).toEqual([30, 25, 20]);
    const r = resolveSlot({ id: "nk", name: "Neck Curl", sets: 2, reps: "15-25", prog: "reps" }, home)!;
    const e = (reps: number[]): SessionEntry => ({ key: r.key, slotId: "nk", name: r.name, prog: "reps", feedback: "ok", sets: reps.map((x) => ({ done: true, reps: x })) });
    const s29 = advance(r, undefined, e([29, 29]), home, "2026-10-11");
    expect([s29.target, s29.loaded]).toEqual([30, undefined]);
    const s30 = advance(r, s29, e([30, 30]), home, "2026-10-12");
    expect(s30.loaded).toBe(true);
    expect(s30.target).toBe(15);
    expect(s30.weight).toBeGreaterThan(0);
    const lr = loadPhase(r, s30, home);
    expect([lr.name, lr.equip, lr.prog, lr.reps, lr.loadable]).toEqual(["Neck Curl", "plate", "double", "15-20", true]);
  });
  it("Übung ohne Zusatzlast-Möglichkeit steigt weiter über die Grenze", async () => {
    const { advance } = await import("./progression");
    const r = resolveSlot({ id: "db", name: "Dead Bug", sets: 2, reps: "8/Seite", prog: "reps" }, home)!;
    const e: SessionEntry = { key: r.key, slotId: "db", name: r.name, prog: "reps", feedback: "ok", sets: [{ done: true, reps: 30 }, { done: true, reps: 30 }] };
    const st = advance(r, undefined, e, home, "2026-10-11");
    expect([st.target, st.loaded]).toEqual([31, undefined]);
  });
});


