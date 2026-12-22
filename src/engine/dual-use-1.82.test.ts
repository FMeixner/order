import { describe, expect, it } from "vitest";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import type { AppState } from "../types";
import { saveCheckpoint, saveDueLinkedCheckpoints } from "./fitness";
import { addDays } from "./plan";
import { MESSPUNKTE, messDue, messFor } from "./messpunkte";

const date = "2026-12-21";
const profile = { ...EQUIPMENT_PRESETS[2].make(), id: "p", bands: [] };
const burpees = MESSPUNKTE.find((d) => d.id === "t-burpees")!;
const linked = [{ testId: "t-burpees", blockId: "b", value: 32, raw: "32" }];
const withLast = (daysAgo: number): AppState => ({
  ...emptyState(),
  checkpoints: { "t-burpees": [{ date: addDays(date, -daysAgo), blockId: "alt", value: 20, raw: "20", session: "alt" }] },
});

describe("Burpee-Dual-Use (1.82)", () => {
  it("28-Tage-Fälligkeit bleibt maßgeblich", () => {
    expect(messFor(withLast(28), profile, date, { sid: "s" }).end?.id).toBe("t-burpees");
    expect(messFor(withLast(27), profile, date, { sid: "s" }).end?.id).not.toBe("t-burpees");
  });

  it("nur ein fälliger Wert mit Ist-Reps wird gespeichert, höchstens einmal je Test und Einheit", () => {
    const initial = withLast(28);
    const next = saveDueLinkedCheckpoints(initial, linked, new Set(["t-burpees"]), date, "session-a");
    expect(next.checkpoints?.["t-burpees"]).toHaveLength(2);
    expect(next.checkpoints?.["t-burpees"].at(-1)).toMatchObject({ date, blockId: "b", value: 32, raw: "32", session: "session-a" });
    expect(next.sessions).toBe(initial.sessions);
    const again = saveDueLinkedCheckpoints(next, [...linked, ...linked], new Set(["t-burpees"]), date, "session-a");
    expect(again.checkpoints?.["t-burpees"]).toHaveLength(2);
  });

  it("nicht fällige Werte und fehlende Wiederholungen verändern den Stand nicht", () => {
    const initial = withLast(27);
    expect(saveDueLinkedCheckpoints(initial, linked, new Set(), date, "s")).toBe(initial);
    const due = withLast(28);
    expect(saveDueLinkedCheckpoints(due, [{ testId: "t-burpees", blockId: "b" }], new Set(["t-burpees"]), date, "s")).toBe(due);
  });

  it("Same-Day-Werte gehören ihrer Einheit; ein anderer Same-Day-Eintrag wird nicht überschrieben", () => {
    const next = saveDueLinkedCheckpoints(withLast(28), linked, new Set(["t-burpees"]), date, "session-a");
    expect(messDue(next, burpees, date, { sid: "session-a" })).toBe(true);
    expect(messDue(next, burpees, date, { sid: "session-b" })).toBe(false);
    const both = saveCheckpoint(next, "t-burpees", "b", 30, "30", date, "session-b");
    expect(both.checkpoints?.["t-burpees"].filter((r) => r.date === date).map((r) => r.session).sort()).toEqual(["session-a", "session-b"]);
  });

  it("kein doppelter Burpee-Einstieg, aber eigenständiger Messpunkt ohne verknüpften Slot", () => {
    const initial = emptyState();
    const independent = messFor(initial, profile, date, { sid: "other" });
    expect(independent.end?.id).toBe("t-burpees");
    const linkedView = messFor(initial, profile, date, { sid: "kensei", skip: ["t-burpees"] });
    expect(Object.values(linkedView).some((d) => d?.id === "t-burpees")).toBe(false);
  });

  it("ein konkurrierender End-Messpunkt behält seinen Vorrang und erzeugt keinen heimlichen Burpee-Checkpoint", () => {
    const rower = { ...profile, has: { ...profile.has, rower: true, machines: true, cable: true } };
    // Seit 1.96 steht 2k Rudern vor der Grundlage, nicht am Ende: der konkurrierende End-Messpunkt sind jetzt die Crunches
    const initial = { ...emptyState(), checkpoints: { "t-burpees": [{ date: "2026-12-14", value: 20 }] } } as never as ReturnType<typeof emptyState>;
    const selected = messFor(initial, rower, date, { sid: "s" });
    expect(selected.end?.id).toBe("t-crunches");
    const due = new Set(Object.values(selected).flatMap((d) => d ? [d.id] : []));
    expect(saveDueLinkedCheckpoints(initial, linked, due, date, "s")).toBe(initial);
    const suppressed = messFor(initial, rower, date, { sid: "s", skip: ["t-burpees"] });
    expect(suppressed.end?.id).toBe("t-crunches");
    expect(Object.values(suppressed).some((d) => d?.id === "t-burpees")).toBe(false);
  });
});
