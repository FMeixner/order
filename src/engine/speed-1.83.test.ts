import { describe, expect, it } from "vitest";
import { EQUIPMENT_PRESETS, emptyState, migrate } from "../store";
import type { AppState, Block, EquipmentProfile, Focus, PlanBlock, Session, SpeedCardView as SpeedCardViewType, SpeedDomain, SpeedMode, SpeedResult } from "../types";
import { dayRoleMap } from "./plan";
import { toggleMod, setSkip } from "./dayadj";
import { setDeload } from "./deload";
import { blockSeconds, estimateRole } from "./duration";
import { focusFor } from "./weekplan";
import { collectItems } from "../ui/session/items";
import {
  completeSpeedRotation, nextSpeedPace, saveSpeedResult, saveSpeedRoundFeedback,
  speedCardView, speedDomainFor, speedHistory, speedResultComplete, speedWeekKey,
  type SpeedCardView,
} from "./speed";
import { SPEED_DOMAINS, speedModeFor, speedProtocol, speedSeconds } from "./speedProtocol";

const base = EQUIPMENT_PRESETS[0].make();
const profile = (has: Partial<EquipmentProfile["has"]> = {}): EquipmentProfile => ({
  ...base, id: "p", name: "Speed-Test",
  has: { ...base.has, sprint: true, turns: true, sword: true, bike: true, ...has },
});
const block: PlanBlock = {
  id: "b", focusId: "kensei", label: "Speed-Test", start: "2026-12-21", end: "2027-02-15",
  load: "medium", travel: false, sharpen: "speed",
};
function stateFor(b: PlanBlock = block, p: EquipmentProfile = profile()): AppState {
  return {
    ...emptyState(), user: { name: "Speed-Test", skills: [] }, equipment: [p],
    schedule: { Mo: "p", Di: "p", Do: "p", Fr: "p" }, plan: [b],
  };
}
const isSpeed = (b: Block) => b.type === "module" && b.module === "sharpen" && b.variant === "speed";
const speedBlocks = (f: Focus) => Object.values(f.roles).flatMap((r) => r.blocks).filter(isSpeed) as Extract<Block, { type: "module" }>[];
const moduleFor = (domain: SpeedDomain): Extract<Block, { type: "module" }> => ({ type: "module", module: "sharpen", variant: "speed", speedDomain: domain });

function viewFor(domain: SpeedDomain, weekKey: string, sessionId: string, mode?: SpeedMode): SpeedCardView {
  const resolved = mode ?? (domain === "acceleration" ? "run10" : domain === "maxVelocity" ? "fly20" : domain === "directionChange" ? "cod505" : "swordCalls");
  const reactive = domain === "reactive";
  const bike = resolved === "bikeStart" || resolved === "bikeFly";
  return {
    sessionId, weekKey, domain, mode: resolved, title: "Test", dose: "Test", how: "Test", note: "Test",
    fallback: bike, reduced: false, unit: reactive ? null : bike ? "W" : "s", higherBetter: bike,
    valueLabel: "Test", rounds: 1, callKey: reactive ? "ca:speed_klinge" : undefined,
  };
}
function resultFor(view: SpeedCardViewType): SpeedResult {
  const reactive = view.domain === "reactive";
  const bike = view.mode === "bikeStart" || view.mode === "bikeFly";
  return {
    sessionId: view.sessionId, date: view.weekKey, weekKey: view.weekKey, domain: view.domain, mode: view.mode!,
    value: reactive ? undefined : bike ? 500 : 2, unit: view.unit ?? undefined,
    clean: reactive ? undefined : true,
    startSide: view.domain === "directionChange" ? "rechts" : undefined,
    rounds: reactive ? { "0": { feedback: "ok", clean: true, understood: true, paceBefore: 0, paceAfter: 1 } } : undefined,
    startPace: reactive ? 0 : undefined,
  };
}
function sessionFor(id: string, date: string, done = true): Session {
  return { id, date, blockId: "b", focusId: "kensei", week: 1, role: "druecken", profileId: "p", entries: {}, drills: {}, done };
}
function completeWeek(state: AppState, offset: number, today: string, mode?: SpeedMode): AppState {
  const weekKey = speedWeekKey(block, offset + 1);
  const domain = speedDomainFor(state, weekKey, today);
  const id = `s-${offset}-${state.sessions.length}`;
  const view = viewFor(domain, weekKey, id, mode);
  const result = resultFor(view);
  let next = { ...state, sessions: [...state.sessions, sessionFor(id, result.date)] };
  next = saveSpeedResult(next, result, today);
  return completeSpeedRotation(next, next.speedRotation?.results[id], view, domain === "reactive" ? [true] : [], today);
}

describe("Speed-Rotation 1.83", () => {
  it("acht echte Abschlüsse wiederholen vier Domänen, auch über Ordens- und Phasengrenzen", () => {
    const today = "2027-02-15";
    let state = emptyState();
    for (let i = 0; i < 8; i++) {
      const key = speedWeekKey(block, i + 1);
      expect(speedDomainFor(state, key, today)).toBe(SPEED_DOMAINS[i % 4].id);
      state = completeWeek(state, i, today);
      expect(state.speedRotation?.completions).toHaveLength(i + 1);
    }
    expect(state.speedRotation?.completions.map((c) => c.domain)).toEqual([
      "acceleration", "maxVelocity", "directionChange", "reactive",
      "acceleration", "maxVelocity", "directionChange", "reactive",
    ]);
  });

  it("Pausen verbrauchen keine Domäne und ein zweiter Abschluss derselben Woche schaltet nie doppelt", () => {
    const today = "2027-01-15";
    let state = completeWeek(emptyState(), 0, today);
    expect(speedDomainFor(state, speedWeekKey(block, 2), today)).toBe("maxVelocity");
    expect(speedDomainFor(state, speedWeekKey(block, 3), today)).toBe("maxVelocity");
    state = completeWeek(state, 2, today);
    expect(state.speedRotation?.completions.map((c) => c.domain)).toEqual(["acceleration", "maxVelocity"]);
    expect(speedDomainFor(state, speedWeekKey(block, 4), today)).toBe("directionChange");
    const before = state.speedRotation?.completions.length;
    state = completeWeek(state, 2, today);
    expect(state.speedRotation?.completions.length).toBe(before);
    expect(speedDomainFor(state, speedWeekKey(block, 4), today)).toBe("directionChange");
  });

  it("Zukunft ist nur Projektion und wird nicht als echter Abschluss persistiert", () => {
    const today = "2026-12-21";
    const state = emptyState();
    expect([1, 2, 3, 4, 5].map((w) => speedDomainFor(state, speedWeekKey(block, w), today))).toEqual([
      "acceleration", "maxVelocity", "directionChange", "reactive", "acceleration",
    ]);
    const next = completeWeek(state, 1, today);
    expect(next.speedRotation?.completions).toHaveLength(0);
  });

  it("Nur erledigte Einheiten mit vollständigem Nachweis dürfen abschließen", () => {
    const today = "2026-12-21";
    const key = speedWeekKey(block, 1);
    const view = viewFor("acceleration", key, "s");
    const result = resultFor(view);
    expect(speedResultComplete({ ...result, value: undefined }, view, [])).toBe(false);
    expect(speedResultComplete({ ...result, clean: false }, view, [])).toBe(false);
    expect(speedResultComplete(result, view, [])).toBe(true);
    const cod = viewFor("directionChange", key, "cod");
    expect(speedResultComplete({ ...resultFor(cod), startSide: undefined }, cod, [])).toBe(false);

    let state = { ...emptyState(), sessions: [sessionFor("s", key, false)] };
    state = saveSpeedResult(state, result, today);
    expect(completeSpeedRotation(state, result, view, [], today).speedRotation?.completions).toHaveLength(0);
    state = { ...state, sessions: [sessionFor("s", key, true)] };
    expect(completeSpeedRotation(state, result, view, [], today).speedRotation?.completions).toHaveLength(1);
  });

  it("Kensei bekommt genau eine annotierte Speed-Karte, andere Orden keinen Rollout", () => {
    const state = stateFor();
    const kensei = focusFor(state, block, 1)!;
    const ks = speedBlocks(kensei);
    expect(ks).toHaveLength(1);
    expect(ks[0].speedDomain).toBe("acceleration");

    const otherBlock = { ...block, id: "other", focusId: "knight" };
    const other = focusFor(stateFor(otherBlock), otherBlock, 1)!;
    expect(speedBlocks(other).length).toBeGreaterThan(0);
    expect(speedBlocks(other).every((b) => b.speedDomain === undefined)).toBe(true);
  });

  it("Kurz, Deload, Schonend und Zwei-Tage-Woche behalten ihren Vorrang", () => {
    const state = stateFor();
    const initial = focusFor(state, block, 1)!;
    const day = dayRoleMap(state, block, initial, 1).find((d) => initial.roles[d.role].blocks.some(isSpeed))!;

    const short = focusFor(toggleMod(state, block, 1, day.role, day.day, "short"), block, 1)!;
    expect(speedBlocks(short)).toHaveLength(1);
    expect(speedBlocks(short)[0].short).toBe(true);

    const deload = focusFor(setDeload(state, block, 1, "ja"), block, 1)!;
    expect(speedBlocks(deload)).toHaveLength(1);
    expect(speedBlocks(deload)[0].short).toBe(true);

    const gentle = focusFor(toggleMod(state, block, 1, day.role, day.day, "gentle"), block, 1)!;
    expect(speedBlocks(gentle)).toHaveLength(0);

    const two = focusFor(setSkip(state, block, 1, day.role, true, false, false, true), block, 1)!;
    expect(speedBlocks(two)).toHaveLength(0);
  });

  it("Abgeschlossene Rollen behalten ihre eingefrorene Fassung", () => {
    const state = stateFor();
    const initial = focusFor(state, block, 1)!;
    const day = dayRoleMap(state, block, initial, 1).find((d) => initial.roles[d.role].blocks.some(isSpeed))!;
    const oldRole = { ...initial.roles[day.role], blocks: initial.roles[day.role].blocks.map((b) => isSpeed(b) ? { ...b, speedDomain: undefined } : b) };
    const frozen = {
      ...state,
      sessions: [{ ...sessionFor("done", "2026-12-21"), blockId: block.id, week: 1, role: day.role, plan: oldRole }],
    };
    const out = focusFor(frozen, block, 1)!;
    expect(out.roles[day.role]).toEqual(oldRole);
    expect(speedBlocks({ ...out, roles: { [day.role]: out.roles[day.role] } })[0].speedDomain).toBeUndefined();
  });
});

describe("Speed-Protokolle und Fallbacks 1.83", () => {
  it("Equipment wählt nur sichere Modi; Original und Fallback bleiben getrennt", () => {
    const bike = profile({ sprint: false, turns: false, sword: false, bike: true });
    expect(speedModeFor("acceleration", bike)).toBe("bikeStart");
    expect(speedModeFor("maxVelocity", bike)).toBe("bikeFly");
    expect(speedModeFor("directionChange", bike)).toBeNull();
    expect(speedModeFor("reactive", bike)).toBe("directionCalls");
    expect(speedModeFor("directionChange", profile({ sprint: false, turns: true, run: true }))).toBe("shuttle242");
    expect(speedModeFor("directionChange", profile({ sprint: true, turns: false }))).toBeNull();
    expect(speedModeFor("acceleration", profile({ sprint: false, bike: false }))).toBeNull();
    expect(speedSeconds("acceleration", null)).toBe(0);
  });

  it("Dosen und Zeitschätzung für Normalform und reduzierte Tagesform", () => {
    expect(speedProtocol("acceleration", "run10", false)?.reps).toBe(4);
    expect(speedProtocol("acceleration", "run10", true)?.reps).toBe(2);
    expect(speedProtocol("maxVelocity", "fly20", false)?.reps).toBe(3);
    expect(speedProtocol("directionChange", "cod505", false)?.reps).toBe(3);
    expect(speedProtocol("reactive", "swordCalls", false)?.reps).toBe(4);
    expect(speedProtocol("reactive", "swordCalls", true)?.reps).toBe(2);
    expect(speedSeconds("acceleration", "run10", false)).toBe(402);
    expect(speedSeconds("acceleration", "run10", true)).toBe(156);
    expect(speedSeconds("reactive", "swordCalls", false)).toBe(290);
    expect(speedSeconds("reactive", "swordCalls", true)).toBe(130);
  });

  it("Speed-CallView nutzt Lernweg, Pace und schwertlosen Fallback", () => {
    const state = stateFor();
    const sword = speedCardView(state, block, 1, "druecken", moduleFor("reactive"), profile({ sword: true }), false, "2026-12-21")!;
    expect(sword.call?.variant).toBe("speed_klinge");
    expect(sword.call?.rounds).toBe(4);
    expect(sword.call?.gap).toEqual([2.5, 4]);
    expect(sword.call?.pool).toContain("Zorn rechts");
    expect(sword.call?.pool).toContain("Scheitel");

    const direction = speedCardView(state, block, 1, "druecken", moduleFor("reactive"), profile({ sword: false }), false, "2026-12-21")!;
    expect(direction.call?.variant).toBe("speed_schritte");
    expect(direction.mode).toBe("directionCalls");
    const reduced = speedCardView(state, block, 1, "druecken", moduleFor("reactive"), profile({ sword: true }), true, "2026-12-21")!;
    expect(reduced.call?.rounds).toBe(2);
  });

  it("Die Session-Sammlung löst den Rad-Fallback gegen das echte Tagesprofil auf", () => {
    const p = profile({ sprint: false, bike: true, sword: false, turns: false });
    const state = stateFor(block, p);
    const f = focusFor(state, block, 1)!;
    const day = dayRoleMap(state, block, f, 1).find((d) => f.roles[d.role].blocks.some(isSpeed))!;
    const item = collectItems({ state, block, focus: f, week: 1, roleKey: day.role, profile: p, date: "2026-12-21", reduced: false } as never).find((x) => x.speed);
    expect(item?.speed?.mode).toBe("bikeStart");
    expect(item?.speed?.fallback).toBe(true);
    expect(item?.resolved).toEqual([]);
  });

  it("Ohne sicheren Modus bleibt nur eine Erklärkarte ohne Wert, Drill oder Rotationsabschluss", () => {
    const p = profile({ sprint: false, bike: false, sword: false, turns: false, run: false });
    const state = stateFor(block, p);
    const f = focusFor(state, block, 1)!;
    const day = dayRoleMap(state, block, f, 1).find((d) => f.roles[d.role].blocks.some(isSpeed))!;
    const item = collectItems({ state, block, focus: f, week: 1, roleKey: day.role, profile: p, date: "2026-12-21", reduced: false } as never).find((x) => x.speed);
    expect(item?.speed?.mode).toBeNull();
    expect(item?.speed?.note).toContain("Maximalreiz entfällt");
    expect(item?.drills).toBeUndefined();
    expect(item?.call).toBeUndefined();
    expect(blockSeconds(item!.block, p, false)).toBe(0);
    expect(speedResultComplete(undefined, item!.speed!, [])).toBe(false);
  });

  it("Die reaktive Session-Karte nutzt Speed-Hiebe oder den getrennten Richtungs-Fallback", () => {
    for (const [sword, variant] of [[true, "speed_klinge"], [false, "speed_schritte"]] as const) {
      const p = profile({ sword });
      const key = speedWeekKey(block, 1);
      const state = {
        ...stateFor(block, p),
        speedRotation: { completions: [{ sessionId: "seed", date: key, weekKey: key, domain: "reactive" as const }], results: {}, pace: { sword: 0, direction: 0 } },
      };
      const f = focusFor(state, block, 1)!;
      const day = dayRoleMap(state, block, f, 1).find((d) => f.roles[d.role].blocks.some(isSpeed))!;
      const item = collectItems({ state, block, focus: f, week: 1, roleKey: day.role, profile: p, date: key, reduced: false } as never).find((x) => x.speed);
      expect(item?.speed?.domain).toBe("reactive");
      expect(item?.speed?.call?.variant).toBe(variant);
    }
  });

  it("24 Profil-, Domänen- und Tagesform-Fälle bleiben bei höchstens einer Karte und im 25-%-Budget", () => {
    const profiles = [profile(), profile({ sprint: false, turns: false, sword: false }), profile({ sprint: false, turns: false, sword: false, bike: false, run: false })];
    let cases = 0;
    for (const domain of SPEED_DOMAINS.map((d) => d.id)) for (const p of profiles) for (const reduced of [false, true]) {
      const key = speedWeekKey(block, 1);
      const state = {
        ...stateFor(block, p),
        speedRotation: { completions: [{ sessionId: "seed", date: key, weekKey: key, domain }], results: {}, pace: { sword: 0, direction: 0 } },
      };
      const f = focusFor(state, block, 1)!;
      const blocks = speedBlocks(f);
      expect(blocks.length).toBeLessThanOrEqual(1);
      let added = 0, total = 0;
      for (const role of Object.values(f.roles)) {
        total += estimateRole(role, p, state.user, 1, reduced).total * 60;
        for (const b of role.blocks) if (isSpeed(b)) added += blockSeconds(b, p, reduced);
      }
      expect(total > 0 ? added / total : 0).toBeLessThanOrEqual(0.250001);
      cases++;
    }
    expect(cases).toBe(24);
  });
});

describe("Speed-Pace und Verläufe 1.83", () => {
  it("Regression, Halten und Progression folgen sauberer Technik und Verständlichkeit", () => {
    expect(nextSpeedPace(2, "zuschwer", false, false)).toBe(1);
    expect(nextSpeedPace(2, "schwer", true, true)).toBe(2);
    expect(nextSpeedPace(2, "ok", false, true)).toBe(2);
    expect(nextSpeedPace(2, "ok", true, false)).toBe(2);
    expect(nextSpeedPace(2, "ok", true, true)).toBe(3);
    expect(nextSpeedPace(4, "leicht", true, true)).toBe(4);
  });

  it("Eine Rundenkorrektur verändert die Pace nicht noch einmal", () => {
    const input = {
      sessionId: "s", date: "2026-12-21", weekKey: "2026-12-21", domain: "reactive" as const,
      mode: "swordCalls" as const, round: 0, feedback: "ok" as const, clean: true, understood: true,
    };
    let state = saveSpeedRoundFeedback(emptyState(), input, "2026-12-21");
    expect(state.speedRotation?.pace.sword).toBe(1);
    state = saveSpeedRoundFeedback(state, { ...input, feedback: "zuschwer", clean: false, understood: false }, "2026-12-21");
    expect(state.speedRotation?.pace.sword).toBe(1);
    expect(state.speedRotation?.results.s.rounds?.["0"].feedback).toBe("zuschwer");
    state = saveSpeedRoundFeedback(state, { ...input, round: 1, feedback: "zuschwer", clean: false, understood: false }, "2026-12-21");
    expect(state.speedRotation?.pace.sword).toBe(0);
  });

  it("History filtert nach Abschluss, Domäne, Modus und Messeinheit", () => {
    const state = emptyState();
    state.speedRotation = {
      completions: [
        { sessionId: "run", date: "2026-12-21", weekKey: "2026-12-21", domain: "acceleration" },
        { sessionId: "bike", date: "2027-01-18", weekKey: "2027-01-18", domain: "acceleration" },
      ],
      results: {
        run: { sessionId: "run", date: "2026-12-21", weekKey: "2026-12-21", domain: "acceleration", mode: "run10", value: 2, unit: "s", clean: true },
        bike: { sessionId: "bike", date: "2027-01-18", weekKey: "2027-01-18", domain: "acceleration", mode: "bikeStart", value: 500, unit: "W", clean: true },
        open: { sessionId: "open", date: "2027-01-18", weekKey: "2027-01-18", domain: "acceleration", mode: "run10", value: 1.9, unit: "s", clean: true },
      },
      pace: { sword: 0, direction: 0 },
    };
    expect(speedHistory(state, "acceleration", "run10", "s").map((r) => r.sessionId)).toEqual(["run"]);
    expect(speedHistory(state, "acceleration", "bikeStart", "W").map((r) => r.sessionId)).toEqual(["bike"]);
    expect(speedHistory(state, "acceleration", "bikeStart", "rpm")).toHaveLength(0);
  });

  it("Migration ergänzt den Zustand, dedupliziert Wochen und begrent Pace auf 0–4", () => {
    const old = migrate({ ...emptyState(), speedRotation: undefined });
    expect(old.speedRotation?.completions).toEqual([]);
    expect(old.speedRotation?.pace).toEqual({ sword: 0, direction: 0 });
    const raw = {
      ...emptyState(),
      speedRotation: {
        completions: [
          { sessionId: "a", date: "2026-12-21", weekKey: "2026-12-21", domain: "acceleration" },
          { sessionId: "b", date: "2026-12-22", weekKey: "2026-12-21", domain: "maxVelocity" },
        ],
        results: {}, pace: { sword: 99, direction: -2 },
      },
    };
    const migrated = migrate(raw);
    expect(migrated.speedRotation?.completions).toHaveLength(1);
    expect(migrated.speedRotation?.pace).toEqual({ sword: 4, direction: 0 });
  });
});
