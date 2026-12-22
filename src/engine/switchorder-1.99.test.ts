import { describe, expect, it } from "vitest";
import { FOCI, FOCUS_BY_ID, KLAMMER_BY_ID } from "../data";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import type { AppState, PlanBlock, Section, Session } from "../types";
import { bindOf, klammernOf, planYear } from "./klammer";
import { addDays, blockWeeks, mondayOf } from "./plan";
import { partWeeks, switchCount, switchDate, switchOrder, switchRows, TAIL_MIN } from "./switchorder";

const g = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
const opts = { aim: "muskel" as const, deficits: [], steer: [] };
const T = "2027-01-20"; // Mittwoch
const secs: Section[] = [
  { id: "s1", name: "Winter", start: "2027-01-04", end: "2027-04-04", load: "medium" },
  { id: "s2", name: "Sommersemester", start: "2027-04-05", end: "2027-07-25", load: "medium" },
  { id: "s3", name: "Sommer", start: "2027-07-26", end: "2027-10-03", load: "low" },
];
let n = 0;
const id = () => `n${n++}`;
function year(): AppState {
  const s = { ...emptyState(), equipment: [g], schedule: { Mo: "g", Di: "g", Do: "g", Sa: "g" }, sections: secs } as AppState;
  return { ...s, plan: planYear([], secs, "2027-01-01", id, { aim: "muskel", testPolicy: "none", gymDays: 4 }) };
}
const contiguous = (p: PlanBlock[]) => { const s = [...p].sort((a, b) => a.start.localeCompare(b.start)); for (let i = 1; i < s.length; i++) expect(s[i].start).toBe(addDays(s[i - 1].end, 1)); };

describe("Orden mittendrin wechseln (1.99)", () => {
  it("jeder Orden, beide Zeitpunkte: lückenloser Plan, Klammergrenzen und Vergangenes bleiben", () => {
    const st = year(), b = st.plan[0];
    const ends = (p: PlanBlock[]) => klammernOf(p).map((k) => k.end);
    for (const f of FOCI) for (const when of ["next", "now"] as const) {
      if (f.id === b.focusId) continue;
      const p = switchOrder(st, b.id, f.id, when, T, id, opts)!;
      expect(p, f.id).not.toBeNull();
      contiguous(p);
      expect(p.find((x) => x.id === b.id)!.start).toBe(b.start);
      const neu = p.find((x) => x.focusId === f.id && x.pin?.focus)!;
      expect(neu.start).toBe(when === "next" ? addDays(mondayOf(T), 7) : T);
      const kEnd = klammernOf(st.plan)[0].end;
      expect(p.some((x) => x.end === kEnd), f.id).toBe(true);
      expect(ends(p).slice(-1)).toEqual(ends(st.plan).slice(-1));
      // Fokus geht mit, wenn der Orden das Ziel nicht trägt
      const bind = bindOf(FOCUS_BY_ID[f.id], KLAMMER_BY_ID[b.klammer!]);
      if (bind !== "none") expect(neu.klammer).toBe(b.klammer);
      else if (!f.medley) expect(neu.klammer).not.toBe(b.klammer);
      // Folgeordnen nie kürzer als vier Wochen, nie derselbe direkt hintereinander
      const s = [...p].sort((x, y) => x.start.localeCompare(y.start)), i = s.findIndex((x) => x.id === neu.id);
      if (s[i + 1] && s[i + 1].start <= kEnd) expect(blockWeeks(s[i + 1])).toBeGreaterThanOrEqual(TAIL_MIN);
      expect(s[i + 1]?.focusId).not.toBe(f.id);
    }
  });
  it("Länge: elf Restwochen → sechs plus fünf, acht laufen durch", () => {
    const six = FOCI.find((f) => f.weeks.min <= 6 && f.weeks.max >= 8)!.id;
    expect(partWeeks(six, 11)).toBe(6);
    expect(partWeeks(six, 8)).toBe(8);
  });
  it("von Hand gesetzte Orden bleiben stehen", () => {
    const st = year();
    const last = st.plan[st.plan.length - 1];
    const pinned = { ...st, plan: st.plan.map((x) => (x.id === last.id ? { ...x, focusId: "pilgrim", pin: { focus: true } } : x)) };
    const p = switchOrder(pinned, st.plan[0].id, "king", "next", T, id, opts)!;
    expect(p.find((x) => x.id === last.id)).toMatchObject({ focusId: "pilgrim", start: last.start, end: last.end });
  });
  it("sofort, wenn heute schon trainiert wurde: ab morgen; Zähler und Vorschau", () => {
    const st = { ...year(), sessions: [{ id: "x", date: T, done: true } as Session], orderSwitches: [{ date: "2026-12-01", from: "a", to: "b" }, { date: "2025-01-01", from: "a", to: "b" }] };
    expect(switchDate(st, st.plan[0], "now", T)).toBe("2027-01-21");
    expect(switchCount(st, T)).toBe(1);
    const p = switchOrder(st, st.plan[0].id, "king", "next", T, id, opts)!;
    const r = switchRows(st.plan, p, T);
    expect(r.after.some((x) => x.focusId === "king" && x.changed)).toBe(true);
    expect(r.before[0].changed).toBe(true);
  });
});
