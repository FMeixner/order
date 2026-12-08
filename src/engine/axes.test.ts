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
  it("entschlackt (1.54): King, Pugilist, Scout mit klarer Hauptachse, Alchemist Beweglichkeit vorn", () => {
    for (const [id, ax] of [["king", "kondition"], ["pugilist", "skill"], ["scout", "schnellkraft"], ["alchemist", "beweglichkeit"]] as const) {
      const p = orderProfile(FOCUS_BY_ID[id]);
      expect(top(id), id).toBe(ax);
      expect(p[ax], id).toBeGreaterThanOrEqual(id === "alchemist" ? 35 : 40);
      expect(AXIS_ORDER.filter((a) => p[a] >= 10).length, id).toBeLessThanOrEqual(4);
    }
  });
  it("Reinheits-Gate (1.56): Nicht-Hybride mit Hauptachse ≥ 40 %, höchstens einer weiteren Achse ≥ 20 %", () => {
    for (const f of FOCI.filter((x) => !x.medley && !x.hybrid)) {
      const p = orderProfile(f);
      const main = [...AXIS_ORDER].sort((a, b) => p[b] - p[a])[0];
      // Alchemist: bewusstes 1.54-Ziel „Beweglichkeit 38 %“, Floor 35
      expect(p[main], f.id).toBeGreaterThanOrEqual(f.id === "alchemist" ? 35 : 40);
      expect(AXIS_ORDER.filter((a) => a !== main && p[a] >= 20).length, f.id).toBeLessThanOrEqual(1);
    }
  });
  it("Reinheits-Gate (1.56): Hybride sind bewusst geführt und nehmen nicht teil", () => {
    expect(FOCI.filter((f) => f.hybrid).map((f) => f.id).sort()).toEqual(["acrobat", "conqueror", "gladiator", "monk", "outrider", "troubadour"]);
  });
});
