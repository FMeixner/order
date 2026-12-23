/* Technikabfrage (1.61, Friedrich): nach jeder Hieb-Übung und jeder Skill-Übung „Wie war deine Technik?“ –
   unsauber, ordentlich, perfekt. Gespeichert wird je Übung die letzte Antwort (`state.tech`). Ab der nächsten Einheit gilt:
   unsauber → Regression (etwa ein Fünftel weniger Wiederholungen bzw. Haltezeit, langsamer); ordentlich: weiter wie bisher.
   Auto-Progression (1.62): Im Lernweg einer Waffe gehen alle Hiebe zweimal in Folge „perfekt“ → beim Abschließen der Einheit
   ist die nächste Stufe freigeschaltet. Im Skill-Schwerpunkt rückt die Stufe wie bisher über die Zahl vor, aber nur, wenn
   die Technik zuletzt nicht „unsauber“ war. */
import type { AppState, TechRating, WeaponModule } from "../types";
import type { DrillView } from "./plan";

export const TECH_LABEL: Record<TechRating, string> = { unsauber: "Unsauber", ordentlich: "Ordentlich", perfekt: "Perfekt" };
/** Wie oft in Folge perfekt, bis die Stufe steigt */
export const PERFECT_RUN = 2;

/** Letzte Bewertung aus einer früheren Einheit (heute Bewertetes wirkt erst beim nächsten Mal) */
export function lastTech(state: Pick<AppState, "tech">, key: string, today: string): TechRating | null {
  const t = state.tech?.[key];
  return t && t.date < today ? t.r : null;
}

/** Bewerten; zählt die Serie „perfekt“ über Einheiten (Umbewerten am selben Tag ersetzt nur den heutigen Eintrag) */
export function rateTech(state: AppState, key: string, r: TechRating, date: string): AppState {
  const prev = state.tech?.[key];
  const n0 = !prev ? 0 : prev.date < date ? (prev.r === "perfekt" ? prev.n ?? 1 : 0) : prev.n0 ?? 0;
  return { ...state, tech: { ...(state.tech ?? {}), [key]: { r, date, n: r === "perfekt" ? n0 + 1 : 0, n0 } } };
}

/** Einheiten in Folge perfekt (0, wenn die letzte Bewertung etwas anderes war) */
export const perfectRun = (state: Pick<AppState, "tech">, key: string) => {
  const t = state.tech?.[key];
  return t?.r === "perfekt" ? t.n ?? 1 : 0;
};

/** Alle Hiebe eines Waffenblocks heute perfekt und jeweils zum zweiten Mal in Folge?
    `all` (2.4): Zeigt die Karte nur einen Teil der Stufe (Skill-Karte Schwert), müssen auch die übrigen Übungen zuletzt zweimal perfekt gewesen sein */
export function blockReady(state: Pick<AppState, "tech">, keys: string[], date: string, all: string[] = []): boolean {
  return keys.length > 0 && all.every((k) => perfectRun(state, k) >= PERFECT_RUN) && keys.every((k) => state.tech?.[k]?.date === date && perfectRun(state, k) >= PERFECT_RUN);
}

/** Beim Abschließen: Skills der nächsten Stufe für jeden Waffenblock, der bereit ist */
export function levelUps(state: Pick<AppState, "tech">, blocks: { module: WeaponModule; keys: string[]; next: string | null; all?: string[] }[], date: string): string[] {
  return blocks.filter((b) => b.next && blockReady(state, b.keys, date, b.all)).map((b) => b.next!);
}

/** Skill-Übungen, deren letzte Bewertung (aus einer früheren Einheit) „unsauber“ war: Namen, wie sie im Slot stehen */
export function dirtySkills(state: Pick<AppState, "tech">, today: string): Set<string> {
  const out = new Set<string>();
  for (const [k, t] of Object.entries(state.tech ?? {})) if (k.startsWith("slot:") && t.r === "unsauber" && t.date < today) out.add(k.split("|").pop()!);
  return out;
}

/** Regression nach „unsauber“: Wiederholungen und Haltezeit etwa −20 %, mindestens 1 */
export function regressDrill(d: DrillView): DrillView {
  return { ...d, groups: d.groups.map((g) => ({ ...g, value: Math.max(1, Math.round(g.value * 0.8)) })), note: [d.note, "Letztes Mal unsauber: etwas weniger, dafür langsam und sauber."].filter(Boolean).join(" · ") };
}
