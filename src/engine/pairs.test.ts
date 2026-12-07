import { describe, expect, it } from "vitest";
import { FOCUS_BY_ID } from "../data";
import type { Block, Slot } from "../types";
import { addPairEdit, applyPairEdits, pairBlocks } from "./pairs";

const sl = (id: string): Slot => ({ id, name: id, sets: 3, reps: "10" } as Slot);
const single = (id: string): Block => ({ type: "single", slot: sl(id) });

describe("Eigene Supersets (1.59)", () => {
  it("koppeln: zwei Einzelübungen werden ein Superset an der Stelle der ersten", () => {
    const out = pairBlocks([single("a"), single("x"), single("b")], [{ op: "join", a: "a", b: "b" }]);
    expect(out.map((b) => b.type)).toEqual(["superset", "single"]);
    expect(out[0].type === "superset" && out[0].slots.map((s) => s.id)).toEqual(["a", "b"]);
  });
  it("lösen: die Übung steht danach einzeln hinter dem Rest", () => {
    const ss: Block = { type: "superset", slots: [sl("a"), sl("b"), sl("c")], rest: 90 };
    const out = pairBlocks([ss], [{ op: "split", id: "b" }]);
    expect(out[0].type === "superset" && out[0].slots.map((s) => s.id)).toEqual(["a", "c"]);
    expect(out[1].type === "single" && out[1].slot.id).toBe("b");
    const two = pairBlocks(out, [{ op: "split", id: "c" }]);
    expect(two.map((b) => b.type)).toEqual(["single", "single", "single"]);
  });
  it("Schritte zu verschwundenen Übungen fallen still weg", () => {
    const bs = [single("a"), single("b")];
    expect(pairBlocks(bs, [{ op: "join", a: "a", b: "weg" }, { op: "split", id: "a" }])).toBe(bs);
  });
  it("koppeln im selben Superset hält es bewusst zusammen (Weste trennt dann nicht mehr)", () => {
    const ss: Block = { type: "superset", slots: [sl("a"), sl("b")] };
    const out = pairBlocks([ss], [{ op: "join", a: "a", b: "b" }]);
    expect(out[0].type === "superset" && out[0].own).toBe(true);
  });
  it("koppeln, dann lösen hebt sich auf", () => {
    expect(addPairEdit([{ op: "join", a: "a", b: "b" }], { op: "split", id: "b" })).toEqual([]);
  });
  it("gilt je Orden und Tag: Slayer-Montag", () => {
    const f = FOCUS_BY_ID.slayer;
    const blocks = f.roles.kraft_a.blocks;
    const ss = blocks.find((b) => b.type === "superset" && b.slots.some((s) => s.id === "w-do-6a"));
    expect(ss).toBeTruthy();
    const split = applyPairEdits(f, { "slayer:kraft_a": [{ op: "split", id: "w-do-6a" }] });
    expect(split.roles.kraft_a.blocks.length).toBe(blocks.length + 1);
    expect(split.roles.kraft_b).toBe(f.roles.kraft_b);
    const back = applyPairEdits(split, { "slayer:kraft_a": [{ op: "join", a: "w-mo-sk", b: "w-do-6a" }] });
    expect(back.roles.kraft_a.blocks.length).toBe(blocks.length);
  });
});
