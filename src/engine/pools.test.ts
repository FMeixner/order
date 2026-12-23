import { describe, expect, it } from "vitest";
import { EXERCISES, FOCI, SWAP_GROUPS } from "../data";
import poolsJson from "../../data/modules/pools.json";

type Member = { name: string; stretch: number; bilateral: boolean; group: string; ladder?: string[]; also?: string[] };
const data = poolsJson as unknown as { pools: Record<string, { name: string; from?: string[]; members: Member[] }>; styles: Record<string, unknown> };
const GROUPS = ["calisthenics", "sling", "bodyweight", "dumbbell", "kettlebell", "barbell", "cable", "machine", "band", "sandbag", "smith"];

describe("Pools (Paket 1, 1.86)", () => {
  it("jede Übung jeder Tauschgruppe steht in einem Pool, der aus dieser Gruppe stammt", () => {
    for (const [g, members] of Object.entries(SWAP_GROUPS)) for (const name of members) {
      const home = Object.entries(data.pools).filter(([id, p]) => p.from?.includes(g) && Object.entries(data.pools).some(([k, q]) => q.members.some((m) => (k === id && (m.name === name || m.ladder?.includes(name))) || (m.name === name && m.also?.includes(id)))));
      expect(home.length, `${g}: ${name}`).toBeGreaterThan(0);
    }
  });

  it("Entscheidungen 22.12.2026: Sprung und Anti-Rotation eigene Pools, Sumo-Zug bei Swing, Hammer Curls bei Bizeps", () => {
    const names = (id: string) => data.pools[id].members.map((m) => m.name);
    expect(names("jump").slice(0, 3)).toEqual(["KB Goblet Jump Squat", "DB Goblet Jump Squat", "Squat Jump"]);
    expect(names("squat")).not.toContain("KB Goblet Jump Squat");
    expect(names("anti_rotation")).toContain("Band Pallof Press");
    expect(names("rotation")).not.toContain("Band Pallof Press");
    expect(names("swing")).toContain("KB Sumo High Pull");
    expect(data.pools.sumo_pull).toBeUndefined();
    expect(names("biceps")).toContain("DB Hammer Curl");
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

  it("Gerätecharakter für jeden Orden", () => {
    for (const f of FOCI) expect(data.styles[f.id], f.id).toBeDefined();
  });
});
