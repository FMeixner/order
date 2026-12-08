/* Endrange-Kraft (1.60, Dancer-Prise): Zeigt ein Beweglichkeits-Messpunkt eine engere Seite, kommt einmal pro Woche
   eine Übung aus dem Dancer-Pool ans Ende des Trainings — in die erste Einheit der Woche, die den Bereich ohnehin trainiert.
   Schulter, Hand unten begrenzt (Streckung, Innenrotation): German Hang. Hand oben begrenzt: DB Pullover, ohne Kurzhanteln
   Brücken-Leiter. Beinbeuger: Jefferson Curl (ohne Last). Kein Orden im Orden: ein Block, zwei Sätze. */
import { available } from "./resolve";
import { dayDemands, dayRoleMap } from "./plan";
import { dayMods } from "./dayadj";
import { mobilityState } from "./mobility";
import type { AppState, Block, Focus, PlanBlock, Slot } from "../types";

const UP = ["overhead", "press", "pull", "arms"], LOW = ["squat", "hinge"];

function slotFor(kind: "unten" | "oben" | "hip", p: Parameters<typeof available>[1]): Slot | null {
  const note = "Endrange-Kraft für die engere Seite (Messpunkt Beweglichkeit). Ruhig, nur so tief wie ohne Schmerz.";
  if (kind === "unten") return available("German Hang", p) ? { id: "er-sh", name: "German Hang", kind: "hold", hold: 20, sets: 2, prog: "hold", max: 40, step: 5, rest: 60, note } as Slot : null;
  if (kind === "oben") {
    if (available("DB Pullover", p)) return { id: "er-sh", name: "DB Pullover", sets: 2, reps: "10", prog: "weight", rest: 75, note: `${note} 3 s Pause in der Dehnung.` } as Slot;
    return { id: "er-sh", name: "Brücken-Leiter", sets: 2, reps: "5", prog: "none", rest: 75, note } as Slot;
  }
  return { id: "er-hip", name: "Jefferson Curl (Unloaded)", sets: 2, reps: "8", prog: "ladder", ladder: ["Jefferson Curl (Unloaded)", "KB Jefferson Curl"], rest: 75, note } as Slot;
}

export function endrangeShape(state: AppState, b: PlanBlock, week: number, f: Focus): Focus {
  const mob = mobilityState(state);
  if (!mob.shoulder && !mob.hip) return f;
  const days = dayRoleMap(state, b, f, week);
  let roles: Focus["roles"] | null = null;
  const place = (want: string[], kind: "unten" | "oben" | "hip") => {
    for (const d of days) {
      const r = (roles ?? f.roles)[d.role];
      if (!r || r.skipped || !r.blocks.length) continue;
      const m = dayMods(state, b, week, d.role, d.day);
      if (m.short || m.skip) continue;
      if (![...dayDemands(r, week).keys()].some((k) => want.includes(k))) continue;
      const p = state.equipment.find((e) => e.id === (state.profileFor?.[`${b.id}:${week}:${d.role}`] ?? d.profileId));
      if (!p) continue;
      const slot = slotFor(kind, p);
      if (!slot) continue;
      roles ??= { ...f.roles };
      roles[d.role] = { ...r, blocks: [...r.blocks, { type: "single", slot } as Block] };
      return;
    }
  };
  if (mob.shoulder) place(UP, mob.shoulder.where);
  if (mob.hip) place(LOW, "hip");
  return roles ? { ...f, roles } : f;
}
