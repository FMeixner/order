import { describe, expect, it } from "vitest";
import { parseReps, type Resolved } from "../../engine/resolve";
import { repsInputVisible } from "./reps";

type RepCard = Pick<Resolved, "kind" | "loadable" | "prog" | "inSuperset">;
const card = (extra: Partial<RepCard> = {}): RepCard => ({ kind: "strength", loadable: false, prog: "reps", inSuperset: false, ...extra });
const visible = (name: string, dose: string, extra: Partial<RepCard> = {}) => repsInputVisible(card(extra), name, parseReps(dose));

describe("Ist-Reps bei Bodyweight (1.82)", () => {
  it("Pull-Up mit Leiter und Ring Row mit Double Progression bekommen ein Feld", () => {
    expect(visible("Pull-Up", "5-8", { prog: "ladder" })).toBe(true);
    expect(visible("Ring Row", "10-15", { prog: "double" })).toBe(true);
  });

  it("Archer Push-Up und Archer Ring Row bekommen das Feld auch im Superset", () => {
    expect(visible("Archer Push-Up", "6/Seite", { prog: "double", inSuperset: true })).toBe(true);
    expect(visible("Archer Ring Row", "5-8/Seite", { inSuperset: true })).toBe(true);
  });

  it("feste Dosen und Zusatzlast sind repetierbar; Gewicht und Ist-Reps dürfen gemeinsam erscheinen", () => {
    expect(visible("Push-Up", "12", { prog: "none" })).toBe(true);
    expect(visible("Pull-Up", "5-8", { prog: "double", loadable: true })).toBe(true);
  });

  it("AMRAP braucht weiterhin eine Zahl, auch ohne numerisches Ziel", () => {
    expect(visible("Burpees in 60 s", "AMRAP")).toBe(true);
  });

  it("Halten, Timer, Sekunden und Strecken bekommen kein Reps-Feld", () => {
    expect(visible("Hollow Hold", "30", { kind: "hold", prog: "hold" })).toBe(false);
    expect(visible("Wall Handstand (Toes Free)", "20", { kind: "timer", prog: "minutes" })).toBe(false);
    expect(visible("Wall Drive March", "20-30 s")).toBe(false);
    expect(visible("DB Farmer's March", "40 Schritte")).toBe(false);
    expect(visible("Bear Crawl", "6×20 m")).toBe(false);
  });

  it("die bisherige Nicht-Bodyweight-Regel bleibt im Superset kompakt", () => {
    expect(visible("Band Row", "10-15", { inSuperset: true })).toBe(false);
    expect(visible("Band Row", "10-15")).toBe(true);
  });
});
