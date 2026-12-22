import { describe, expect, it } from "vitest";
import { NORMS } from "../data";
import { emptyState } from "../store";
import type { AppState } from "../types";
import { bandOf, PERF_TESTS, performanceRows, vo2FromCooper } from "./performance";

const user = (extra: Partial<AppState["user"]> = {}) => ({ ...emptyState().user, sex: "m" as const, birthYear: 1989, bodyweight: 80, ...extra });

describe("Leistung gegen Normen (1.94)", () => {
  it("jede Größe mit Norm steht im Stand", () => {
    const tests = new Set(NORMS.map((n) => n.test));
    for (const t of tests) expect(PERF_TESTS.map((p) => p.test), t).toContain(t);
  });

  it("Bänder: Bronze ab 45, Silber ab 70, Gold ab 90", () => {
    expect([20, 45, 69, 70, 89, 90].map(bandOf)).toEqual(["unter", "bronze", "bronze", "silber", "silber", "gold"]);
  });

  it("ohne Geschlecht und Geburtsjahr: Hinweis statt Einordnung", () => {
    const st = { ...emptyState(), user: { ...emptyState().user, sex: null, birthYear: null } };
    const r = performanceRows(st, "2026-12-22");
    expect(r.missingProfile).toBe(true);
    expect(r.rows.every((x) => x.band == null)).toBe(true);
  });

  it("Messpunkt Weitsprung und VO₂max aus 2k Rudern werden eingeordnet", () => {
    const st: AppState = { ...emptyState(), user: user(), checkpoints: {
      "t-broad": [{ date: "2026-12-01", value: 230 } as never],
      "t-row2k": [{ date: "2026-12-10", value: 420 } as never],
    } };
    const rows = performanceRows(st, "2026-12-22").rows;
    const broad = rows.find((r) => r.test === "t-broad")!;
    expect(broad.band).toBe("gold"); // 2,30 m ≥ Gold 2,25 m (Sportabzeichen Männer 35–39)
    expect(broad.due).toBe("2026-12-29");
    const vo2 = rows.find((r) => r.test === "t-vo2max")!;
    expect(vo2.value).toMatch(/ml\/kg\/min/);
    expect(vo2.norm).not.toBeNull();
    expect(vo2.from).toBe("geschätzt aus 2k Rudern");
  });

  it("Cooper-Formel", () => {
    expect(Math.round(vo2FromCooper(2800))).toBe(51);
  });
});
