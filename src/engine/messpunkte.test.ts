import { describe, expect, it } from "vitest";
import { EQUIPMENT_PRESETS, emptyState } from "../store";
import { messDue, messFor, MESSPUNKTE, vo2FromRow2k } from "./messpunkte";
import { isTestWeek, NO_TESTWEEKS_FROM } from "./plan";
import { dropFutureTests } from "./stack";
import { FOCUS_BY_ID } from "../data";

const gym = EQUIPMENT_PRESETS[0].make();
const def = (id: string) => MESSPUNKTE.find((d) => d.id === id)!;

describe("Messpunkte (1.53)", () => {
  it("ohne Wert sofort fällig, danach erst nach dem Abstand", () => {
    const s = emptyState();
    expect(messDue(s, def("t-broad"), "2026-12-08")).toBe(true);
    const mit = { ...s, checkpoints: { "t-broad": [{ date: "2026-12-08", blockId: "b", value: 240, raw: "240" }] } };
    expect(messDue(mit, def("t-broad"), "2026-12-08")).toBe(true); // heute gemessen: Karte bleibt
    expect(messDue(mit, def("t-broad"), "2026-12-20")).toBe(false);
    expect(messDue(mit, def("t-broad"), "2027-01-05")).toBe(true);
  });
  it("je Einheit höchstens einer am Anfang und einer am Ende; Kurztag ohne Ende", () => {
    const s = emptyState();
    const m = messFor(s, gym, "2026-12-08");
    expect(m.start?.pos).toBe("start");
    expect(m.end?.pos).toBe("end");
    expect(messFor(s, gym, "2026-12-08", { noEnd: true }).end).toBeUndefined();
  });
  it("2k Rudern nur mit Rudergerät im Studio", () => {
    const s = emptyState();
    const ohne = { ...gym, has: { ...gym.has, rower: false } };
    expect(messFor(s, ohne, "2026-12-08").end?.id).not.toBe("t-row2k");
  });
  it("VO₂max aus 2000 m (Hagerman): 7:00 bei 85 kg ≈ 50 ml/kg/min", () => {
    expect(vo2FromRow2k(420, 85)).toBeCloseTo(50.3, 0);
    expect(vo2FromRow2k(420, null)).toBeNull();
  });
});

describe("Keine Testwochen mehr (1.53)", () => {
  it("Testwochen im Orden nur noch vor der Umstellung", () => {
    const f = FOCUS_BY_ID.assassin;
    const alt = { id: "a", focusId: "assassin", label: "", start: "2026-09-28", end: "2026-11-22", load: "medium" as const, travel: false };
    expect(isTestWeek(f, alt, 8)).toBe(true);
    const neu = { ...alt, start: NO_TESTWEEKS_FROM, end: "2027-01-31" };
    expect(isTestWeek(f, neu, 8)).toBe(false);
  });
  it("künftige Testwoche geht an die Phase davor zurück", () => {
    const plan = [
      { id: "p", focusId: "knight", label: "", start: "2027-01-04", end: "2027-02-21", load: "medium" as const, travel: false },
      { id: "t", focusId: "test", label: "Testwoche", start: "2027-02-22", end: "2027-02-28", load: "medium" as const, travel: false },
    ];
    const out = dropFutureTests(plan, "2026-12-08")!;
    expect(out.length).toBe(1);
    expect(out[0].end).toBe("2027-02-28");
    expect(dropFutureTests(out, "2026-12-08")).toBeNull();
  });
});

describe("Grundlage-Tag (1.54)", async () => {
  const { defaultRoles } = await import("./plan");
  it("als sechster Tag automatisch, auf Wunsch statt Orden-Bonus, im Falke nur auf Wunsch", () => {
    expect(defaultRoles(FOCUS_BY_ID.knight, 6)).toContain("zone2");
    expect(defaultRoles(FOCUS_BY_ID.knight, 5)).not.toContain("zone2");
    expect(defaultRoles(FOCUS_BY_ID.knight, 5, true)).toContain("zone2");
    expect(defaultRoles(FOCUS_BY_ID.olympian, 6)).not.toContain("zone2");
    expect(defaultRoles(FOCUS_BY_ID.olympian, 5, true)).toContain("zone2");
    expect(FOCUS_BY_ID.pilgrim.roles.zone2).toBeUndefined();
  });
  it("King ohne eigenen Bonus: Grundlage ist der fünfte Tag", () => {
    expect(defaultRoles(FOCUS_BY_ID.king, 5)).toContain("zone2");
  });
  it("am Grundlage-Tag nur der Pulstest, am Anfang", () => {
    const m = messFor(emptyState(), gym, "2026-12-08", { zone2: true });
    expect(m.start?.id).toBe("t-hr10");
    expect(m.end).toBeUndefined();
  });
});
