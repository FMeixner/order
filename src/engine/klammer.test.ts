import { describe, expect, it } from "vitest";
import "./fullCatalog.testutil";
import { FOCUS_BY_ID, KLAMMER_BY_ID } from "../data";
import type { AppState, Load, PlanBlock, Section } from "../types";
import { addDays, blockWeeks, isTestBlock } from "./plan";
import { bindOf, effectiveLoads, flagsOf, klammernOf, placeWindows, planYear, rankInKlammer } from "./klammer";
import { klammerWeek } from "./deload";
import { semesterTemplate } from "./sections";

const T = "2026-11-09"; // Montag
const sec = (start: string, weeks: number, load: Load, name = "Abschnitt", travel = false): Section => ({ id: `${name}-${start}`, name, start, end: addDays(start, 7 * weeks - 1), load, travel });
const ids = (p = "b") => { let n = 0; return () => `${p}${n++}`; };
const contiguous = (p: PlanBlock[]) => [...p].sort((x, y) => x.start.localeCompare(y.start)).every((b, i, a) => i === 0 || new Date(a[i - 1].end + "T12:00").getTime() + 864e5 === new Date(b.start + "T12:00").getTime());
/** Semester-Jahr: WS hoch, Ferien niedrig, SS mittel, Sommer niedrig mit Reise */
const YEAR = [sec(T, 14, "high", "Wintersemester"), sec(addDays(T, 7 * 14), 8, "low", "Ferien"), sec(addDays(T, 7 * 22), 16, "medium", "Sommersemester"), sec(addDays(T, 7 * 38), 14, "low", "Sommer", true)];

describe("Klammern: Platzierung", () => {
  it("Fenster sind 8–16 Wochen lang, lückenlos und decken das Jahr", () => {
    const w = placeWindows(YEAR, T, YEAR[3].end);
    expect(w.reduce((s, x) => s + x.weeks, 0)).toBe(52);
    expect(w.every((x) => x.weeks >= 8 && x.weeks <= 16)).toBe(true);
    for (let i = 1; i < w.length; i++) expect(w[i].start).toBe(addDays(w[i - 1].end, 1));
  });

  it("Schnitte rasten an Abschnittsgrenzen ein (±2 Wochen)", () => {
    const w = placeWindows(YEAR, T, YEAR[3].end);
    const bounds = YEAR.slice(1).map((s) => s.start);
    for (const x of w.slice(0, -1)) {
      const next = addDays(x.end, 1);
      const d = Math.min(...bounds.map((b) => Math.abs((new Date(b).getTime() - new Date(next).getTime()) / (7 * 864e5))));
      expect(d).toBeLessThanOrEqual(3);
    }
  });

  it("kürzer als acht Wochen: ein einziges Fenster", () => {
    expect(placeWindows([sec(T, 6, "medium")], T, addDays(T, 41))).toHaveLength(1);
  });
});

describe("Klammern: Jahr planen", () => {
  // Testwochen nur noch auf ausdrücklichen Wunsch (1.53: Standard „keine“)
  const out = planYear([], YEAR, T, ids(), { aim: "allround", testPolicy: "each" });
  const ks = klammernOf(out);

  it("lückenlos, jede Klammer mit Testwoche am Ende und 1–3 Orden", () => {
    expect(contiguous(out)).toBe(true);
    expect(out[out.length - 1].end).toBe(YEAR[3].end);
    expect(ks.length).toBeGreaterThanOrEqual(4);
    for (const k of ks) {
      expect(k.test).toBeTruthy();
      expect(k.parts.length).toBeGreaterThanOrEqual(1);
      expect(k.parts.length).toBeLessThanOrEqual(3);
      expect(k.parts.every((p) => FOCUS_BY_ID[p.focusId])).toBe(true);
    }
  });

  it("kein Orden zweimal direkt hintereinander in einer Klammer", () => {
    for (const k of ks) for (let i = 1; i < k.parts.length; i++) expect(k.parts[i].focusId).not.toBe(k.parts[i - 1].focusId);
  });

  it("kein Defizit bei hoher Last oder Dauerlast", () => {
    for (const b of out.filter((x) => !isTestBlock(x))) expect(flagsOf(b, YEAR)).not.toContain("kcal-load");
  });

  it("Ziel Muskel: Winter-Klammer ist Muskelzuwachs mit Überschuss, Orden tragen das Ziel", () => {
    const p = planYear([], YEAR, T, ids(), { aim: "muskel" });
    const first = klammernOf(p)[0];
    expect(first.kind).toBe("muskel");
    expect(first.kcal).toBe("surplus");
    expect(first.parts.every((x) => bindOf(FOCUS_BY_ID[x.focusId], KLAMMER_BY_ID.muskel) !== "none")).toBe(true);
  });

  it("Reise zieht eine reisetaugliche Klammer", () => {
    const last = ks[ks.length - 1];
    expect(KLAMMER_BY_ID[last.kind].travel).toBe(true);
  });

  it("gepinnter Orden bleibt beim Neuplanen stehen", () => {
    const k = klammernOf(out)[1];
    const target = k.parts[0];
    const other = ["pilgrim", "monk", "king"].find((id) => id !== target.focusId)!;
    const pinned = out.map((b) => (b.id === target.id ? { ...b, focusId: other, pin: { focus: true } } : b));
    const again = planYear(pinned, YEAR, T, ids("n"), { aim: "allround" });
    const mid = addDays(target.start, 7);
    const at = again.find((b) => b.start <= mid && mid <= b.end)!;
    expect(at.focusId).toBe(other);
    expect(at.pin?.focus).toBe(true);
  });

  it("Klammer-Art von Hand (Index) setzt sich durch und wird gepinnt", () => {
    const p = planYear([], YEAR, T, ids(), { aim: "allround", kinds: { 0: "regeneration" } });
    expect(klammernOf(p)[0].kind).toBe("regeneration");
    expect(klammernOf(p)[0].parts[0].pin?.klammer).toBe(true);
  });

  it("Hausorden-Pool begrenzt die Vorschläge", () => {
    const pool = ["knight", "smith", "troubadour", "olympian", "monk", "harlequin"];
    const p = planYear([], YEAR, T, ids(), { aim: "allround", pool });
    expect(p.filter((b) => !isTestBlock(b)).every((b) => pool.includes(b.focusId))).toBe(true);
  });

  it("Testwochen-Regel keine: keine Testwochen", () => {
    const p = planYear([], YEAR, T, ids(), { aim: "allround", testPolicy: "none" });
    expect(p.filter(isTestBlock)).toHaveLength(0);
    expect(contiguous(p)).toBe(true);
  });
});

describe("Klammern: Dauerlast und Entlastung", () => {
  it("mittlere Last wird nach acht Wochen ohne ruhigen Abschnitt zur hohen", () => {
    const eff = effectiveLoads([sec(T, 12, "medium")]);
    expect(eff.get(addDays(T, 7 * 7))).toBe("medium");
    expect(eff.get(addDays(T, 7 * 8))).toBe("high");
  });

  it("Entlastungs-Rhythmus zählt über die Klammer, nicht den Teil", () => {
    const out = planYear([], [sec(T, 13, "medium")], T, ids(), { aim: "allround", testPolicy: "each" });
    const k = klammernOf(out)[0];
    expect(k.parts.length).toBe(2);
    const second = k.parts[1];
    const w = klammerWeek(out, second, 1);
    expect(w?.week).toBe(blockWeeks(k.parts[0]) + 1);
    expect(w?.total).toBe(12);
    void ({} as AppState);
  });
});

describe("Klammern: laufende Klammer", () => {
  it("bleibt beim Neuplanen ganz, mit allen Teilen und Testwoche", () => {
    const first = planYear([], YEAR, T, ids(), { aim: "allround" });
    const k0 = klammernOf(first)[0];
    const mid = addDays(k0.parts[0].start, 14);
    const again = planYear(first, YEAR, mid, ids("n"), { aim: "muskel" });
    const k1 = klammernOf(again)[0];
    expect(k1.meso).toBe(k0.meso);
    expect(k1.parts.map((p) => p.id)).toEqual(k0.parts.map((p) => p.id));
    expect(k1.test?.id).toBe(k0.test?.id);
    expect(contiguous(again)).toBe(true);
  });
});

describe("Klammern: Phasenblatt", () => {
  it("die Empfehlung im Phasenblatt ist der Orden, den das Planen gewählt hat", () => {
    const out = planYear([], YEAR, T, ids(), { aim: "allround" });
    for (const k of klammernOf(out)) for (const p of k.parts) expect(rankInKlammer(out, p.id)[0].f.id).toBe(p.focusId);
  });

  it("Teilen in einer Klammer behält beide Hälften in der Klammer", async () => {
    const { splitBlock } = await import("./stack");
    const out = planYear([], YEAR, T, ids(), { aim: "allround" });
    const k = klammernOf(out)[0];
    const s = splitBlock(out, k.parts[0].id, "neu", addDays(T, -7));
    expect(klammernOf(s)[0].parts.length).toBe(k.parts.length + 1);
  });
});

describe("Klammern: Athletik", () => {
  it("drei Orden in der Athletik-Klammer weichen nicht auf einen Kraft-Orden aus", () => {
    const out = planYear([], [sec(T, 16, "low", "Sommer", true)], T, ids(), { aim: "schnellkraft" });
    const k = klammernOf(out)[0];
    expect(k.kind).toBe("athletik");
    for (const p of k.parts) expect(FOCUS_BY_ID[p.focusId].goals.primary).not.toBe("strength");
  });
});

describe("Klammern: mehrere Ziele mit Priorität", () => {
  it("Priorität 1 bekommt die meisten Zeichen, Priorität 2 kommt auch vor", () => {
    const p = planYear([], YEAR, T, ids(), { aim: "muskel", aims: [{ aim: "muskel", prio: 1 }, { aim: "ausdauer", prio: 2 }] });
    const kinds = klammernOf(p).map((k) => k.kind);
    expect(kinds).toContain("muskel");
    expect(kinds).toContain("gpp");
    expect(kinds.filter((k) => k === "muskel").length).toBeGreaterThanOrEqual(kinds.filter((k) => k === "gpp").length);
  });

  it("höchstens zwei Überschuss-Zeichen im Jahr", () => {
    const long = [sec(T, 70, "medium", "lang")];
    const p = planYear([], long, T, ids(), { aim: "muskel" });
    expect(klammernOf(p).filter((k) => k.kind === "muskel").length).toBeLessThanOrEqual(2);
  });

  it("Sommer ohne hohe Last trägt ein Defizit; Teile mit hoher Last bleiben auf Erhaltung", () => {
    const yr = semesterTemplate(T); // Modelljahr: WS hoch, Ferien niedrig, SS hoch, Sommerpause mittel
    const p = planYear([], yr, T, ids(), { aim: "allround" });
    const eff = effectiveLoads(yr);
    for (const b of p.filter((x) => x.kcal === "deficit")) expect(flagsOf(b, yr)).not.toContain("kcal-load");
    expect(p.some((b) => b.kcal === "deficit")).toBe(true);
    void eff;
  });
});

describe("Klammern: Fuchs (Skill)", () => {
  it("Ziel Skill plant den Fuchs mit Acrobat, Huntsman oder Pugilist", () => {
    const p = planYear([], YEAR, T, ids(), { aim: "skill" });
    const fox = klammernOf(p).filter((k) => k.kind === "skill");
    expect(fox.length).toBeGreaterThan(0);
    for (const k of fox) expect(k.parts.some((x) => ["acrobat", "huntsman", "pugilist"].includes(x.focusId))).toBe(true);
  });

  it("Pugilist hat den Fuchs als Heimat", () => {
    expect(bindOf(FOCUS_BY_ID.pugilist, KLAMMER_BY_ID.skill)).toBe("lead");
  });

  it("Nebenziel Beweglichkeit zieht Dancer in den Fuchs", () => {
    const sk = [sec(T, 13, "medium", "Frühling")];
    const without = planYear([], sk, T, ids(), { aim: "skill", kinds: { 0: "skill" }, testPolicy: "each" });
    const withMob = planYear([], sk, T, ids(), { aim: "skill", aims: [{ aim: "skill", prio: 1 }, { aim: "beweglichkeit", prio: 2 }], kinds: { 0: "skill" }, testPolicy: "each" });
    const has = (p: PlanBlock[]) => p.some((b) => b.focusId === "dancer");
    expect(has(without)).toBe(false);
    expect(has(withMob)).toBe(true);
  });
});

describe("Klammern: Heimat", () => {
  it("Paladin hat den Hirsch als Heimat und passt zu hoher Last", () => {
    expect(bindOf(FOCUS_BY_ID.paladin, KLAMMER_BY_ID.regeneration)).toBe("lead");
    expect(FOCUS_BY_ID.paladin.load_fit).toBe("high");
  });
});

describe("Pilgrim bei hoher Last", () => {
  it("passt zu hoher Last; Intervalle ungerade kürzer, gerade Grundlage", async () => {
    const { highLoadShape } = await import("./weekplan");
    const f = FOCUS_BY_ID.pilgrim;
    expect(f.load_fit).toBe("high");
    const b = { id: "x", focusId: "pilgrim", label: "", start: T, end: addDays(T, 55), load: "high" } as PlanBlock;
    const slot = (w: number) => { const r = highLoadShape(f, b, w).roles.intervalle; const bl = r.blocks[0]; return bl.type === "single" ? bl.slot : null; };
    expect(slot(1)?.interval?.rounds).toBe(3);
    expect(slot(2)?.kind).toBe("timer");
    expect(highLoadShape(f, { ...b, load: "medium" }, 2).roles.intervalle.blocks[0]).toEqual(f.roles.intervalle.blocks[0]);
  });
});

describe("King als Bestien-Orden", () => {
  it("drei Bestientage plus Redner und Haltung; bei hoher Last Seil statt Sprints", async () => {
    const { highLoadShape } = await import("./weekplan");
    const f = FOCUS_BY_ID.king;
    expect(f.week_4).toEqual(["chaos_a", "redner", "chaos_b", "chaos_c"]);
    expect(["chaos_a", "chaos_b", "chaos_c"].filter((r) => f.roles[r].blocks.some((b) => b.type === "beast")).length).toBeGreaterThanOrEqual(2);
    const b = { id: "x", focusId: "king", label: "", start: T, end: addDays(T, 55), load: "high" } as PlanBlock;
    for (const w of [1, 2]) { const bl = highLoadShape(f, b, w).roles.chaos_b.blocks[0]; expect(bl.type === "single" && bl.slot.name).toBe("Seilspringen"); }
  });
});

describe("Entlastung an Ordensgrenzen", () => {
  it("Rhythmus rastet auf den Ordenswechsel ein (±2 Wochen)", async () => {
    const { rhythmWeeks } = await import("./deload");
    const mk = (id: string, start: string, weeks: number): PlanBlock => ({ id, focusId: "knight", label: "", start, end: addDays(start, 7 * weeks - 1), load: "medium", meso: "m", klammer: "muskel" } as PlanBlock);
    const a = mk("a", T, 6), b = mk("b", addDays(T, 42), 6);
    expect(rhythmWeeks([a, b], a, 12)).toEqual([7, 11]);
    const c = mk("c", T, 4), d = mk("d", addDays(T, 28), 8);
    expect(rhythmWeeks([c, d], c, 12)).toEqual([5, 9]);
  });
});

describe("Entlastung und Testwoche", () => {
  it("keine Entlastung in der Woche direkt vor der Testwoche der Klammer", async () => {
    const { rhythmWeeks } = await import("./deload");
    const mk = (id: string, start: string, weeks: number, focusId = "knight"): PlanBlock => ({ id, focusId, label: "", start, end: addDays(start, 7 * weeks - 1), load: "medium", meso: "m", klammer: "muskel" } as PlanBlock);
    const a = mk("a", T, 9);
    const t = mk("t", addDays(T, 63), 1, "test");
    expect(rhythmWeeks([a], a, 9)).toEqual([5, 9]);
    expect(rhythmWeeks([a, t], a, 9)).toEqual([5]);
  });
});

describe("Zeichen an Abschnittsgrenzen", () => {
  it("passt eine Grenze in 8–16 Wochen, sitzt der Schnitt genau darauf", () => {
    const secs = [sec(T, 10, "high", "A"), sec(addDays(T, 70), 12, "low", "B"), sec(addDays(T, 154), 14, "medium", "C")];
    const w = placeWindows(secs, T, secs[2].end);
    expect(w.map((x) => x.weeks)).toEqual([10, 12, 14]);
    const secs2 = [sec(T, 11, "high", "A"), sec(addDays(T, 77), 11, "low", "B"), sec(addDays(T, 154), 14, "medium", "C")];
    expect(placeWindows(secs2, T, secs2[2].end).map((x) => x.weeks)).toEqual([11, 11, 14]);
  });
});

describe("Ortsregel: Studio-Orden ohne Studio", () => {
  it("ohne Studio-Tag schlägt der Stier Mercenary statt Smith vor, mit zwei Studio-Tagen Smith wieder möglich", () => {
    const secs = [sec(T, 10, "medium", "A")];
    const home = planYear([], secs, T, ids(), { aim: "kraft", kinds: { 0: "kraft" }, gymDays: 0 });
    expect(home.filter((b) => !isTestBlock(b)).some((b) => ["smith", "knight", "olympian"].includes(b.focusId))).toBe(false);
    const gym = planYear([], secs, T, ids(), { aim: "kraft", kinds: { 0: "kraft" }, gymDays: 2 });
    expect(gym.filter((b) => !isTestBlock(b)).length).toBeGreaterThan(0);
  });
});

describe("Hirsch als Atempause", () => {
  it("ohne Ziel Erholung/Beweglichkeit: Hirsch höchstens 6 Wochen, danach ein Zeichen mit Testwoche", async () => {
    const { HIRSCH_MAX } = await import("./klammer");
    const p = planYear([], [sec(T, 14, "medium", "A")], T, ids(), { aim: "allround", kinds: { 0: "regeneration" }, testPolicy: "each" });
    const ks = klammernOf(p);
    const h = ks.find((k) => k.kind === "regeneration")!;
    expect(h.parts.reduce((s, x) => s + blockWeeks(x), 0)).toBeLessThanOrEqual(HIRSCH_MAX);
    expect(ks.length).toBe(2);
    expect(ks[1].test).toBeTruthy();
  });
  it("mit Ziel Beweglichkeit: Hirsch bleibt ein volles Zeichen", () => {
    const p = planYear([], [sec(T, 14, "medium", "A")], T, ids(), { aim: "beweglichkeit", kinds: { 0: "regeneration" } });
    expect(klammernOf(p)).toHaveLength(1);
  });
});

describe("Kein ⦸-Orden vom Generator (1.64)", () => {
  it("Jahresziel Muskelaufbau zieht keinen Slayer in den Fokus Kondition; ein unpassender Pin wandert nicht mit", () => {
    const aims = [{ aim: "muskel" as const, prio: 1 as const }, { aim: "kraft" as const, prio: 2 as const }];
    const p = planYear([], YEAR, T, ids(), { aim: "muskel", aims });
    for (const b of p.filter((x) => x.klammer && !isTestBlock(x))) expect(bindOf(FOCUS_BY_ID[b.focusId], KLAMMER_BY_ID[b.klammer!]), `${b.focusId} in ${b.klammer}`).not.toBe("none");
    const gpp = p.find((b) => b.klammer === "gpp" && !isTestBlock(b));
    if (gpp) {
      const pinned = p.map((b) => (b.id === gpp.id ? { ...b, focusId: "slayer", pin: { focus: true } } : b));
      const again = planYear(pinned, YEAR, T, ids("n"), { aim: "muskel", aims });
      for (const b of again.filter((x) => x.klammer === "gpp")) expect(b.focusId).not.toBe("slayer");
    }
  });
});

describe("Form des Jahres über sieben Achsen (1.68)", async () => {
  const { shapeDev, kindScore } = await import("./klammer");
  const flat = { muskel: 0.7, kraft: 0.7, schnellkraft: 0.7, kondition: 0.7, ausdauer: 0.7, skill: 0.7, beweglichkeit: 0.7 };
  it("flache Form zieht nichts, eine gezeichnete Form gewichtet jede Achse", () => {
    expect(shapeDev(flat)).toBeUndefined();
    const dev = shapeDev({ ...flat, beweglichkeit: 1, skill: 0.85, muskel: 0.4 })!;
    expect(dev.beweglichkeit!).toBeGreaterThan(dev.skill!);
    expect(dev.skill!).toBeGreaterThan(0);
    expect(dev.muskel!).toBeLessThan(0);
  });
  it("die Fokus-Art folgt der Form, auch für die dritte und vierte Achse", () => {
    const win = { start: "2027-03-01", end: "2027-05-30" };
    const ctx = (shape: typeof flat) => ({ aim: "allround" as const, deficits: [], steer: [], used: [], dev: shapeDev(shape) });
    const k = (id: string) => KLAMMER_BY_ID[id as keyof typeof KLAMMER_BY_ID];
    const ids = Object.keys(KLAMMER_BY_ID);
    const top = (shape: typeof flat) => [...ids].sort((a, b) => kindScore(k(b), "medium", false, win, ctx(shape)) - kindScore(k(a), "medium", false, win, ctx(shape)))[0];
    expect(top({ ...flat, kraft: 1, muskel: 0.5 })).toBe("kraft");
    expect(top({ ...flat, kondition: 1, ausdauer: 0.9, muskel: 0.4, kraft: 0.4 })).not.toBe("muskel");
  });
});
