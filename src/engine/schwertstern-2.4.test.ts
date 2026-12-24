/* 2.4 (Friedrich 23.12.2026): Schwert als fünfter Sternbereich, Skill-Karte Schwert in Kensei, Ansagen folgen dem Lernweg */
import { describe, expect, it } from "vitest";
import { CALLS, FOCI } from "../data";
import { emptyState, EQUIPMENT_PRESETS } from "../store";
import type { AppState, Block, PlanBlock } from "../types";
import { callView } from "./call";
import { estimateRole, drillSeconds } from "./duration";
import { dayRoleMap, moduleDrills, PATHS, pathLevel, STERN_CAP, sternContent } from "./plan";
import { STAR_DIMS } from "./stars";
import { answerCall, callProof, callSkill, openCall, SWORD_STARS, swordStarLine, swordStars } from "./swordstars";
import { blockReady } from "./technique";
import { focusFor } from "./weekplan";

const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" }, h = { ...EQUIPMENT_PRESETS[1].make(), id: "h" };
g.has = { ...g.has, sword: true }; h.has = { ...h.has, sword: true };
const gates = PATHS.sword.levels.slice(1).map((l) => l.skill!);
const klinge = { type: "module", module: "call", variant: "klinge" } as Extract<Block, { type: "module" }>;
const user = (skills: string[] | null) => ({ ...emptyState().user, skills });
const week = (id: string, sword: { g: boolean; h: boolean }, skills: string[] = []) => {
  const eq = [{ ...g, has: { ...g.has, sword: sword.g } }, { ...h, has: { ...h.has, sword: sword.h } }];
  const b = { id: "b", focusId: id, label: "", start: "2027-01-04", end: "2027-03-28", load: "medium", travel: false } as PlanBlock;
  const st = { ...emptyState(), equipment: eq, schedule: { Mo: "g", Di: "g", Do: "h", Fr: "g" }, plan: [b], user: user(skills) } as unknown as AppState;
  const f = focusFor(st, b, 2)!;
  return dayRoleMap(st, b, f, 2).map((d) => ({ id: d.profileId, r: f.roles[d.role], min: estimateRole(f.roles[d.role], d.profileId === "g" ? eq[0] : eq[1], st.user, 2).total }));
};
const has = (r: { blocks: Block[] }, v: string) => r.blocks.some((b) => b.type === "module" && b.variant === v);

describe("Schwert-Sterne", () => {
  it("folgen der Reihenfolge des Lernwegs und bleiben aus der schwächsten Dimension heraus", () => {
    expect(SWORD_STARS.flat()).toEqual(gates);
    expect(STAR_DIMS).toHaveLength(4);
  });
  it("brauchen Technik und Ansage, der Reihe nach", () => {
    expect(swordStars(null)).toBe(0);
    expect(swordStars(["schwert_hiebe"])).toBe(0);
    expect(openCall(["schwert_hiebe"])).toBe(1);
    expect(swordStars(["schwert_hiebe", callSkill(1)])).toBe(1);
    expect(swordStars([...gates, callSkill(2)])).toBe(0);
    expect(swordStars([...gates, ...[1, 2, 3, 4, 5].map(callSkill)])).toBe(5);
    expect(swordStarLine(["schwert_hiebe", callSkill(1)])).toBe("Schwert ★☆☆☆☆");
  });
  it("alte Häkchen bleiben: nach Bindearbeit und Drehhau zählen die Meisterhiebe sofort", () => {
    const old = ["schwert_hiebe", "schwert_stiche", "schwert_kombi", "schwert_meister"];
    expect(PATHS.sword.levels[pathLevel("sword", old)].name).toBe("Bindearbeit");
    expect(PATHS.sword.levels[pathLevel("sword", [...old, "schwert_bind", "schwert_wechsel"])].name).toBe("Klinge & Faust");
  });
  it("Antwort Ja gibt den Stern beim Abschließen, Nein nicht, eine alte Antwort auch nicht", () => {
    const st = { ...emptyState(), user: user(["schwert_hiebe"]) } as AppState;
    expect(callProof(answerCall(st, 1, true, "2027-01-04"), "2027-01-04")).toEqual([callSkill(1)]);
    expect(callProof(answerCall(st, 1, false, "2027-01-04"), "2027-01-04")).toEqual([]);
    expect(callProof(answerCall(st, 1, true, "2027-01-04"), "2027-01-11")).toEqual([]);
  });
});

describe("Ansagen folgen dem Lernweg", () => {
  it("jede Ansage-Stufe heißt wie die Stufe im Lernweg", () => {
    for (const v of ["klinge", "speed_klinge"]) expect(CALLS[v].levels.map((l) => l.name)).toEqual(PATHS.sword.levels.map((l) => l.name));
  });
  it("Stern ohne Ansage: seine Hiebe kommen doppelt, nichts Späteres; danach die aktuelle Stufe", () => {
    const a = callView(klinge, user(["schwert_hiebe"]), 1, g)!;
    expect(a.star).toBe(1);
    expect(new Set(a.pool)).toEqual(new Set(CALLS.klinge.levels[0].cues));
    const b = callView(klinge, user(["schwert_hiebe", callSkill(1)]), 1, g)!;
    expect(b.star).toBeUndefined();
    expect(b.pool.filter((c) => c === "Oberstich")).toHaveLength(2);
  });
  it("keine Stufe ohne Ansagen", () => { for (let n = 0; n <= gates.length; n++) { const v = callView(klinge, user(gates.slice(0, n)), 1, g)!; expect(v.pool.length).toBeGreaterThan(3); expect(v.def.levels[v.level].cues.length).toBeGreaterThan(0); } });
});

describe("Skill-Karte Schwert", () => {
  it("jede Woche etwa sechs Minuten; über die Wochen kommt die ganze Stufe dran", () => {
    for (let n = 0; n <= gates.length; n++) {
      const u = user(gates.slice(0, n)), seen = new Set<string>();
      for (let w = 1; w <= 6; w++) {
        const ds = moduleDrills("stern", u, w);
        expect(ds.length).toBeGreaterThan(0);
        expect(ds.reduce((a, d) => a + drillSeconds(d, d.groups), 0)).toBeLessThanOrEqual(STERN_CAP);
        ds.forEach((d) => seen.add(d.id));
      }
      expect([...seen].sort()).toEqual(sternContent(u.skills).map((d) => d.id).sort());
    }
  });
  it("die Stufe steigt erst, wenn auch das Päckchen der anderen Woche sitzt", () => {
    const p = (date: string) => ({ r: "perfekt" as const, date, n: 2 });
    expect(blockReady({ tech: { a: p("2027-01-11") } }, ["a"], "2027-01-11", ["a", "b"])).toBe(false);
    expect(blockReady({ tech: { a: p("2027-01-11"), b: p("2027-01-04") } }, ["a"], "2027-01-11", ["a", "b"])).toBe(true);
  });
  it("Kensei: einmal pro Woche, dahinter die Ansage; ohne Schwert-Warm-up am selben Tag, mit am anderen", () => {
    for (const s of [[], gates.slice(0, 3), gates]) {
      const ds = week("kensei", { g: true, h: true }, s), star = ds.filter((d) => has(d.r, "stern"));
      expect(star).toHaveLength(1);
      const bl = star[0].r.blocks, i = bl.findIndex((b) => b.type === "module" && b.variant === "stern");
      expect(bl[i + 1]).toMatchObject({ module: "call", variant: "klinge", short: true });
      expect(star[0].r.warmup).not.toContain("kensei_sword");
      expect(ds.filter((d) => d.r.warmup?.includes("kensei_sword"))).toHaveLength(1);
      for (const d of ds) { expect(has(d.r, "skill")).toBe(true); expect(d.min).toBeLessThanOrEqual(70.5); }
    }
  });
  it("Kensei: nur an einem Ort mit Schwert, ohne Schwert gar nicht", () => {
    expect(week("kensei", { g: false, h: true }).filter((d) => has(d.r, "stern")).map((d) => d.id)).toEqual(["h"]);
    expect(week("kensei", { g: false, h: false }).some((d) => has(d.r, "stern"))).toBe(false);
  });
  it("andere Orden behalten den Ansage-Drill", () => {
    const ds = week("knight", { g: true, h: true });
    expect(ds.some((d) => has(d.r, "stern"))).toBe(false);
    expect(ds.some((d) => has(d.r, "klinge"))).toBe(true);
  });
  it("Orden mit eigenem Schwertblock: Ansage nur, solange ein Nachweis fehlt, direkt nach dem Block (2.4.1)", () => {
    const own = FOCI.filter((f) => week(f.id, { g: true, h: true }).some((d) => d.r.blocks.some((b) => b.type === "module" && b.module === "sword" && b.variant !== "stern")));
    expect(own.length).toBeGreaterThan(0);
    for (const f of own) {
      const calls = (skills: string[]) => week(f.id, { g: true, h: true }, skills).flatMap((d) => { expect(d.min, f.id).toBeLessThanOrEqual(70.5); return d.r.blocks.flatMap((b, i) => (b.type === "module" && b.variant === "klinge" ? [{ b, before: d.r.blocks[i - 1] }] : [])); });
      const none = calls([]).length;
      expect(calls(["schwert_hiebe", callSkill(1)]).length, f.id).toBe(none);
      const open = calls(["schwert_hiebe"]);
      expect(open.length, f.id).toBe(1);
      if (!none) { expect(open[0].b, f.id).toMatchObject({ short: true }); expect(open[0].before, f.id).toMatchObject({ module: "sword" }); }
    }
  });
});
