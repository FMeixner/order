/* Alte Datenstände und Sicherungen: jede frühere Form muss sauber laden und weiterlaufen. */
import { describe, expect, it } from "vitest";
import v01 from "./fixtures/state-0.1.json";
import v020 from "./fixtures/state-0.20.json";
import v030 from "./fixtures/state-0.30.json";
import { migrate } from "./store";
import { chapterOf } from "./engine/saga";
import { weeklyVolume } from "./engine/volume";
import { freezePlan, dayRoleMap } from "./engine/plan";
import { focusFor } from "./engine/weekplan";
import { collectItems } from "./ui/session/items";
import { allRuns } from "./engine/runs";
import type { AppState } from "./types";

const fixtures: [string, unknown][] = [["0.1", v01], ["0.20", v020], ["0.30", v030]];

describe("Alte Datenstände laden", () => {
  for (const [v, raw] of fixtures) it(`${v}: lädt, Plan, Einheiten, Flugblatt und Volumen laufen`, () => {
    const s = migrate(JSON.parse(JSON.stringify(raw)));
    expect(s.sessions.length).toBe((raw as AppState).sessions.length);
    expect(s.user.asym).toBeUndefined();
    expect(s.user.skillTraining).toBeUndefined();
    for (const e of s.equipment) expect(typeof e.has.sword).toBe("boolean");
    // hexed-Ids zusammengeführt
    for (const id of Object.keys(s.beastTimes)) expect(id).not.toMatch(/~hex:/);
    for (const se of s.sessions) for (const r of allRuns(se)) expect(r.id).not.toMatch(/~hex:/);
    const pb = s.plan[0];
    const st: AppState = { ...s, plan: freezePlan(s.plan, "2026-10-07") ?? s.plan };
    for (const w of [1, 2]) {
      const f = focusFor(st, pb, w)!;
      for (const d of dayRoleMap(st, pb, f, w)) {
        const profile = st.equipment.find((e) => e.id === d.profileId)!;
        expect(() => collectItems({ state: st, block: pb, focus: f, week: w, roleKey: d.role, profile, date: "2026-10-07", reduced: false } as never)).not.toThrow();
      }
    }
    expect(() => chapterOf(st, pb, "2026-10-07")).not.toThrow();
    expect(weeklyVolume(st, "2026-10-07").length).toBeGreaterThan(0);
  });
  it("0.1: Doppelmesser wird zum Schwert am Heim-Profil", () => {
    const s = migrate(JSON.parse(JSON.stringify(v01)));
    expect(s.equipment.find((e) => e.name === "Zuhause")?.has.sword).toBe(true);
    expect(s.user.doppelmesser).toBeUndefined();
  });
  it("0.45: Orte ohne Kategorie, Tausche je Ort, Dip-Barren und Bauchroller aus der alten Kategorie", () => {
    const raw = JSON.parse(JSON.stringify(v01));
    raw.equipment.push({ ...raw.equipment[1], id: "eq-zwei", name: "Ferienwohnung" });
    raw.swaps = { "kb-2:home": "DB Split Squat", "kb-1:gym": "KB Swing" };
    const s = migrate(raw);
    expect(s.equipment.every((e) => !("tier" in e))).toBe(true);
    const [studio, zuhause, fewo] = s.equipment;
    expect([studio.has.dip, studio.has.wheel, zuhause.has.dip, zuhause.has.wheel]).toEqual([true, true, false, true]);
    expect(s.swaps).toEqual({ [`kb-2:${zuhause.id}`]: "DB Split Squat", [`kb-2:${fewo.id}`]: "DB Split Squat", [`kb-1:${studio.id}`]: "KB Swing" });
    // ein zweites Laden ändert nichts
    expect(migrate(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
  it("0.20: alle hexed-Fassungen teilen sich eine Bestzeit", () => {
    const s = migrate(JSON.parse(JSON.stringify(v020)));
    expect(s.beastTimes["ng-nanna~hex"].length).toBe(2);
  });
  it("Sicherung: aktueller Stand übersteht Export und Import unverändert", () => {
    const s = migrate(JSON.parse(JSON.stringify(v030)));
    const st = { ...s, plan: freezePlan(s.plan, "2026-10-07") ?? s.plan };
    expect(migrate(JSON.parse(JSON.stringify(st)))).toEqual(st);
  });
  it("1.80: Ordenswechsel-Entscheidungen überleben den Import, alte Sicherungen bekommen eine leere Map", () => {
    const old = migrate(JSON.parse(JSON.stringify(v030)));
    expect(old.transitionDecisions).toEqual({});
    const key = "previous:2026-12-20:next:2026-12-21";
    const saved = { ...old, transitionDecisions: { [key]: "extend" as const } };
    expect(migrate(JSON.parse(JSON.stringify(saved))).transitionDecisions).toEqual({ [key]: "extend" });
  });
  it("kaputte Datei: leerer Stand statt Absturz", () => {
    expect(migrate(null).sessions).toEqual([]);
    expect(migrate("quatsch").onboarded).toBe(false);
  });
  it("0.39: zusammengeführte Übungen behalten ihre Daten (Weighted Pull-Up → Pull-Up, Top-Satz → Grundübung)", () => {
    const raw = JSON.parse(JSON.stringify(v030));
    raw.slots = { "gl-mo-2|Weighted Pull-Up": { weight: 10, target: 6, stage: 0, fb: [], topHits: 0, updated: "2026-10-01" } };
    raw.sessions[0].entries = { "gpp-strength|Back Squat Top-Satz": { key: "gpp-strength|Back Squat Top-Satz", slotId: "gpp-strength", name: "Back Squat Top-Satz", prog: "topset", sets: [{ done: true, reps: 3, weight: 100 }] } };
    raw.oneRM = { "Weighted Dip": { kg: 30, date: "2026-10-01" } };
    const s = migrate(raw);
    expect(s.slots["gl-mo-2|Pull-Up"].weight).toBe(10);
    expect(s.sessions[0].entries["gpp-strength|BB Back Squat"].name).toBe("BB Back Squat");
    expect(s.oneRM?.Dip.kg).toBe(30);
  });
});

describe("Doppelte Übungen zusammengeführt (0.60)", () => {
  it("benennt Verlauf und eingefrorene Fassung um, ohne die Fassung aufzutauen", async () => {
    const { emptyState } = await import("./store");
    const { FOCUS_BY_ID } = await import("./data");
    const frozenFoci = JSON.parse(JSON.stringify({ assassin: FOCUS_BY_ID.assassin }).split('"Cable Curl"').join('"Cable Biceps Curl"'));
    const s = { ...emptyState(), onboarded: true,
      plan: [{ id: "b1", focusId: "assassin", label: "", start: "2026-09-28", end: "2026-12-06", load: "medium", travel: false, frozen: { at: "2026-09-28", foci: frozenFoci } }],
      slots: { "kas-5|Cable Biceps Curl": { weight: 25, target: 10, stage: 0, fb: [], topHits: 0, updated: "2026-10-13" } } };
    const m = migrate(JSON.parse(JSON.stringify(s)));
    expect(m.plan[0].frozen).toBeDefined();
    expect(m.plan[0].frozen!.at).toBe("2026-09-28");
    expect(JSON.stringify(m.plan[0].frozen)).not.toContain("Cable Biceps Curl");
    expect(m.slots["kas-5|Cable Curl"]?.weight).toBe(25);
  });
});

describe("Fassung beim Abschließen umbenennen (1.70.2)", () => {
  it("alte Namen im gespeicherten Tagesplan passen nach dem Umbenennen wieder zu den Einträgen", () => {
    const st = migrate({ ...JSON.parse(JSON.stringify(v030)), sessions: [{
      id: "s1", date: "2026-12-07", blockId: "b", focusId: "slayer", week: 5, role: "r", profileId: "p", drills: {}, done: true,
      entries: { "w-mo-4c|Close-Grip Chin-Up": { key: "w-mo-4c|Close-Grip Chin-Up", slotId: "w-mo-4c", name: "Close-Grip Chin-Up", prog: "double", sets: [{ done: true, reps: 6 }] } },
      plan: { name: "Oberkörper schwer", blocks: [{ type: "single", slot: { id: "w-mo-4c", name: "Close-Grip Chin-Up", sets: 4, reps: "6", prog: "double" } }] },
    }] } as never);
    const se = st.sessions.find((x) => x.id === "s1")!;
    expect(Object.keys(se.entries)).toEqual(["w-mo-4c|Chin-Up (Close-Grip)"]);
    expect(JSON.stringify(se.plan)).toContain("Chin-Up (Close-Grip)");
    expect(JSON.stringify(se.plan)).not.toContain("Close-Grip Chin-Up");
  });
});

describe("Waffen zusammengelegt (1.75)", () => {
  it("Lernstände wandern aufs Kurzschwert, die Stufe bleibt, nur einmal", async () => {
    const { migrate } = await import("./store");
    const { pathLevel } = await import("./engine/plan");
    const old = { user: { skills: ["schwert_hiebe", "schwert_stiche", "schwert_kombi", "schwert_faust", "langschwert_hiebe"] } };
    const before = 4; // alter Weg: Hiebe, Stiche, Kombi, Klinge & Faust → Stufe Drehhau (Index 4)
    const s = migrate(old);
    expect(s.weaponMerge).toBe(true);
    expect(s.user.skills).toEqual(expect.arrayContaining(["schwert_meister", "schwert_bind"]));
    expect(pathLevel("sword", s.user.skills)).toBe(before + 2); // gleiche Stufe (Drehhau) im neuen Weg
    const ls = migrate({ user: { skills: ["schwert_hiebe", "langschwert_hiebe", "langschwert_meister", "langschwert_ort"] } });
    expect(ls.user.skills).toEqual(expect.arrayContaining(["schwert_meister", "schwert_bind"]));
    // einmalig: wer danach Kombiformen schafft, muss die Meisterhiebe selbst lernen
    const later = migrate({ ...s, user: { skills: ["schwert_hiebe", "schwert_stiche", "schwert_kombi"] } });
    expect(later.user.skills).not.toContain("schwert_meister");
  });
});
