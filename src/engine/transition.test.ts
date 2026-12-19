import { describe, expect, it } from "vitest";
import { emptyState, EQUIPMENT_PRESETS } from "../store";
import type { AppState, PlanBlock } from "../types";
import { WEEKDAYS } from "../types";
import { addDays, dayRoleMap, mondayOf } from "./plan";
import { resizeBlock } from "./stack";
import {
  applyTransitionDecision,
  pendingTransition,
  setWeekPlace,
  snapshotWeekPlan,
  todayAnchor,
  weekTransitionWindow,
  type TransitionInfo,
} from "./transition";
import { focusFor } from "./weekplan";

const blk = (id: string, focusId: string, start: string, end: string): PlanBlock => ({ id, focusId, label: "", start, end, load: "medium", travel: false });
const previous = () => blk("previous", "slayer", "2026-11-30", "2026-12-20");
const next = () => blk("next", "kensei", "2026-12-21", "2027-01-17");
const later = () => blk("later", "knight", "2027-01-18", "2027-02-14");
const plan = () => [previous(), next(), later()];

function state(blocks: PlanBlock[] = plan()): AppState {
  const s = emptyState();
  const gym = { ...EQUIPMENT_PRESETS[0].make(), id: "g" };
  const home = { ...EQUIPMENT_PRESETS[1].make(), id: "h" };
  return { ...s, equipment: [gym, home], schedule: { Mo: "g", Di: "g", Do: "g", Fr: "g" }, plan: blocks };
}

type Day = ReturnType<typeof dayRoleMap>[number];
const days = (s: AppState, b: PlanBlock, week: number): Day[] => {
  const focus = focusFor(s, b, week);
  if (!focus) throw new Error(`Kein Orden für ${b.id}`);
  return dayRoleMap(s, b, focus, week);
};

function complete(s: AppState, b: PlanBlock, week: number, selected?: Day[]): AppState {
  const chosen = selected ?? days(s, b, week);
  const sessions = chosen.map((d) => ({
    id: `${b.id}:${week}:${d.role}`,
    date: addDays(mondayOf(b.start), (week - 1) * 7 + WEEKDAYS.indexOf(d.day)),
    blockId: b.id,
    focusId: b.focusId,
    week,
    role: d.role,
    profileId: d.profileId,
    entries: {},
    drills: {},
    done: true,
  }));
  return { ...s, sessions: [...s.sessions, ...sessions] };
}

function skip(s: AppState, b: PlanBlock, week: number, selected?: Day[]): AppState {
  const chosen = selected ?? days(s, b, week);
  const dayAdj = { ...(s.dayAdj ?? {}) };
  for (const d of chosen) dayAdj[`${b.id}:${week}:${d.role}`] = { skip: true };
  return { ...s, dayAdj };
}

function pending(s: AppState, today: string): TransitionInfo {
  const info = pendingTransition(s, today);
  if (!info) throw new Error(`Kein Übergang erwartet für ${today}`);
  return info;
}

describe("Gemeinsamer Heute-Anker", () => {
  it("rückt nur bei einer wirklich abgeschlossenen Woche vor, auch über die Ordensgrenze", () => {
    const s = state();
    expect(todayAnchor(s, "2026-12-19")).toBe("2026-12-19");
    const done = complete(s, previous(), 3);
    expect(todayAnchor(done, "2026-12-19")).toBe("2026-12-21");
    expect(todayAnchor(done, "2026-12-20")).toBe("2026-12-21");
    const twoWeeks = complete(done, next(), 1);
    expect(todayAnchor(twoWeeks, "2026-12-21")).toBe("2026-12-28");
  });

  it("bewusst ausgefallene Einheiten zählen wie bisher als erledigt", () => {
    const s = skip(state(), previous(), 3);
    expect(todayAnchor(s, "2026-12-19")).toBe("2026-12-21");
    expect(pendingTransition(s, "2026-12-21")).toBeNull();
  });
});

describe("Vorplanungsfenster in Setup", () => {
  it("zeigt nur die aktuellen und nächsten Phasen, entweder bei frühem Anker oder höchstens sieben Tage vorher", () => {
    const s = state();
    const far = weekTransitionWindow(s, "2026-12-10");
    expect(far.show).toBe(false);
    expect(far.current?.id).toBe("previous");
    expect(far.next?.id).toBe("next");

    const near = weekTransitionWindow(s, "2026-12-19");
    expect(near.show).toBe(true);
    expect(near.defaultBlock?.id).toBe("previous");

    const early = weekTransitionWindow(complete(s, previous(), 3), "2026-12-19");
    expect(early.anchor).toBe("2026-12-21");
    expect(early.show).toBe(true);
    expect(early.defaultBlock?.id).toBe("next");
  });

  it("eine erledigte Woche innerhalb desselben Ordens öffnet die Phasenauswahl nicht", () => {
    const s = complete(state(), previous(), 2);
    const win = weekTransitionWindow(s, "2026-12-10");
    expect(win.anchor).toBe("2026-12-14");
    expect(win.defaultBlock?.id).toBe("previous");
    expect(win.show).toBe(false);
  });
});

describe("Datenhoheit des Wochenplans", () => {
  it("kopiert beim ersten Eingriff die vollständige wirksame Woche nur in die Zielphase", () => {
    const s = state();
    const after = snapshotWeekPlan(s, next(), previous());
    expect(after.plan.find((b) => b.id === "next")?.schedule).toEqual({ Mo: "g", Di: "g", Mi: null, Do: "g", Fr: "g", Sa: null, So: null });
    expect(after.plan.find((b) => b.id === "previous")?.schedule).toBeUndefined();
    expect(after.schedule).toEqual(s.schedule);
    expect(s.plan.find((b) => b.id === "next")?.schedule).toBeUndefined();
    expect(snapshotWeekPlan(after, next(), previous())).toBe(after);
  });

  it("schreibt bei der aktuellen Phase ohne eigenen Plan global, mit eigenem Plan phaseneigen", () => {
    const s = state();
    const global = setWeekPlace(s, previous(), previous(), "Mo", "h");
    expect(global.schedule.Mo).toBe("h");
    expect(global.plan.find((b) => b.id === "previous")?.schedule).toBeUndefined();

    const ownState = { ...s, plan: s.plan.map((b) => b.id === "previous" ? { ...b, schedule: { ...s.schedule, Mo: "h" } } : b) };
    const own = setWeekPlace(ownState, previous(), previous(), "Di", "h");
    expect(own.schedule).toEqual(s.schedule);
    expect(own.plan.find((b) => b.id === "previous")?.schedule).toMatchObject({ Mo: "h", Di: "h" });
  });

  it("die Vorplanung snapshotet und verändert danach weder globalen Plan noch aktuelle Phase", () => {
    const s = state();
    const after = setWeekPlace(s, next(), previous(), "Mo", "h");
    expect(after.schedule).toEqual(s.schedule);
    expect(after.plan.find((b) => b.id === "previous")?.schedule).toBeUndefined();
    expect(after.plan.find((b) => b.id === "next")?.schedule).toMatchObject({ Mo: "h", Di: "g", Do: "g", Fr: "g" });
  });
});

describe("Übergang bei offenen Einheiten", () => {
  it("fragt erst am kalendarischen Start und benennt die konkrete Grenze", () => {
    const s = state();
    expect(pendingTransition(s, "2026-12-20")).toBeNull();
    const info = pending(s, "2026-12-21");
    expect(info.key).toBe("previous:2026-12-20:next:2026-12-21");
    expect(info.previous.id).toBe("previous");
    expect(info.next.id).toBe("next");
    expect(info.week).toBe(3);
    expect(info.openRoles.length).toBeGreaterThan(0);
  });

  it("alle erledigt oder alle bewusst ausgefallen löst keinen Dialog aus", () => {
    expect(pendingTransition(complete(state(), previous(), 3), "2026-12-21")).toBeNull();
    expect(pendingTransition(skip(state(), previous(), 3), "2026-12-21")).toBeNull();
  });

  it("nur wirklich offene Rollen bleiben übrig; ältere offene Wochen lösen nichts aus", () => {
    const s = state();
    const last = days(s, previous(), 3);
    const mixed = skip(complete(s, previous(), 3, [last[0]]), previous(), 3, [last[1]]);
    const info = pending(mixed, "2026-12-21");
    expect(info.openRoles).not.toContain(last[0].role);
    expect(info.openRoles).not.toContain(last[1].role);
    expect(info.openRoles.length).toBe(last.length - 2);

    const olderOpen = complete(state(), previous(), 3);
    expect(days(olderOpen, previous(), 2).length).toBeGreaterThan(0);
    expect(pendingTransition(olderOpen, "2026-12-21")).toBeNull();
  });

  it("eine Testwoche zwischen den Orden löst keinen Ordensdialog aus", () => {
    const blocks = [previous(), blk("test", "test", "2026-12-21", "2026-12-27"), blk("next", "kensei", "2026-12-28", "2027-01-24")];
    expect(pendingTransition(state(blocks), "2026-12-28")).toBeNull();
  });

  it("planmäßig starten verändert außer der Entscheidung keine Trainingsdaten", () => {
    const s = state();
    const info = pending(s, "2026-12-21");
    const after = applyTransitionDecision(s, info, "start", "2026-12-21");
    expect(after.plan).toEqual(s.plan);
    expect(after.sessions).toEqual(s.sessions);
    expect(after.transitionDecisions?.[info.key]).toBe("start");
    expect(pendingTransition(after, "2026-12-21")).toBeNull();
  });

  it("Verlängerung verschiebt genau sieben Tage und lässt Logs, Frühbuchungen und Phasendaten unverändert", () => {
    const base = state();
    const early = complete(base, next(), 1, [days(base, next(), 1)[0]]);
    early.sessions[0].date = "2026-12-19";
    const s: AppState = {
      ...early,
      sections: [{ id: "life", name: "Alltag", start: "2026-11-01", end: "2027-03-01", load: "medium", travel: false }],
      roleOrder: { later: ["unveraendert"] },
      plan: early.plan.map((b) => b.id === "previous" ? { ...b, frozen: { at: "2026-11-30", foci: {} }, schedule: { ...early.schedule } } : b),
    };
    const info = pending(s, "2026-12-21");
    expect(info.earlyDone).toBe(1);
    const after = applyTransitionDecision(s, info, "extend", "2026-12-21");
    expect(after.plan.find((b) => b.id === "previous")?.end).toBe("2026-12-27");
    expect(after.plan.find((b) => b.id === "next")).toMatchObject({ start: "2026-12-28", end: "2027-01-24" });
    expect(after.plan.find((b) => b.id === "later")).toMatchObject({ start: "2027-01-25", end: "2027-02-21" });
    expect(after.plan.map((b) => b.id)).toEqual(s.plan.map((b) => b.id));
    expect(after.sessions).toEqual(s.sessions);
    expect(after.sessions[0].date).toBe("2026-12-19");
    expect(after.sections).toEqual(s.sections);
    expect(after.roleOrder).toEqual(s.roleOrder);
    expect(after.plan.find((b) => b.id === "previous")?.frozen).toEqual(s.plan.find((b) => b.id === "previous")?.frozen);
    expect(after.plan.find((b) => b.id === "previous")?.schedule).toEqual(s.plan.find((b) => b.id === "previous")?.schedule);
    expect(after.transitionDecisions?.[info.key]).toBe("extend");

    // Die allgemeine Sperre bleibt bestehen; nur die bestätigte Transition darf den vergangenen Block verlängern.
    expect(resizeBlock(s.plan, "previous", 1, "2026-12-21")).toBe(s.plan);
  });

  it("nach der Verlängerung entsteht am neuen Ende ein neuer Schlüssel, aber kein alter Dialog davor", () => {
    const before = blk("before", "assassin", "2026-11-02", "2026-11-29");
    const s = state([before, previous(), next(), later()]); // Die letzte Woche von before bleibt absichtlich offen.
    const info = pending(s, "2026-12-21");
    const extended = applyTransitionDecision(s, info, "extend", "2026-12-21");
    expect(pendingTransition(extended, "2026-12-21")).toBeNull();

    const again = pending(extended, "2026-12-28");
    expect(again.key).toBe("previous:2026-12-27:next:2026-12-28");
    expect(again.key).not.toBe(info.key);
    expect(again.week).toBe(4);
    const extendedPrevious = extended.plan.find((b) => b.id === "previous")!;
    expect(pendingTransition(complete(extended, extendedPrevious, 4), "2026-12-28")).toBeNull();
  });
});
