import { describe, expect, it } from "vitest";
import { rotationLetter } from "./weekplan";
import type { AppState, PlanBlock } from "../types";

// 1.71: A/B je Tag nach erledigten Einheiten statt nach Kalenderwoche
const b = { id: "b1" } as PlanBlock;
const ses = (week: number, role: string) => ({ id: `${week}${role}`, blockId: "b1", role, week, done: true, date: "", focusId: "", profileId: "", entries: {}, drills: {} });
const st = (sessions: ReturnType<typeof ses>[], dayAdj: Record<string, { skip?: boolean }> = {}) => ({ sessions, dayAdj } as unknown as AppState);

describe("A/B nach Einheit (1.71)", () => {
  it("ohne Ausfall wie bisher: ungerade Woche A, gerade B", () => {
    const s = st([ses(1, "sa"), ses(2, "sa"), ses(3, "sa"), ses(1, "fr"), ses(2, "fr"), ses(3, "fr")]);
    expect([1, 2, 3, 4, 5].map((w) => rotationLetter(s, b, "sa", w))).toEqual(["A", "B", "A", "B", "A"]);
  });
  it("Samstag der B-Woche fällt aus → nächste Woche wieder B, danach geht es weiter", () => {
    // Woche 2 Samstag fehlt, Freitag läuft
    const s = st([ses(1, "sa"), ses(1, "fr"), ses(2, "fr")]);
    expect(rotationLetter(s, b, "sa", 3)).toBe("B");
    expect(rotationLetter(s, b, "fr", 3)).toBe("A");
    // Blick nach vorn: Woche 4 nimmt an, dass der Samstag in Woche 3 stattfindet
    expect(rotationLetter(s, b, "sa", 4)).toBe("A");
  });
  it("vorab abgesagter Tag zählt nicht mit", () => {
    const s = st([ses(1, "sa"), ses(1, "fr")], { "b1:2:sa": { skip: true } });
    expect(rotationLetter(s, b, "sa", 3)).toBe("B");
  });
});
