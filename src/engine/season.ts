/* Jahreszeit des Designs (1.69, Friedrich): Winter (Eukalyptus mit Beere) und Sommer (Salbei mit Mohn).
   Gewechselt wird an der Ordensgrenze, die dem Frühlings- bzw. Herbstanfang am nächsten liegt (höchstens sechs Wochen
   entfernt); ohne solche Grenze am Frühlings- bzw. Herbstanfang selbst. */
import type { PlanBlock } from "../types";
import { daysBetween, isTestBlock } from "./plan";

export type Season = "winter" | "sommer";
const SPRING = "03-20", AUTUMN = "09-22", REACH = 42;

/** Wechseltag nahe einem Stichtag: der nächste Phasenstart, sonst der Stichtag */
function switchDay(plan: PlanBlock[], anchor: string): string {
  let best: string | null = null, dist = Infinity;
  for (const b of plan) {
    if (isTestBlock(b)) continue;
    const d = Math.abs(daysBetween(anchor, b.start));
    if (d <= REACH && d < dist) { best = b.start; dist = d; }
  }
  return best ?? anchor;
}

export function seasonOf(plan: PlanBlock[], today: string): Season {
  const y = Number(today.slice(0, 4));
  const spring = switchDay(plan, `${y}-${SPRING}`);
  const autumn = switchDay(plan, `${y}-${AUTUMN}`);
  return today >= spring && today < autumn ? "sommer" : "winter";
}
