import { describe, expect, it } from "vitest";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import type { AppState, Session } from "../types";
import { loggedStars, maxStar, practiceFor, practiceSlot, skillsToAdd, starLevels, starLog, weakestDims } from "./stars";
import { ladderStart } from "./skills";

const sess = (entries: [string, { reps?: number; seconds?: number }[]][]): Session => ({
  id: "s", date: "2026-11-16", blockId: "b", focusId: "slayer", week: 1, role: "x", profileId: "g", done: true, drills: {},
  entries: Object.fromEntries(entries.map(([name, sets]) => [name, { key: `x|${name}`, slotId: "x", name, prog: "reps", sets: sets.map((s) => ({ done: true, ...s })) }])),
} as unknown as Session);
const st = (sessions: Session[], skills: string[] | null = []): AppState => { const s = emptyState(); return { ...s, sessions, user: { ...s.user, skills } }; };

describe("Skill-Sterne (1.51)", () => {
  it("ein Stern gilt erst mit allen Kriterien (1.51.3)", () => {
    const one = st([sess([["Push-Up", [{ reps: 20 }]], ["Push-Up (Kneeling)", [{ reps: 10 }]]])]);
    expect(starLevels(one).push).toBe(1);
    const all = st([sess([["Push-Up (Kneeling)", [{ reps: 10 }]], ["Push-Up", [{ reps: 20 }]], ["Push-Up (Deficit)", [{ reps: 10 }]], ["Dip", [{ reps: 5 }]]])]);
    expect(starLevels(all).push).toBe(2);
  });
  it("Dragon Flag allein gibt keine fünf Sterne Körperbeherrschung", () => {
    expect(starLevels(st([], ["dragon_flag"])).control).toBe(0);
    expect(starLevels(st([], ["dragon_flag", "planche"])).control).toBe(5);
  });
  it("Können-Häkchen erfüllen ihr Kriterium", () => {
    expect(starLevels(st([], ["pistol"])).legs).toBe(5);
    expect(loggedStars(st([sess([["L-Sit", [{ seconds: 10 }]]])])).skills.has("l_sit")).toBe(true);
  });
  it("verdiente Sterne setzen die passenden Häkchen nach (nie ohne Skillcheck)", () => {
    expect(skillsToAdd(st([sess([["Pull-Up", [{ reps: 5 }]]])]))).toEqual(["pullup"]);
    expect(skillsToAdd(st([sess([["Pull-Up", [{ reps: 5 }]]])], ["pullup"]))).toBeNull();
    expect(skillsToAdd(st([sess([["Pull-Up", [{ reps: 5 }]]])], null))).toBeNull();
  });
  it("alle Dimensionen haben fünf Sterne (Drücken seit 1.68); schwächste Dimension zuerst", () => {
    expect([maxStar("push"), maxStar("pull"), maxStar("legs"), maxStar("control")]).toEqual([5, 5, 5, 5]);
    expect(weakestDims({ push: 2, pull: 3, legs: 1, control: 2 }, 1)[0]).toBe("legs");
    expect(weakestDims({ push: 4, pull: 5, legs: 5, control: 5 }, 1)).toEqual(["push"]);
    expect(weakestDims({ push: 5, pull: 5, legs: 5, control: 5 }, 1)).toEqual([]);
  });
  it("Lernpfad: erst die Vorstufen, dann das Kriterium (One-Arm Pull-Up)", () => {
    const gym = EQUIPMENT_PRESETS[0].make();
    expect(practiceFor("pull", 4, gym)?.step.name).toBe("Archer Pull-Up");
    const log = starLog(st([sess([["Archer Pull-Up", [{ reps: 5 }]], ["Single-Arm Chin-Up (Finger-Assisted)", [{ reps: 3 }]]])]));
    const x = practiceFor("pull", 4, gym, log)!;
    expect(x.crit.name).toBe("Single-Arm Pull-Up");
    expect(["Band Single-Arm Chin-Up", "Single-Arm Chin-Up Negative"]).toContain(x.step.name);
    // Technik-Sperre (1.62): Archer zuletzt unsauber → bleibt die Übungsstufe, obwohl die Zahl stimmt
    expect(practiceFor("pull", 4, gym, log, new Set(), new Set(["Archer Pull-Up"]))!.step.name).toBe("Archer Pull-Up");
  });
  it("Skill-Karte: zwei Sätze", () => {
    expect(practiceSlot("legs", 0, EQUIPMENT_PRESETS[0].make(), "r")?.sets).toBe(2);
  });
  it("Leitern starten auf der Sternstufe: Ziehen 3 → Archer Ring Row", () => {
    const ladder = ["Ring Row", "Ring Row (Feet Elevated)", "Archer Ring Row"];
    expect(ladderStart(ladder, new Set(["star:pull:3"]))).toBe(2);
    expect(ladderStart(ladder, new Set(["star:pull:2"]))).toBe(1);
    expect(ladderStart(ladder, new Set(["star:pull:0"]))).toBe(0);
  });
});

describe("Händisch abhaken (1.51.4)", () => {
  it("abgehakte Kriterien zählen wie eingetragene", () => {
    expect(starLevels(st([], ["crit:Push-Up (Kneeling):10"])).push).toBe(1);
    expect(starLevels(st([], ["crit:Hollow Hold:30s", "crit:Crow Pose:10s"])).control).toBe(1);
  });
});

describe("Ring-Sterne ohne Schlinge (1.67)", () => {
  const gym = EQUIPMENT_PRESETS[0].make();
  const noSling = { ...gym, has: { ...gym.has, trx: false, rings: false } };
  it("Inverted Row × 13 zählt wie Ring Row × 10, × 12 noch nicht", () => {
    expect(starLevels(st([sess([["Inverted Row", [{ reps: 12 }]]])])).pull).toBe(0);
    expect(starLevels(st([sess([["Inverted Row", [{ reps: 13 }]]])])).pull).toBe(1);
    expect(starLevels(st([sess([["Ring Row", [{ reps: 10 }]]])])).pull).toBe(1);
  });
  it("ohne Ringe und Schlinge übt die Karte die Variante an der Stange", () => {
    const x = practiceFor("pull", 0, noSling);
    expect(x?.crit.name).toBe("Inverted Row");
    expect(x?.step.name).toBe("Inverted Row");
    expect(practiceFor("pull", 0, gym)?.crit.name).toBe("Ring Row");
  });
  it("Ring Dip × 5 oder Dip × 8 für den dritten Drück-Stern", () => {
    const base: [string, { reps?: number }[]][] = [["Push-Up (Kneeling)", [{ reps: 10 }]], ["Push-Up", [{ reps: 20 }]], ["Push-Up (Deficit)", [{ reps: 10 }]], ["Dip", [{ reps: 8 }]], ["Archer Push-Up", [{ reps: 5 }]], ["Pike Push-Up", [{ reps: 10 }]]];
    expect(starLevels(st([sess(base)])).push).toBe(3);
    expect(starLevels(st([sess(base.map(([n, s]) => [n, n === "Dip" ? [{ reps: 6 }] : s]))])).push).toBe(2);
  });
});
