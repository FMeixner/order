/* Schnellkraft-Erhalt (1.97, Friedrich 22.12.2026, docs/UMBAU-2027.md I): Baustein des Sockels.
   Hat die Woche keinen frischen Schnellkraft-Reiz (Sprünge, Würfe, Sprints, Reißen/Umsetzen), kommen am kürzesten
   geeigneten Tag 3 × 3 Sprünge an den Anfang des Trainings. Die kurzen Spitzen im Fahrtspiel zählen hier nicht: Sie laufen
   ermüdet und submaximal. Zugleich trägt der Slot den Weitsprung-Messpunkt (erster Satz, `messkin.ts`). */
import type { Block, Focus, Role, Slot } from "../types";
import { roleAxes } from "./axes";
import { keepRank, type KeepDay } from "./cardiokeep";
import { keepMinutes } from "./slots";

/** Ab so vielen Achsenminuten Schnellkraft gilt die Woche als versorgt */
export const POWER_KEEP_MIN = 5;
export const POWER_KEEP_IDS = ["pk-broad", "pk-squat"];
const NOTE = "Schnellkraft-Erhalt: frisch und maximal, volle Pause. Wird ein Sprung merklich kürzer, aufhören.";
const slotFor = (week: number): Slot => ({ ...(week % 2 ? { id: "pk-broad", name: "Broad Jump" } : { id: "pk-squat", name: "Squat Jump" }), sets: 3, reps: "3", prog: "none", rest: 90, note: NOTE } as Slot);

/** Module, die vor dem Trainingsteil stehen dürfen */
const leads = (b: Block) => b.type === "module" && b.module !== "run" && b.module !== "call";

export function powerKeepShape(f: Focus, days: KeepDay[], week: number): Focus {
  const roles = days.map((d) => d.role).filter((r, i, a) => a.indexOf(r) === i && f.roles[r] && !f.roles[r].skipped && f.roles[r].blocks.length);
  if (!roles.length || roles.reduce((s, r) => s + roleAxes(f.roles[r]).schnellkraft, 0) >= POWER_KEEP_MIN) return f;
  const ok = roles.filter((r) => days.some((d) => d.role === r && d.eligible));
  if (!ok.length) return f;
  const rank = keepRank(f, days);
  const target = ok.slice().sort((a, b) => rank(a) - rank(b))[0];
  const role = f.roles[target];
  let i = 0;
  while (i < role.blocks.length && leads(role.blocks[i])) i++;
  const grown: Role = { ...role, blocks: [...role.blocks.slice(0, i), { type: "single", slot: slotFor(week) }, ...role.blocks.slice(i)] };
  // Das Zeitfenster wächst genau um die Sprünge: Die Bestie des Tages bleibt, wie sie wäre
  const next: Role = { ...grown, cap: (role.cap ?? Math.max(role.minutes, f.session_min)) + keepMinutes(grown) - keepMinutes(role) };
  return { ...f, roles: { ...f.roles, [target]: next } };
}
