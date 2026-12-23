import { describe, expect, it } from "vitest";
import { parseNum } from "./NumInput";

describe("Zahlenfeld", () => {
  it("nimmt Komma und Punkt", () => { expect(parseNum("12,5")).toBe(12.5); expect(parseNum("12.5")).toBe(12.5); expect(parseNum("12,")).toBe(12); });
  it("weist Minus, Buchstaben und bei ganzen Zahlen Komma ab", () => { for (const t of ["-5", "1e3", "abc", "1,2,3"]) expect(parseNum(t)).toBeUndefined(); expect(parseNum("8,5", { int: true })).toBeUndefined(); });
  it("leer oder unter dem Minimum heißt leer, über dem Maximum gilt das Maximum", () => { expect(parseNum("")).toBeNull(); expect(parseNum("19", { min: 1920 })).toBeNull(); expect(parseNum("99999")).toBe(999); });
});
