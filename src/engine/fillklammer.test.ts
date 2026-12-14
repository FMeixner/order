import { describe, expect, it } from "vitest";
import { fillKlammern, leadKlammer } from "./klammer";

describe("Fokus für Phasen ohne Fokus (1.71.4)", () => {
  it("kommt aus der gemessenen Hauptachse des Ordens", () => {
    expect(leadKlammer("assassin")).toBe("muskel");
    expect(leadKlammer("smith")).toBe("kraft");
    expect(leadKlammer("harlequin")).toBeUndefined();
  });
  it("füllt nur Phasen ohne Fokus, bestehende bleiben", () => {
    const plan = [
      { id: "a", focusId: "assassin", label: "", start: "2026-09-01", end: "2026-11-10", load: "high", travel: false },
      { id: "b", focusId: "slayer", label: "", start: "2026-11-11", end: "2026-12-20", load: "high", travel: false, klammer: "muskel", meso: "m1" },
    ] as never[];
    const next = fillKlammern(plan)!;
    expect(next[0]).toMatchObject({ klammer: "muskel", meso: "auto-a" });
    expect(next[1]).toBe(plan[1]);
    expect(fillKlammern(next)).toBeNull();
  });
});
