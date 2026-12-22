import { describe, expect, it } from "vitest";
import { FOCI, FOCUS_BY_ID } from "../data";

describe("Klassifikation der Orden (1.50)", () => {
  it("jeder Orden hat ein Primärziel, alle außer Harlequin ein Sekundärziel; kein Fettabbau", () => {
    for (const f of FOCI) {
      expect(f.class?.primary, f.id).toBeTruthy();
      if (f.id !== "harlequin") expect(f.class?.secondary, f.id).toBeTruthy();
      expect(JSON.stringify(f.class)).not.toMatch(/fett/);
    }
    expect(FOCUS_BY_ID.slayer.class).toEqual({ primary: "muskel", secondary: "athletik" });
    // 1.56: Assassin trainiert Muskelerhalt im Defizit (Muskel 59 %), nicht Kondition
    expect(FOCUS_BY_ID.assassin.class?.primary).toBe("muskel");
  });
});
