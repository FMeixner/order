import { blockSlots } from "./patterns";
import { describe, expect, it } from "vitest";
import { EQUIPMENT_PRESETS, emptyState, migrate } from "../store";
import type { AppState, Block, Focus, Slot } from "../types";
import { dayMods, rememberMod, toggleMod } from "./dayadj";
import { dayRoleMap } from "./plan";
import { focusFor } from "./weekplan";

const gym = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
function st(extra: Partial<AppState> = {}): AppState {
  return {
    ...emptyState(), equipment: [gym], schedule: { Mo: "g", Di: "g", Do: "g", Fr: "g" },
    plan: [{ id: "b1", focusId: "assassin", label: "x", start: "2026-09-21", end: "2026-11-29", load: "medium", travel: false }],
    ...extra,
  };
}
const slots = (b: Block): Slot[] => (b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : b.type === "contrast" ? [b.heavy, b.explosive] : []);
const sets = (s: AppState, role: string) => focusFor(s, s.plan[0], 2)!.roles[role].blocks.flatMap(slots).reduce((a, x) => a + (x.sets ?? 3), 0);
const days = (s: AppState) => dayRoleMap(s, s.plan[0], focusFor(s, s.plan[0], 2)!, 2);

describe("Tagesanpassung", () => {
  it("Intensiv steht allein, Kurz und Leise lassen sich kombinieren", () => {
    const s0 = st();
    const [d] = days(s0);
    let s = toggleMod(s0, s0.plan[0], 2, d.role, d.day, "short");
    s = toggleMod(s, s.plan[0], 2, d.role, d.day, "quiet");
    expect(dayMods(s, s.plan[0], 2, d.role, d.day)).toMatchObject({ short: true, quiet: true, intense: false });
    s = toggleMod(s, s.plan[0], 2, d.role, d.day, "intense");
    expect(dayMods(s, s.plan[0], 2, d.role, d.day)).toEqual({ short: false, quiet: false, tight: false, gentle: false, intense: true, skip: false, grow: false });
  });
  it("Spontan Kurz am letzten Tag: kein Ausgleich; am ersten Tag gleichen nur die Tage danach aus", () => {
    const s0 = st();
    const ds = days(s0);
    const last = ds[ds.length - 1];
    const sLast = toggleMod(s0, s0.plan[0], 2, last.role, last.day, "short");
    for (const d of ds.slice(0, -1)) expect(sets(sLast, d.role)).toBeGreaterThanOrEqual(sets(s0, d.role)); // mehr nur, wenn eine Übung nicht mehr auf den kurzen Tag wandert (2.0)
    expect(focusFor(sLast, sLast.plan[0], 2)!.roles[last.role].name).toContain("(Kurztag)");
    expect(sets(sLast, last.role)).toBeLessThanOrEqual(sets(s0, last.role));
    const first = ds[0];
    const sFirst = toggleMod(s0, s0.plan[0], 2, first.role, first.day, "short");
    expect(sets(sFirst, first.role)).toBeLessThanOrEqual(sets(s0, first.role));
  });
  it("Alter Kurztag der Phase wirkt nicht mehr; gemerktes Kurz je Wochentag räumt ihn weg", () => {
    const s0 = st();
    const fr = days(s0).find((d) => d.day === "Fr")!;
    const legacy = st({ plan: [{ ...s0.plan[0], shortRole: fr.role }] });
    const s = rememberMod(legacy, legacy.plan[0], 2, fr.role, "Fr", "short", true);
    expect(s.plan[0].shortRole).toBeUndefined();
    expect(s.dayFlags?.Fr?.short).toBe(true);
    // Der alte Kurztag der Phase ist abgeschaltet: ohne gemerktes Kurz ist jeder Tag normal lang
    expect(JSON.stringify(focusFor(legacy, legacy.plan[0], 2))).toBe(JSON.stringify(focusFor(s0, s0.plan[0], 2)));
    expect(JSON.stringify(focusFor(s, s.plan[0], 2))).not.toBe(JSON.stringify(focusFor(s0, s0.plan[0], 2)));
    // heute aus, gemerkt bleibt
    const off = toggleMod(s, s.plan[0], 2, fr.role, "Fr", "short");
    expect(dayMods(off, off.plan[0], 2, fr.role, "Fr").short).toBe(false);
    expect(dayMods(off, off.plan[0], 3, fr.role, "Fr").short).toBe(true);
  });
  it("Schweißfrei am Ort wird Leise an dessen Wochentagen", () => {
    const office = { ...EQUIPMENT_PRESETS[2].make(), id: "o", sweatFree: true };
    const s = migrate({ ...st(), equipment: [gym, office], schedule: { Mo: "g", Di: "o", Do: "g", Fr: "o" } });
    expect(s.dayFlags).toEqual({ Di: { quiet: true }, Fr: { quiet: true } });
    expect(s.equipment.some((e) => "sweatFree" in e)).toBe(false);
  });
});

describe("Leise: leise Bestie statt Wegfall", () => {
  it("der Tag behält seine Bestie, gewählt wird eine leise", async () => {
    const { pickBeast, quietBeast } = await import("./plan");
    const s0 = st();
    const f0 = focusFor(s0, s0.plan[0], 2)!;
    // ein Tag, dessen Bestie aus dem Orden selbst stammt (nicht der Cardio-Erhalt und nicht die gewanderte zweite Bestie, 1.96)
    const { FOCUS_BY_ID: FB } = await import("../data");
    const q = days(s0).find((d) => FB.assassin.roles[d.role]?.blocks.some((b) => b.type === "beast") && f0.roles[d.role].blocks.some((b) => b.type === "beast"))!;
    const s1 = toggleMod(s0, s0.plan[0], 2, q.role, q.day, "quiet");
    const f1 = focusFor(s1, s1.plan[0], 2)!;
    // Der Cardio-Erhalt (1.93) wandert vom leisen Tag auf einen anderen offenen Tag; der Tag behält seine Wochenbestie
    const blk = f1.roles[q.role].blocks.find((b) => b.type === "beast" && !b.cardioKeep) as Extract<Block, { type: "beast" }>;
    expect(blk).toBeDefined();
    const beast = pickBeast(blk, { blockId: "b1", week: 2, profile: { ...gym, quiet: true }, state: s1, reduced: false, downgrade: false });
    expect(beast && quietBeast(beast)).toBe(true);
    // nichts wandert, die übrigen Tage bleiben gleich (Kernübungen; Sockel und Ergänzungen gleicht die Woche aus, 1.99)
    const own = (f: typeof f0, r: string) => JSON.stringify(f.roles[r].blocks.flatMap(blockSlots).filter((s) => s.core).map((s) => [s.id, s.sets]).sort());
    for (const d of days(s0).filter((x) => x.role !== q.role && !f1.roles[x.role].blocks.some((b) => b.type === "beast" && b.cardioKeep))) expect(own(f1, d.role)).toBe(own(f0, d.role));
  });
  it("gibt es keine leise Fassung (Pool nur aus lauten Bestien), wandert die Bestie auf einen späteren Tag", async () => {
    const { BEASTS } = await import("../data");
    const { quietBeast } = await import("./plan");
    const { FOCUS_BY_ID } = await import("../data");
    const loud = BEASTS.filter((b) => !quietBeast(b)).slice(0, 4).map((b) => b.id);
    const base: Focus = JSON.parse(JSON.stringify(FOCUS_BY_ID.knight));
    for (const r of Object.values(base.roles)) for (const b of r.blocks) if (b.type === "beast") b.pool = loud;
    const s0 = st({ plan: [{ id: "b1", focusId: "knight", label: "x", start: "2026-09-21", end: "2026-11-29", load: "medium", travel: false, frozen: { at: "2026-09-21", foci: { knight: base } } }] });
    const f0 = focusFor(s0, s0.plan[0], 2)!;
    const q = days(s0).find((d) => f0.roles[d.role].blocks.some((b) => b.type === "beast"))!;
    const s = rememberMod(s0, s0.plan[0], 2, q.role, q.day, "quiet", true);
    const f = focusFor(s, s.plan[0], 2)!;
    expect(f.roles[q.role].blocks.some((b) => b.type === "beast" && !b.cardioKeep)).toBe(false);
    // Die gewanderte Bestie kann zugleich der Cardio-Erhalt (1.93) der Woche werden
    const host = days(s).find((d) => d.role !== q.role && f.roles[d.role].blocks.some((b) => b.type === "beast" && (/Vom leisen/.test(b.note ?? "") || b.cardioKeep)));
    expect(host).toBeDefined();
  });
});

describe("Kein Platz und laute Übungen", () => {
  it("Leise ersetzt Langhantel-Deadlift und Sprünge, Kein Platz ersetzt Carry und Walking Lunge", async () => {
    const { resolveSlot } = await import("./resolve");
    const dl = { id: "x", name: "BB Deadlift", sets: 3, reps: "5", prog: "weight" as const };
    expect(resolveSlot(dl, gym)?.name).toBe("BB Deadlift");
    expect(resolveSlot(dl, { ...gym, quiet: true })?.name).toBe("BB Romanian Deadlift");
    expect(resolveSlot({ id: "j", name: "Squat Jump", sets: 3, reps: "5", prog: "none" }, { ...gym, quiet: true })?.name).toBe("KB Swing");
    const carry = resolveSlot({ id: "c", name: "DB Farmer's Carry", sets: 3, reps: "40 m", prog: "weight" }, { ...gym, tight: true })!;
    expect([carry.name, carry.reps]).toEqual(["DB Farmer's March", "40 Schritte"]);
    expect(resolveSlot({ id: "l", name: "DB Walking Lunge", sets: 3, reps: "10/Seite", prog: "double" }, { ...gym, tight: true })?.name).toBe("DB Reverse Lunge");
    // Mountain Climbers und Swings bleiben an leisen Tagen
    expect(resolveSlot({ id: "s", name: "KB Swing", sets: 3, reps: "15", prog: "double" }, { ...gym, quiet: true })?.name).toBe("KB Swing");
  });
  it("Bestien: leise ohne Langhantel vom Boden, kein Platz ohne Strecke; Schalter fixierbar", async () => {
    const { BEASTS } = await import("../data");
    const { beastForDay } = await import("./plan");
    expect(BEASTS.filter((b) => /deadlift 50/i.test(b.work)).every((b) => !beastForDay(b, { quiet: true }))).toBe(true);
    expect(BEASTS.filter((b) => /lunge walk|crawl/i.test(b.work)).every((b) => !beastForDay(b, { tight: true }))).toBe(true);
    expect(BEASTS.filter((b) => /mountain climbers|swings/i.test(b.work) && !/jump|burpee|sprint|run\b/i.test(b.work)).some((b) => beastForDay(b, { quiet: true }))).toBe(true);
    const s0 = st();
    const [d] = days(s0);
    const s = rememberMod(s0, s0.plan[0], 2, d.role, d.day, "tight", true);
    expect(dayMods(s, s.plan[0], 3, d.role, d.day).tight).toBe(true);
    expect(s.dayFlags?.[d.day]?.tight).toBe(true);
  });
});

describe("Festgehaltene Bestie und Kein Platz", () => {
  it("ohne echte Zeit (auch 0 s) weicht sie, wenn sie nicht zum Tag passt; mit Zeit bleibt sie", async () => {
    const { collectItems, pinBeasts } = await import("../ui/session/items");
    const { withDay } = await import("./dayadj");
    const { beastForDay } = await import("./plan");
    const s0 = st();
    const f0 = focusFor(s0, s0.plan[0], 2)!;
    const d = days(s0).find((x) => f0.roles[x.role].blocks.some((b) => b.type === "beast"))!;
    const blk = f0.roles[d.role].blocks.find((b) => b.type === "beast")!;
    // Cooper-Test (1.95) nicht fällig, sonst ersetzt er an diesem Tag die Fahrtspiel-Bestie
    const make = (sec: number | null) => ({ ...s0, checkpoints: { "t-cooper": [{ date: "2026-09-20", value: 2500 }], "t-row500": [{ date: "2026-09-20", value: 100 }] }, dayFlags: { [d.day]: { tight: true } }, sessions: [{ id: `b1:2:${d.role}`, blockId: "b1", week: 2, role: d.role, date: "2026-09-29", done: false, entries: {}, beastRuns: { [blk.type === "beast" ? blk.id : ""]: { beast: { id: "ng-borr", seconds: sec } } } }] } as unknown as AppState);
    const show = (s: AppState) => {
      const f = focusFor(s, s.plan[0], 2)!;
      const items = collectItems({ state: s, block: s.plan[0], focus: f, week: 2, roleKey: d.role, profile: withDay(gym, dayMods(s, s.plan[0], 2, d.role, d.day)), date: "2026-09-29", reduced: false } as never);
      return { items, beast: items.find((i) => i.beast)!.beast! };
    };
    const zero = show(make(0));
    expect(zero.beast.id).not.toBe("ng-borr");
    expect(beastForDay(zero.beast, { tight: true })).toBe(true);
    expect(JSON.stringify(pinBeasts(make(0).sessions[0], zero.items).beastRuns)).not.toContain("ng-borr");
    expect(show(make(612)).beast.id).toBe("ng-borr");
  });
});

describe("Festgehaltene Bestie und Equipment", () => {
  it("ohne echte Zeit weicht sie, wenn der Ort das Equipment nicht hergibt (Sylphe braucht Ringe, das Studio hat keine)", async () => {
    const { collectItems } = await import("../ui/session/items");
    const { beastFamily } = await import("./plan");
    const studio = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
    const s0 = { ...emptyState(), checkpoints: { "t-row500": [{ date: "2026-11-10", value: 100, blockId: "b1", raw: "100" }] }, equipment: [studio], plan: [{ id: "b1", focusId: "slayer", label: "x", start: "2026-11-16", end: "2027-01-24", load: "medium", travel: false }] } as AppState;
    const f = focusFor(s0, s0.plan[0], 1)!;
    const pinned = () => ({ ...s0, sessions: [{ id: "b1:1:wochenende_kondition", blockId: "b1", focusId: "slayer", profileId: "g", week: 1, role: "wochenende_kondition", date: "2026-11-21", done: false, entries: {}, drills: {}, beastRuns: { "w-sa-beast": { beast: { id: "ng-foresti~r4", seconds: null } } } }] } as AppState);
    const show = (s: AppState, p: typeof studio) => collectItems({ state: s, block: s.plan[0], focus: f, week: 1, roleKey: "wochenende_kondition", profile: p, date: "2026-11-21", reduced: false } as never).find((i) => i.beast)!.beast!;
    expect(beastFamily(show(pinned(), studio).id)).not.toContain("ng-foresti");
    const withRings = { ...studio, has: { ...studio.has, rings: true } };
    expect(show(pinned(), withRings).id).toBe("ng-foresti~r4");
  });
});
describe("Schonend (1.79)", () => {
  it("schließt Intensiv aus (beidseitig) und lässt sich mit Leise kombinieren", () => {
    const s0 = st();
    const [d] = days(s0);
    let s = toggleMod(s0, s0.plan[0], 2, d.role, d.day, "gentle");
    s = toggleMod(s, s.plan[0], 2, d.role, d.day, "quiet");
    expect(dayMods(s, s.plan[0], 2, d.role, d.day)).toMatchObject({ gentle: true, quiet: true, intense: false });
    // Intensiv schaltet Schonend aus
    s = toggleMod(s, s.plan[0], 2, d.role, d.day, "intense");
    expect(dayMods(s, s.plan[0], 2, d.role, d.day)).toMatchObject({ gentle: false, intense: true });
    // Schonend schaltet Intensiv aus
    s = toggleMod(s, s.plan[0], 2, d.role, d.day, "gentle");
    expect(dayMods(s, s.plan[0], 2, d.role, d.day)).toMatchObject({ gentle: true, intense: false });
  });
  it("Schonend-Tag: keine Bestie, Auslauf am Ende, Tag zählt ohne Ausgleich", () => {
    const s0 = st();
    const [d] = days(s0);
    const s = toggleMod(s0, s0.plan[0], 2, d.role, d.day, "gentle");
    const r = focusFor(s, s.plan[0], 2)!.roles[d.role];
    expect(r.name).toContain("(Schonend)");
    expect(r.blocks.some((b) => b.type === "beast")).toBe(false);
    expect(r.blocks.some((b) => b.type === "superset" && b.finisher)).toBe(false);
    expect(r.blocks.some((b) => slots(b).some((x) => x.name === "Lockeres Gehen oder Radeln"))).toBe(true);
  });
});
