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

describe("Fünfter Tag ohne Grundlage-Schalter (1.64)", async () => {
  const { defaultRoles } = await import("./plan");
  it("kein Grundlage-Tag mehr; jeder Orden hat seinen eigenen fünften Tag", () => {
    for (const f of Object.values(FOCUS_BY_ID)) expect(f.roles.zone2).toBeUndefined();
    expect(defaultRoles(FOCUS_BY_ID.knight, 6)).not.toContain("zone2");
    expect(defaultRoles(FOCUS_BY_ID.king, 5)).toContain("bonus");
  });
  it("Pulstest (1.67): nie von selbst, nur mit Brustgurt als Tausch für die Bestie", async () => {
    const { pulseDue } = await import("./messpunkte");
    expect(messFor(emptyState(), gym, "2026-12-08").end?.id).not.toBe("t-hr10");
    const strap = { ...gym, has: { ...gym.has, hrStrap: true } };
    expect(Object.values(messFor(emptyState(), strap, "2026-12-08")).map((d) => d?.id)).not.toContain("t-hr10");
    expect(pulseDue(emptyState(), gym, "2026-12-08")).toBeNull();
    expect(pulseDue(emptyState(), strap, "2026-12-08")?.id).toBe("t-hr10");
    expect(pulseDue(emptyState(), { ...strap, has: { ...strap.has, rower: false } }, "2026-12-08")).toBeNull();
  });
});

describe("Messpunkt gehört seiner Einheit (1.75.1)", () => {
  it("heute gemessen: in der eigenen Einheit sichtbar, in anderen Einheiten desselben Tages nicht", async () => {
    const { messDue, MESSPUNKTE } = await import("./messpunkte");
    const d = MESSPUNKTE.find((x) => x.id === "t-row2k")!;
    const st = { tests: {}, checkpoints: { "t-row2k": [{ date: "2026-12-14", blockId: "b", value: 567, raw: "9:27", session: "b:1:mo" }] } };
    expect(messDue(st, d, "2026-12-14", { sid: "b:1:mo" })).toBe(true);
    expect(messDue(st, d, "2026-12-14", { sid: "b:1:di" })).toBe(false);
    // alter Wert ohne Einheit: gehört der Einheit, die heute schon lief
    const old = { tests: {}, checkpoints: { "t-row2k": [{ date: "2026-12-14", blockId: "b", value: 567, raw: "9:27" }] } };
    expect(messDue(old, d, "2026-12-14", { sid: "b:1:di", elsewhere: true })).toBe(false);
    expect(messDue(old, d, "2026-12-14", { sid: "b:1:mo" })).toBe(true);
  });
});
