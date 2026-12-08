/* Technikabfrage (1.61, Friedrich): nach jeder Hieb-Übung und jeder Skill-Übung „Wie war deine Technik?“ –
   unsauber, ordentlich, perfekt. Gespeichert wird je Übung die letzte Antwort (`state.tech`). Ab der nächsten Einheit gilt:
   unsauber → Regression (etwa ein Fünftel weniger Wiederholungen bzw. Haltezeit, langsamer); perfekt → Fortschritt
   vorschlagen (beim Lernweg: den Skill der nächsten Stufe abhaken). Ordentlich: weiter wie bisher. */
import type { AppState, TechRating } from "../types";
import type { DrillView } from "./plan";

export const TECH_LABEL: Record<TechRating, string> = { unsauber: "Unsauber", ordentlich: "Ordentlich", perfekt: "Perfekt" };

/** Letzte Bewertung aus einer früheren Einheit (heute Bewertetes wirkt erst beim nächsten Mal) */
export function lastTech(state: Pick<AppState, "tech">, key: string, today: string): TechRating | null {
  const t = state.tech?.[key];
  return t && t.date < today ? t.r : null;
}

export function rateTech(state: AppState, key: string, r: TechRating, date: string): AppState {
  return { ...state, tech: { ...(state.tech ?? {}), [key]: { r, date } } };
}

/** Regression nach „unsauber“: Wiederholungen und Haltezeit etwa −20 %, mindestens 1 */
export function regressDrill(d: DrillView): DrillView {
  return { ...d, groups: d.groups.map((g) => ({ ...g, value: Math.max(1, Math.round(g.value * 0.8)) })), note: [d.note, "Letztes Mal unsauber: etwas weniger, dafür langsam und sauber."].filter(Boolean).join(" · ") };
}
