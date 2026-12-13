import { describe, expect, it } from "vitest";
import { rotationLetter } from "./weekplan";
import type { AppState, PlanBlock } from "../types";

// 1.71: A/B je Tag nach erledigten Einheiten statt nach Kalenderwoche
const b = { id: "b1" } as PlanBlock;
const ses = (week: number, role: string) => ({ id: `${week}${role}`, blockId: "b1", role, week, done: true, date: "", focusId: "", profileId: "", entries: {}, drills: {} });
const st = (sessions: ReturnType<typeof ses>[], dayAdj: Record<string, { skip?: boolean }> = {}) => ({ sessions, dayAdj } as unknown as AppState);
const order = ["mo", "fr", "sa"];

describe("A/B nach Einheit (1.71)", () => {
  it("ohne Ausfall wie bisher: ungerade Woche A, gerade B", () => {
    const s = st([ses(1, "sa"), ses(2, "sa"), ses(3, "sa"), ses(1, "fr"), ses(2, "fr"), ses(3, "fr")]);
    expect([1, 2, 3, 4, 5].map((w) => rotationLetter(s, b, "sa", w, order))).toEqual(["A", "B", "A", "B", "A"]);
  });
  it("Samstag der B-Woche fällt aus → nächste Woche wieder B, danach geht es weiter", () => {
    // Woche 2: Samstag fehlt; Woche 3 läuft schon (Montag erledigt)
    const s = st([ses(1, "mo"), ses(1, "sa"), ses(2, "mo"), ses(3, "mo")]);
    expect(rotationLetter(s, b, "sa", 3, order)).toBe("B");
    expect(rotationLetter(s, b, "mo", 3, order)).toBe("A");
    // Blick nach vorn: Woche 4 nimmt an, dass der Samstag in Woche 3 noch stattfindet
    expect(rotationLetter(s, b, "sa", 4, order)).toBe("A");
  });
  it("laufende Woche: der offene Tag kommt noch (heute nachgeholt) → Vorschau der Folgewoche wechselt (1.71.2)", () => {
    const s = st([ses(1, "mo"), ses(1, "fr"), ses(2, "mo")]);
    expect(rotationLetter(s, b, "fr", 2, order)).toBe("B");
    expect(rotationLetter(s, b, "fr", 3, order)).toBe("A");
  });
  it("laufende Woche: ein späterer Tag ist schon erledigt → der offene frühere ist ausgefallen", () => {
    const s = st([ses(1, "mo"), ses(1, "fr"), ses(2, "fr")]);
    expect(rotationLetter(s, b, "mo", 3, order)).toBe("B");
  });
  it("vorab abgesagter Tag zählt nicht mit", () => {
    const s = st([ses(1, "sa"), ses(1, "mo"), ses(2, "mo")], { "b1:2:sa": { skip: true } });
    expect(rotationLetter(s, b, "sa", 3, order)).toBe("B");
    expect(rotationLetter(st([ses(1, "sa"), ses(1, "mo")], { "b1:3:sa": { skip: true } }), b, "sa", 4, order)).toBe("A");
  });
});
