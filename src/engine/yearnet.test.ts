import { describe, expect, it } from "vitest";

describe("Wunschform (1.63)", () => {
  it("flach → Allround; deutlich über dem Mittel → Ziele, größte zuerst, höchstens drei", async () => {
    const { aimsFromShape, flatShape, shapeOf } = await import("./yearnet");
    expect(aimsFromShape(flatShape())).toEqual([]);
    expect(aimsFromShape({ ...flatShape(0.5), ausdauer: 1, muskel: 0.8 })).toEqual([{ aim: "ausdauer", prio: 1 }, { aim: "muskel", prio: 2 }]);
    expect(aimsFromShape({ ...flatShape(0.3), muskel: 1, kraft: 1, ausdauer: 0.9, skill: 0.9 }).length).toBe(3);
    expect(aimsFromShape(shapeOf(undefined, [{ aim: "kraft", prio: 1 }]))[0].aim).toBe("kraft");
  });
});
