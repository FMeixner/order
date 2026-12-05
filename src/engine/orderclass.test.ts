import { describe, expect, it } from "vitest";
import { FOCI, FOCUS_BY_ID } from "../data";
import { blockedFor, coveredBy } from "./sharpen";

describe("Klassifikation der Orden (1.50)", () => {
  it("jeder Orden hat ein PrimÃ¤rziel, alle auÃer Harlequin ein SekundÃ¤rziel; kein Fettabbau", () => {
    for (const f of FOCI) {
      expect(f.class?.primary, f.id).toBeTruthy();
      if (f.id !== "harlequin") expect(f.class?.secondary, f.id).toBeTruthy();
      expect(JSON.stringify(f.class)).not.toMatch(/fett/);
    }
    expect(FOCUS_BY_ID.slayer.class).toEqual({ primary: "muskel", secondary: "athletik" });
    // 1.56: Assassin trainiert Muskelerhalt im Defizit (Muskel 59 %), nicht Kondition
    expect(FOCUS_BY_ID.assassin.class?.primary).toBe("muskel");
  });
  it("Slayer: Sprungkraft und Schnelligkeit ausgegraut (trainiert er schon), lockere Ausdauer frei (1.53); Olympian darf nachlegen", () => {
    expect(coveredBy(FOCUS_BY_ID.slayer, "power")).toBe(true);
    expect(coveredBy(FOCUS_BY_ID.slayer, "speed")).toBe(true);
    expect(blockedFor(FOCUS_BY_ID.slayer, "aerob")).toBe(false);
    expect(blockedFor(FOCUS_BY_ID.olympian, "aerob")).toBe(true);
    expect(coveredBy(FOCUS_BY_ID.olympian, "speed")).toBe(false);
    expect(coveredBy(FOCUS_BY_ID.pilgrim, "anaerob")).toBe(true);
  });
});
