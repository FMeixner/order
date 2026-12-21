/* Schonend-Tag (1.79, Friedrich): der Tag für den grauen Bereich — ein Infekt klingt an oder der Körper ist
   schwer, aber Bewegung fühlt sich okay an. Bewegung ist dann oft fine, Belastung nicht.
   Der Orden bleibt erkennbar: Warm-up und Cool-down laufen wie immer, die Kraftübungen bleiben drin, aber
   leicht — höchstens zwei Sätze je Übung mit ein bis zwei Wiederholungen Reserve.
   Bestien, Finisher-Supersets und der explosive Teil der Kontrastpaare entfallen, ebenso Satzende
   (Myo-Reps, Drop-Sätze), Cluster-Sätze und Zeitfahrten gegen die Bestzeit (Kraft mit prog "none", 1.79.1).
   Der Schärfungsschwerpunkt läuft in der kurzen Form.
   Zum Schluss zehn Minuten lockeres Gehen oder Radeln im Gesprächstempo, Puls niedrig.
   Kein Ausgleich an anderen Tagen, der Tag zählt als gemacht. Schonend schließt Intensiv aus
   (beidseitig), gewinnt gegen Kurz und verträgt sich mit Leise und Kein Platz. */
import type { Block, Focus, Role, Slot } from "../types";
import { planMinutes } from "./slots";

const WHY_LIGHT = "Schonend: leicht bleiben, ein bis zwei Wiederholungen Reserve.";

/** Leicht-Fassung eines Slots: höchstens zwei Sätze, ohne Satzende und Cluster-Satz */
const lightSlot = (s: Slot): Slot => {
  const { finish: _f, cluster: _c, ...rest } = s; void _f; void _c;
  return { ...rest, sets: Math.min(2, s.sets ?? 3), why: [...(s.why ?? []), WHY_LIGHT] };
};

/** Formt eine Rolle zum Schonend-Tag. Gibt eine Kopie des Ordens zurück, nur diese Rolle verändert. */
export function schonendShape(f: Focus, roleKey: string): Focus {
  const roles: Record<string, Role> = JSON.parse(JSON.stringify(f.roles));
  const role = roles[roleKey];
  if (!role) return f;
  if (role.warmup) role.warmup = role.warmup.filter((l) => !l.startsWith("kensei_"));
  const out: Block[] = [];
  const timed = (s: Slot) => s.amrapSeconds != null;
  for (const b of role.blocks) {
    if (b.type === "beast") continue; // Bestie entfällt
    if (b.type === "superset" && b.finisher) continue; // Finisher-Superset entfällt
    if (b.type === "contrast") {
      // Auch ein fester AMRAP-Zeitnehmer darf am Schonend-Tag nicht bleiben.
      if (timed(b.heavy) || timed(b.explosive)) continue;
      // Explosivteil entfällt, der schwere Partner bleibt als leichte Einzelübung
      out.push({ type: "single", slot: lightSlot(b.heavy), rotation: b.rotation });
      continue;
    }
    if (b.type === "superset") {
      if (b.slots.some(timed)) continue;
      out.push({ ...b, slots: b.slots.map(lightSlot) });
      continue;
    }
    if (b.type === "single") {
      // Zeitfahrten und feste Tests (prog "none", etwa „Burpees auf Zeit“ gegen die Bestzeit, 1.79.1):
      // Alles-an-die-Wand-Arbeit ist der Gegensatz zum grauen Bereich, sie entfällt ganz.
      // Die neue 60-s-AMRAP-Zeitfahrt wird ausdrücklich ebenfalls entfernt, obwohl sie prog "reps" trägt.
      if (timed(b.slot) || ((b.slot.prog ?? "none") === "none" && (b.slot.kind ?? "strength") === "strength")) continue;
      out.push({ ...b, slot: lightSlot(b.slot) });
      continue;
    }
    out.push({ ...b, short: true }); // Module (Schwert, Flow, Schärfung): kurze Form
  }
  // Auslauf: zehn Minuten locker, Gesprächstempo, Puls niedrig
  out.push({ type: "single", slot: { id: `${roleKey}-schon-auslauf`, name: "Lockeres Gehen oder Radeln", kind: "timer", minutes: 10, why: ["Schonend: Gesprächstempo, Puls niedrig."] } });
  role.blocks = out;
  role.name = `${role.name} (Schonend)`;
  role.minutes = Math.max(5, Math.round(planMinutes(role) / 5) * 5);
  return { ...f, roles };
}
