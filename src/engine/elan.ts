/* Elan (1.77, Friedrich): Jahresziel neben den Achsen, ohne therapeutisches Versprechen. Gemeint ist, was Stimmung und Kopf
   am meisten hilft: gemischte Modalitäten, das Lernen neuer Bewegungen und Ausdauer, mit Intensität. Grundlage: In der
   Netzwerk-Metaanalyse von Noetel et al. (2024, BMJ) wirkten Tanz, Gehen/Laufen, gemischtes Ausdauertraining, Kraft und Yoga,
   und die Wirkung stieg mit der Intensität; für Koordination und neue Bewegungen bei der Kognition ist die Lage dünner.
   Punkte je Orden 0–1: Mischung der Achsen 40 %, Neues lernen 35 % (Skill, halb Beweglichkeit, Kurzschwert/Flow/Ansage),
   Ausdauer und Kondition 25 %; harte Formate (Bestie, Intervalle, harte Läufe) geben bis 0,1 dazu. Harlequin (Mischorden) zählt voll. */
import type { Focus } from "../types";
import { orderProfile } from "./axes";

const memo = new WeakMap<Focus, number>();

export function elanScore(f: Focus): number {
  const hit = memo.get(f);
  if (hit != null) return hit;
  let v: number;
  if (f.medley) v = 1;
  else if (!f.week_4.length) v = 0;
  else {
    const p = orderProfile(f) as unknown as Record<string, number>;
    const sh = Object.values(p).filter((x) => x > 0).map((x) => x / 100);
    const mix = -sh.reduce((a, s) => a + s * Math.log(s), 0) / Math.log(7);
    const blocks = f.week_4.flatMap((k) => f.roles[k]?.blocks ?? []);
    const mods = new Set(blocks.filter((b) => b.type === "module" && ["sword", "flow", "call"].includes(b.module)).map((b) => (b as { module: string }).module)).size;
    const learn = Math.min(1, (((p.skill ?? 0) + (p.beweglichkeit ?? 0) * 0.5) / 100) * 2 + mods * 0.15);
    const endu = Math.min(1, (((p.ausdauer ?? 0) + (p.kondition ?? 0)) / 100) * 2);
    const hard = blocks.some((b) => b.type === "beast" || (b.type === "module" && b.module === "run" && /hart|intervall/.test(b.variant))) ? 0.1 : 0;
    v = Math.min(1, 0.4 * mix + 0.35 * learn + 0.25 * endu + hard);
  }
  memo.set(f, v);
  return v;
}

/** Gewicht im Ordensvergleich: bis 3 Punkte, so viel wie ein Nebenziel */
export const ELAN_K = 3;
