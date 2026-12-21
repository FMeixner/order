import { describe, expect, it } from "vitest";
import { EXERCISES, FOCI, SWAP_GROUPS } from "../data";
import poolsJson from "../../data/modules/pools.json";

type Member = { name: string; stretch: number; bilateral: boolean; group: string };
const data = poolsJson as unknown as { pools: Record<string, { name: string; from: string; members: Member[] }>; styles: Record<string, unknown> };
const GROUPS = ["calisthenics", "sling", "bodyweight", "dumbbell", "kettlebell", "barbell", "cable", "machine", "band", "sandbag", "smith"];

describe("Pools (Paket 1, 1.86)", () => {
  it("jede Tauschgruppe ist genau ein Pool mit denselben Übungen", () => {
    const from = Object.values(data.pools).map((p) => p.from).sort();
    expect(from).toEqual(Object.keys(SWAP_GROUPS).sort());
    for (const p of Object.values(data.pools)) expect(p.members.map((m) => m.name).sort()).toEqual([...SWAP_GROUPS[p.from]].sort());
  });

  it("Mitglieder stehen im Katalog, Merkmale vollständig, keine Dopplung im Pool", () => {
    for (const [id, p] of Object.entries(data.pools)) {
      expect(new Set(p.members.map((m) => m.name)).size, id).toBe(p.members.length);
      for (const m of p.members) {
        expect(EXERCISES[m.name], m.name).toBeTruthy();
        expect([1, 2, 3]).toContain(m.stretch);
        expect(typeof m.bilateral).toBe("boolean");
        expect(GROUPS).toContain(m.group);
      }
    }
  });

  it("Grundrang folgt der Dehnung: kein Mitglied mit mehr Dehnung steht hinter einem beidseitigen mit weniger, außer begründet", () => {
    // Bewusste Ausnahmen: beidseitig vor einseitig (hinge, leg_curl, row, rotation), Technik (leg_ext: Sissy Squat),
    // Sprung am Ende des Kniebeuge-Pools (squat: KB Goblet Jump Squat)
    const allowed = new Set(["squat", "hinge", "leg_curl", "leg_ext", "row", "rotation"]);
    for (const [id, p] of Object.entries(data.pools)) {
      if (allowed.has(id)) continue;
      for (let i = 1; i < p.members.length; i++) {
        const before = p.members.slice(0, i), m = p.members[i];
        expect(before.some((b) => b.stretch < m.stretch && b.bilateral), `${id}: ${m.name}`).toBe(false);
      }
    }
  });

  it("Gerätecharakter-Entwurf für jeden Orden", () => {
    for (const f of FOCI) expect(data.styles[f.id], f.id).toBeDefined();
  });
});
