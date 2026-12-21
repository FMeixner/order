import { CALLS } from "../data";
import type { EquipmentProfile, SpeedDomain, SpeedMode } from "../types";

/** Fachlich getrennte Domänen, nicht vier Messwerte derselben Laufstrecke. */
export const SPEED_DOMAINS: { id: SpeedDomain; label: string; short: string }[] = [
  { id: "acceleration", label: "Antritt und Beschleunigung", short: "Antritt" },
  { id: "maxVelocity", label: "Fliegende Maximalgeschwindigkeit", short: "Fliegend" },
  { id: "directionChange", label: "Geplanter Richtungswechsel", short: "Richtungswechsel" },
  { id: "reactive", label: "Reaktive Agilität", short: "Reaktiv" },
];

/** Pace ist eine Obergrenze. Die Sprachausgabe darf den tatsächlichen Abstand zusätzlich vergrößern. */
export const SPEED_PACE_GAPS: [number, number][] = [[2.5, 4], [2, 3], [1.5, 2.5], [1.25, 2], [1, 1.5]];
export const SPEED_PACE_LABEL = ["kontrolliert", "zügig", "schnell", "sehr schnell", "individuelle Maximalpace"];

export const speedDomainLabel = (id: SpeedDomain) => SPEED_DOMAINS.find((d) => d.id === id)?.label ?? id;
export const speedPaceKey = (mode: SpeedMode): "sword" | "direction" | null => mode === "swordCalls" ? "sword" : mode === "directionCalls" ? "direction" : null;
export const isOriginalSpeedMode = (mode: SpeedMode) => mode === "run10" || mode === "fly20" || mode === "cod505" || mode === "swordCalls";

/** Nur ausdrücklich verfügbare und sichere Modi. Ein fehlender Maximalreiz wird nicht durch eine andere Dosis ersetzt. */
export function speedModeFor(domain: SpeedDomain, p: EquipmentProfile): SpeedMode | null {
  const sprint = p.has.sprint && !p.quiet && !p.tight;
  const turns = p.has.turns === true && p.has.run && !p.quiet && !p.tight;
  if (domain === "acceleration") return sprint ? "run10" : p.has.bike ? "bikeStart" : null;
  if (domain === "maxVelocity") return sprint ? "fly20" : p.has.bike ? "bikeFly" : null;
  if (domain === "directionChange") return sprint && turns ? "cod505" : turns ? "shuttle242" : null;
  return p.has.sword ? "swordCalls" : "directionCalls";
}

export interface SpeedProtocol {
  domain: SpeedDomain;
  mode: SpeedMode;
  title: string;
  dose: string;
  how: string;
  note: string;
  reps: number;
  restSeconds: number;
  workSeconds: number;
  setupSeconds: number;
  unit: "s" | "W" | "rpm" | null;
  higherBetter: boolean;
  valueLabel: string;
  fallback: boolean;
  callVariant?: "speed_klinge" | "speed_schritte";
}

interface ProtocolBase extends Omit<SpeedProtocol, "reps" | "dose"> { normalReps: number; reducedReps: number; normalDose: string; reducedDose: string }
const BASE: Record<SpeedMode, ProtocolBase> = {
  run10: {
    domain: "acceleration", mode: "run10", title: "Beschleunigung 10 m", normalReps: 4, reducedReps: 2,
    normalDose: "4 × 10 m aus dem Stand · 90–120 s Pause", reducedDose: "2 × 10 m aus dem Stand · 90–120 s Pause",
    how: "Frisch nach dem Warm-up maximal beschleunigen und nach der Messlinie kontrolliert auslaufen. Bester sauberer Lauf zählt; bei sichtbarem Tempöverlust abbrechen.",
    note: "Manuelle Zeit für 10 m. Nur Läufe mit derselben Start- und Messmethode vergleichen.", restSeconds: 120, workSeconds: 3, setupSeconds: 30,
    unit: "s", higherBetter: false, valueLabel: "Beste saubere 10-m-Zeit in Sekunden", fallback: false,
  },
  fly20: {
    domain: "maxVelocity", mode: "fly20", title: "Fliegende 20 m", normalReps: 3, reducedReps: 2,
    normalDose: "3 × (20 m Anlauf + 20 m Messzone) · 2–3 min Pause", reducedDose: "2 × (20 m Anlauf + 20 m Messzone) · 2–3 min Pause",
    how: "Die ersten 20 m progressiv aufbauen, dann die nächsten 20 m maximal schnell durchmessen und ausreichend auslaufen. Volle Pause, kein weiter Lauf bei Tempöverlust.",
    note: "Manuelle Zeit nur für die 20-m-Messzone, nicht für den Anlauf. Fliegend und aus dem Stand sind getrennte Verläufe.", restSeconds: 180, workSeconds: 8, setupSeconds: 30,
    unit: "s", higherBetter: false, valueLabel: "Beste saubere Zeit der 20-m-Messzone in Sekunden", fallback: false,
  },
  cod505: {
    domain: "directionChange", mode: "cod505", title: "5-10-5 in Order-Metern", normalReps: 3, reducedReps: 2,
    normalDose: "3 × 5-10-5 · 120 s Pause", reducedDose: "2 × 5-10-5 · 120 s Pause",
    how: "Drei Linien im Abstand von 5 m. Von der Mitte 5 m zur gewählten Seite, 10 m zur anderen Seite und 5 m zurück durch die Mitte. Nur auf bestätigter rutschfester Wendestrecke.",
    note: "Geplanter Richtungswechsel mit linearen Sprintanteilen, keine reaktive Agilität. Order nutzt Meter, nicht die Yard-Normen des klassischen Pro-Agility.", restSeconds: 120, workSeconds: 6, setupSeconds: 30,
    unit: "s", higherBetter: false, valueLabel: "Beste saubere 5-10-5-Zeit in Sekunden", fallback: false,
  },
  bikeStart: {
    domain: "acceleration", mode: "bikeStart", title: "Rad-Sprint aus dem Stand", normalReps: 4, reducedReps: 2,
    normalDose: "4 × 6 s maximal · etwa 120 s Pause", reducedDose: "2 × 6 s maximal · etwa 120 s Pause",
    how: "Aus dem Stand mit passendem Widerstand maximal beschleunigen. Nach 6 s ausrollen und vollständig pausieren. Nur mit geeignetem Rad oder Ergometer.",
    note: "Fallback mit eigenem Verlauf. Watt oder Kadenz niemals in 10-m-Laufzeiten umrechnen oder mit ihnen vergleichen.", restSeconds: 120, workSeconds: 6, setupSeconds: 30,
    unit: "W", higherBetter: true, valueLabel: "Bester Wert: Peak Power in Watt oder Kadenz in rpm", fallback: true,
  },
  bikeFly: {
    domain: "maxVelocity", mode: "bikeFly", title: "Fliegender Rad-Sprint", normalReps: 3, reducedReps: 2,
    normalDose: "3 × (20 s aufbauen + 6 s maximal) · 2–3 min Pause", reducedDose: "2 × (20 s aufbauen + 6 s maximal) · 2–3 min Pause",
    how: "Etwa 20 s progressiv auf hohe Kadenz aufbauen, dann 6 s maximal beschleunigen und ausrollen. Eher Kadenz als maximalen Widerstand wählen.",
    note: "Fallback mit eigenem Verlauf. Die 6-s-Leistung ist nicht mit fliegenden 20 m Laufgeschwindigkeit gleichzusetzen.", restSeconds: 180, workSeconds: 26, setupSeconds: 30,
    unit: "W", higherBetter: true, valueLabel: "Bester Wert: Peak Power in Watt oder Kadenz in rpm", fallback: true,
  },
  shuttle242: {
    domain: "directionChange", mode: "shuttle242", title: "2-4-2-Shuttle in Metern", normalReps: 3, reducedReps: 2,
    normalDose: "3 × 2-4-2 m · 120 s Pause", reducedDose: "2 × 2-4-2 m · 120 s Pause",
    how: "Von der Mitte 2 m zur Seite, 4 m zur anderen Seite und 2 m zurück. Nur mit ausdrücklich bestätigter sicherer Wendestrecke und genügend Auslauf.",
    note: "Eigener kleiner Fallback-Test, kein verkürzter 5-10-5 und keine umrechenbare Ersatzzeit. Ohne sichere Wendestrecke entfällt der Maximalreiz.", restSeconds: 120, workSeconds: 6, setupSeconds: 30,
    unit: "s", higherBetter: false, valueLabel: "Beste saubere 2-4-2-Zeit in Sekunden", fallback: true,
  },
  swordCalls: {
    domain: "reactive", mode: "swordCalls", title: "Speed-Hiebe", normalReps: 4, reducedReps: 2,
    normalDose: "4 Runden à 20 s · 60 s Pause", reducedDose: "2 Runden à 20 s · 60 s Pause",
    how: "Zufällige akustische Ansage, passender technisch freigegebener Hieb, Rückkehr in die Hut. Die Pace steigt nur bei sauberen Hieben und vollständig verstandenen Ansagen.",
    note: "Wahlreaktion und schwert-spezifische Bewegungsgeschwindigkeit, keine Lauf- oder Reaktionszeitmessung. Die Sprachausgabe hat Vorrang vor der Pace.", restSeconds: 60, workSeconds: 20, setupSeconds: 30,
    unit: null, higherBetter: false, valueLabel: "", fallback: false, callVariant: "speed_klinge",
  },
  directionCalls: {
    domain: "reactive", mode: "directionCalls", title: "Ansage: Richtung als Speed-Fallback", normalReps: 4, reducedReps: 2,
    normalDose: "4 Runden à 20 s · 60 s Pause", reducedDose: "2 Runden à 20 s · 60 s Pause",
    how: "Auf die zufällige Ansage mit zwei schnellen Schritten reagieren, stabil stoppen und in die Mitte zurückkehren. Auch auf wenig Platz als Ganzkörper-Alternative, nicht als imitierter Schwert-Hieb.",
    note: "Eigener schwertloser Verlauf für reaktive Ganzkörperbewegung. Nicht mit Speed-Hieben oder Laufgeschwindigkeit vergleichen.", restSeconds: 60, workSeconds: 20, setupSeconds: 30,
    unit: null, higherBetter: false, valueLabel: "", fallback: true, callVariant: "speed_schritte",
  },
};

export function speedProtocol(domain: SpeedDomain, mode: SpeedMode | null, reduced = false): SpeedProtocol | null {
  if (!mode) return null;
  const b = BASE[mode];
  if (b.domain !== domain) return null;
  const { normalReps: _n, reducedReps: _r, normalDose: _nd, reducedDose: _rd, ...rest } = b;
  return { ...rest, reps: reduced ? b.reducedReps : b.normalReps, dose: reduced ? b.reducedDose : b.normalDose };
}

export function speedUnavailableReason(domain: SpeedDomain, p: EquipmentProfile): string {
  if (speedModeFor(domain, p)) return "";
  if (domain === "directionChange") return "Keine ausdrücklich bestätigte sichere Wendestrecke. 5-10-5 und 2-4-2 entfallen heute; keine riskante Notlösung.";
  return "Weder eine nutzbare Sprintstrecke noch ein Rad/Ergometer ist verfügbar. Der Maximalreiz entfällt heute; Burpees oder Sprünge werden nicht als Ersatz umetikettiert.";
}

/** Zeitschätzung inklusive Pausen. Sie ist keine Messzeit und keine Trainingsvorgabe zusätzlich zur Karte. */
export function speedSeconds(domain: SpeedDomain, mode: SpeedMode | null, reduced = false): number {
  const p = speedProtocol(domain, mode, reduced);
  if (!p) return 0;
  if (p.callVariant) {
    const d = CALLS[p.callVariant];
    const rounds = reduced ? Math.max(2, Math.ceil(d.rounds / 2)) : d.rounds;
    return rounds * d.work + (rounds - 1) * d.rest + p.setupSeconds;
  }
  return p.setupSeconds + p.reps * p.workSeconds + (p.reps - 1) * p.restSeconds;
}
