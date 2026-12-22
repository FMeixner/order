/* Grundtempo (1.93.1): Bestien, die auf Zeit gebaut sind, dauern im Gesprächstempo etwa ein Drittel länger
   (Setzung, keine Messung). Fahrtspiel-Bestien sind schon in Grundtempo-Minuten angegeben. */
import type { Beast } from "../types";
export const EASY_PACE = 1.3;
export const easyMinutes = (b: Pick<Beast, "fahrtspiel" | "minutes">, min = b.minutes) => (b.fahrtspiel ? min : min * EASY_PACE);
