import { EXERCISES } from "../../data";
import { parseReps, type Resolved } from "../../engine/resolve";

/** Ob die Satzzeile ein freies Ist-Reps-Feld zeigt. AMRAP braucht die Zahl immer; bei Bodyweight zählt die
    repetierbare Dosis unabhängig von Progression, Zusatzlast und Superset. Strecken, Sekunden und andere
    Nicht-Reps-Dosen bleiben ohne Feld. */
export function repsInputVisible(
  r: Pick<Resolved, "kind" | "loadable" | "prog" | "inSuperset">,
  exerciseName: string,
  rp: ReturnType<typeof parseReps>,
): boolean {
  if (r.kind !== "strength") return false;
  if (rp.amrap) return true;
  if (rp.lo == null) return false;
  if (EXERCISES[exerciseName]?.equip === "bodyweight") return true;
  // Bestandsregel für andere nicht ladbare Reps-Slots, weiterhin nicht im kompakten Superset.
  return !r.loadable && r.prog === "reps" && !r.inSuperset;
}
