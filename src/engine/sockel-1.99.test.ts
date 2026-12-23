import { describe, expect, it } from "vitest";
import { EXERCISES, FOCI } from "../data";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import { WEEKDAYS, type AppState, type PlanBlock, type Session, type Weekday } from "../types";
import { collectItems } from "../ui/session/items";
import { estimateRole, timedBeast } from "./duration";
import { BASE_PATTERNS, blockSlots, isPatternSlot, PATTERN_NAME, patternOf, secondOf } from "./patterns";
import { addDays, dayRoleMap } from "./plan";
import { forTime } from "./rft";
import { pulseTrend, vo2FromPulse } from "./performance";
import { focusFor } from "./weekplan";
import { musclesOf } from "./volume";

const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" }, h = { ...EQUIPMENT_PRESETS[1].make(), id: "h" };
const v = (d: string) => [{ date: d, value: 1, raw: "1", blockId: "b" }];
const mk = (focusId: string, sch: Partial<Record<Weekday, string>> = { Mo: "g", Di: "h", Do: "g", Sa: "h" }, extra: Partial<AppState> = {}) => {
  const b: PlanBlock = { id: "b", focusId, label: "", start: "2027-01-04", end: "2027-03-28", load: "medium", travel: false };
  return { b, st: { ...emptyState(), equipment: [g, h], schedule: sch, plan: [b], ...extra } as AppState };
};
const days = (st: AppState, b: PlanBlock, w: number) => { const f = focusFor(st, b, w)!; return dayRoleMap(st, b, f, w).map((d) => ({ ...d, f, r: f.roles[d.role], p: d.profileId === "g" ? g : h })); };
const min = (st: AppState, d: ReturnType<typeof days>[number], w: number) => estimateRole(d.r, d.p, st.user, w).total;
const items = (st: AppState, b: PlanBlock, w: number, d: ReturnType<typeof days>[number], date?: string) => collectItems({ state: st, block: b, focus: d.f, week: w, roleKey: d.role, profile: d.p, date: date ?? addDays("2027-01-04", (w - 1) * 7 + WEEKDAYS.indexOf(d.day)), reduced: false } as never);
const ORDERS = FOCI.map((f) => f.id);

describe("Sockel (1.99)", () => {
  it.each(ORDERS)("%s: jedes Grundmuster hat jede Woche einen harten Satz", (id) => {
    const { st, b } = mk(id);
    for (const w of [1, 2]) {
      const have = new Set(days(st, b, w).flatMap((d) => d.r.blocks).flatMap(blockSlots).filter(isPatternSlot).flatMap((s) => [patternOf(s.name), secondOf(s.name)]));
      for (const d of days(st, b, w)) if (d.r.rft && !timedBeast(d.r)) have.add(patternOf(d.r.rft.name)); // festes Reps for Time (2.1)
      expect(BASE_PATTERNS.filter((p) => !have.has(p)).map((p) => PATTERN_NAME[p]), `${id} W${w}`).toEqual([]);
    }
  });
  it.each(ORDERS)("%s: Skill-Erhalt höchstens einmal, je Domäne ein Satz, nicht doppelt zur Skill-Karte des Ordens", (id) => {
    const { st, b } = mk(id);
    const keep = days(st, b, 1).flatMap((d) => d.r.blocks).filter((x) => "keep" in x && x.keep === "skill");
    expect(keep.length).toBeLessThanOrEqual(1);
    for (const s of keep.flatMap(blockSlots)) expect(s.sets).toBe(1);
    if (id === "kensei") expect(keep).toHaveLength(0);
    if (id === "smith") expect(keep.flatMap(blockSlots)).toHaveLength(4);
  });
  it("Sprünge bleiben vor dem Skill-Satz; das Paar steht in der Einheit als eine Karte", () => {
    const { st, b } = mk("knight");
    for (const d of days(st, b, 1)) {
      const ids = d.r.blocks.flatMap(blockSlots).map((s) => s.id), pk = ids.findIndex((x) => x.startsWith("pk-")), sk = ids.findIndex((x) => x.startsWith("sk-"));
      if (pk >= 0 && sk >= 0) expect(pk).toBeLessThan(sk);
      const card = items(st, b, 1, d).filter((x) => x.block.type === "superset" && x.block.keep === "skill");
      expect(card.length).toBe(sk >= 0 ? 1 : 0);
    }
  });
});

describe("Zeit gewinnen (1.99)", () => {
  it.each(ORDERS)("%s: an vier Tagen bleibt jeder Tag bei höchstens 70 Minuten, ohne Satz- oder Übungsverlust", (id) => {
    const { st, b } = mk(id);
    for (const w of [1, 2, 3, 4]) {
      const ds = days(st, b, w);
      // Lange Läufe des Ordens (Laufbibliothek) sind sein Inhalt und dürfen länger sein
      for (const d of ds.filter((x) => !x.r.blocks.some((y) => y.type === "module" && y.module === "run"))) expect(min(st, d, w), `${id} W${w} ${d.day}`).toBeLessThanOrEqual(70);
      // Alle Übungen des Ordens stehen genau einmal in der Woche, mit ihren Sätzen (A/B der Woche)
      const orig = ds[0].f.week_4.flatMap((rk) => FOCI.find((x) => x.id === ds[0].f.id)!.roles[rk].blocks);
      const want = orig.filter((x) => !x.rotation).flatMap(blockSlots).filter((s) => !s.kind || s.kind === "strength");
      const got = ds.flatMap((d) => d.r.blocks).flatMap(blockSlots);
      for (const s of want) { const hit = got.filter((x) => x.id === s.id); expect(hit.length, `${id} ${s.name}`).toBe(1); expect(hit[0].sets, s.name).toBe(s.sets); }
    }
  });
  it("Supersets: höchstens ein Satz Unterschied, nie dieselben Muskeln", () => {
    for (const id of ORDERS) {
      const { st, b } = mk(id);
      for (const d of days(st, b, 1)) for (const x of d.r.blocks) if (x.type === "superset" && x.slots.some((s) => s.why?.some((y) => y.startsWith("Als Superset, um Zeit")))) {
        const n = x.slots.map((s) => s.sets ?? 3);
        expect(Math.abs(n[0] - n[1]), x.slots.map((s) => s.name).join()).toBeLessThanOrEqual(1);
        // Die Übung mit weniger Sätzen steht hinten: Ihr letzter Satz ist die Pause der anderen
        expect(n[0]).toBeGreaterThanOrEqual(n[1]);
        const [a, c] = x.slots.map((s) => musclesOf(s.name));
        expect(Object.keys(a).some((m) => a[m] === 1 && c[m] === 1)).toBe(false);
      }
    }
  });
  it("mitten in der Woche springt nichts um: nach dem ersten erledigten Tag bleiben die übrigen gleich", () => {
    for (const id of ["kensei", "smith", "knight", "monk", "barbarian"]) {
      const { st, b } = mk(id);
      const d0 = days(st, b, 1);
      const s = { ...st, sessions: [{ id: `b:1:${d0[0].role}`, date: "2027-01-04", blockId: "b", focusId: id, week: 1, role: d0[0].role, profileId: "g", entries: {}, drills: {}, done: true, plan: d0[0].r } as Session] };
      expect(days(s, b, 1).map((d) => d.r.blocks), id).toEqual(d0.map((d) => d.r.blocks));
    }
  });
  it("eigene Supersets gehen vor: gelöst bleibt gelöst", () => {
    const { st, b } = mk("knight");
    const d = days(st, b, 1).find((x) => x.r.blocks.some((y) => y.type === "superset" && y.slots.some((s) => s.why?.some((z) => z.startsWith("Als Superset, um")))))!;
    const sup = d.r.blocks.find((y) => y.type === "superset" && y.slots.some((s) => s.why?.some((z) => z.startsWith("Als Superset, um")))) as { slots: { id: string }[] };
    const e = { ...st, pairEdits: { [`knight:${d.role}`]: [{ op: "split" as const, id: sup.slots[1].id }] } };
    const own = days(e, b, 1).find((x) => x.role === d.role)!;
    expect(own.r.blocks.some((y) => y.type === "single" && y.slot.id === sup.slots[1].id)).toBe(true);
  });
});

describe("Bestien und Messpunkte (1.99)", () => {
  it("Fahrtspiel nie dieselbe Bestie wie auf Zeit in derselben Woche (Harlequin)", () => {
    const { st, b } = mk("harlequin", undefined, { checkpoints: { "t-cooper": v("2027-01-01"), "t-row500": v("2027-01-01") } });
    for (const w of [1, 2, 3, 4, 5, 6]) {
      const bs = days(st, b, w).flatMap((d) => items(st, b, w, d)).flatMap((x) => (x.beast ? x.beast.id.split("+").map((u) => u.split(/[~×]/)[0]) : []));
      expect(new Set(bs).size, `W${w}: ${bs}`).toBe(bs.length);
    }
  });
  it.each(["king", "conqueror", "gladiator"])("%s: der Ausdauertest hat einen Platz, der Block danach ist kürzer", (id) => {
    const { st, b } = mk(id);
    const all = days(st, b, 1).map((d) => items(st, b, 1, d));
    const hit = all.find((x) => x.some((y) => y.mess === "t-cooper" || y.mess === "t-row2k"))!;
    expect(hit, id).toBeTruthy();
    const i = hit.findIndex((y) => y.mess === "t-cooper" || y.mess === "t-row2k"), after = hit[i + 1].block, full = hit[i].block;
    if (after.type === "single" && full.type === "single") expect((after.slot.interval?.rounds ?? after.slot.minutes)!).toBeLessThan((full.slot.interval?.rounds ?? full.slot.minutes)!);
  });
  it("500 m Rudern zählt zur harten Einheit: die Bestie danach ist kürzer", () => {
    const { st, b } = mk("king");
    const d = days(st, b, 1)[0], due = items(st, b, 1, d), none = items({ ...st, checkpoints: { "t-row500": v("2027-01-01") } }, b, 1, d);
    expect(due.some((x) => x.mess === "t-row500")).toBe(true);
    expect(due.find((x) => x.beast)!.beast!.minutes).toBeLessThan(none.find((x) => x.beast)!.beast!.minutes);
  });
  it("VO₂max aus dem Puls: 15,3 × Max ÷ Ruhe, unsinnige Werte nicht", () => {
    expect(vo2FromPulse(50, 190)).toBe(58.1);
    expect(vo2FromPulse(190, 50)).toBeNull();
    expect(pulseTrend({ pulse: [{ date: "2027-01-01", rest: 55, max: 185 }, { date: "2027-01-10", rest: 52, max: 185 }] } as AppState, "2027-01-20")).toMatchObject({ date: "2027-01-10", prev: 51.5 });
  });
});

describe("Reps for Time (1.99)", () => {
  it("höchstens eins pro Woche, am Schluss des Tages, nur freigegebene Übungen, nie nach einer Bestie auf Zeit", () => {
    for (const id of ORDERS) {
      const { st, b } = mk(id, undefined, { checkpoints: { "t-cooper": v("2027-01-01"), "t-row500": v("2027-01-01") } });
      const all = days(st, b, 1).map((d) => items(st, b, 1, d, "2027-01-04"));
      const hit = all.filter((x) => x.some((y) => y.rft));
      expect(hit.length, id).toBeLessThanOrEqual(id === "kensei" ? 2 : 1); // Kensei: zwei feste (2.1)
      for (const x of hit) {
        const last = x[x.length - 1];
        expect(last.rft).toBeTruthy();
        expect(forTime(last.rft!.name)).toBe(true);
        expect(last.rft!.reps).toBeGreaterThanOrEqual(10);
        expect(last.rft!.reps).toBeLessThanOrEqual(100);
        expect(x.some((y) => y.beast && y.block.type === "beast" && !y.block.cardioKeep && y.block.pace !== "easy")).toBe(false);
      }
    }
  });
  it("ausgefallene Tage heben die Menge, Haltearbeit ist nie freigegeben", () => {
    const { st, b } = mk("slayer");
    const last = days(st, b, 1)[3];
    const lost = items(st, b, 1, last, "2027-01-09").find((x) => x.rft)?.rft, fine = items(st, b, 1, last, "2027-01-04").find((x) => x.rft)?.rft;
    expect(lost!.reps).toBeGreaterThan(fine?.reps ?? 0);
    for (const n of ["Dead Bug", "Hollow Hold", "BB Back Squat"]) if (EXERCISES[n]) expect(forTime(n)).toBe(false);
  });
});
