import { describe, expect, it } from "vitest";
import { FOCUS_BY_ID } from "../data";
import { dayKind, dayTips, orderTips, waterLiters } from "./nutrition";

describe("Ernährungstipps (1.52)", () => {
  it("Slayer im Überschuss: Lean Bulk, Zahlen mit Körpergewicht, höchstens 10 Zeilen", () => {
    const t = orderTips(FOCUS_BY_ID.slayer, "surplus", 80);
    expect(t.title).toBe("Slayer: Lean Bulk");
    expect(t.lines.length).toBeLessThanOrEqual(10);
    expect(t.lines.join(" ")).toContain("128–176 g");
    expect(t.lines.join(" ")).toContain("0,2–0,4 kg");
    expect(t.lines.join(" ")).not.toMatch(/\{\w+\}/);
  });
  it("ohne Körpergewicht in g/kg, ohne leere Klammern", () => {
    const t = orderTips(FOCUS_BY_ID.knight, "deficit", null).lines.join(" ");
    expect(t).toContain("2–2,4 g/kg");
    expect(t).not.toMatch(/\(\s*\)|\{\w+\}/);
  });
  it("Tagesart und höchstens 8 Zeilen, Trinken nach Dauer", () => {
    expect(dayKind(FOCUS_BY_ID.slayer.roles.kraft_a)).toBe("kraft");
    expect(dayKind(FOCUS_BY_ID.slayer.roles.home_hypertrophie)).toBe("kondition");
    expect(dayKind(null)).toBe("ruhe");
    expect(waterLiters(60)).toBe(3);
    for (const k of ["kraft", "kondition", "leicht", "ruhe"] as const) for (const m of ["surplus", "maintenance", "deficit"] as const)
      expect(dayTips(k, m, 80, 60).lines.length).toBeLessThanOrEqual(9); // 8 + Sauna (1.76)
  });
  it("alle Orden und Modi haben Text", () => {
    for (const f of Object.values(FOCUS_BY_ID)) for (const m of ["surplus", "maintenance", "deficit"] as const) expect(orderTips(f, m, 80).lines.length).toBeGreaterThan(3);
  });
});

describe("Salz nur bei langen Einheiten (1.52.1)", () => {
  it("Konditionstag unter einer Stunde ohne Salzzeile, darüber mit", () => {
    const short = dayTips("kondition", "maintenance", 85, 45).lines.join(" ");
    const long = dayTips("kondition", "maintenance", 85, 75).lines.join(" ");
    expect(short).not.toMatch(/salzige Mahlzeit/);
    expect(long).toMatch(/salzige Mahlzeit/);
    expect(dayTips("kondition", "deficit", 85, 90).lines.length).toBeLessThanOrEqual(8);
  });
});

describe("Sauna (1.76)", () => {
  it("am Krafttag: lauwarm statt kalt; an Ausdauertagen ist kalt kein Problem", () => {
    expect(dayTips("kraft", "surplus", 80, 60).lines.at(-1)).toMatch(/nicht kalt/);
    expect(dayTips("kondition", "maintenance", 80, 60).lines.at(-1)).toMatch(/kein Problem/);
  });
});
