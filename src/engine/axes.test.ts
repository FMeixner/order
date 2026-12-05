import { describe, expect, it } from "vitest";
import { FOCI, FOCUS_BY_ID } from "../data";
import { AXIS_ORDER, orderProfile } from "./axes";

const top = (id: string) => { const p = orderProfile(FOCUS_BY_ID[id]); return [...AXIS_ORDER].sort((a, b) => p[b] - p[a])[0]; };

describe("Achsenprofil aus dem Inhalt (1.53)", () => {
  it("jedes Profil summiert sich auf etwa 100", () => {
    for (const f of FOCI.filter((x) => !x.medley)) {
      const p = orderProfile(f);
      const sum = AXIS_ORDER.reduce((t, a) => t + p[a], 0);
      expect(sum, f.id).toBeGreaterThanOrEqual(96);
      expect(sum, f.id).toBeLessThanOrEqual(104);
    }
  });
  it("reine Orden zeigen ihre Hauptachse", () => {
    expect(top("knight")).toBe("muskel");
    expect(top("smith")).toBe("kraft");
    expect(top("dancer")).toBe("beweglichkeit");
    expect(top("skirmisher")).toBe("schnellkraft");
    expect(orderProfile(FOCUS_BY_ID.knight).muskel).toBeGreaterThanOrEqual(60);
  });
});
