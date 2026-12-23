/* Schwert-Sterne (2.4, Friedrich 23.12.2026): der Lernweg des Kurzschwerts als fünfter Sternbereich neben Drücken, Ziehen, Beine und
   Körperbeherrschung. Jeder Stern hat zwei Nachweise: die Technik (Können-Häkchen der Stufe: Test oder zweimal „perfekt“) und danach
   dieselben Hiebe sauber auf Ansage (`schwert_ruf_<n>`). Die Sterne folgen der Reihenfolge des Lernwegs in sword.json.
   Bewusst nicht in STAR_DIMS: Schwert belegt nie die Skill-Karte der schwächsten Dimension, sonst verdrängte es Calisthenics. */
import type { AppState } from "../types";

type Skills = string[] | null | undefined;
export const SWORD_STARS: string[][] = [["schwert_hiebe"], ["schwert_stiche", "schwert_kombi"], ["schwert_bind", "schwert_wechsel"], ["schwert_meister", "schwert_faust"], ["schwert_tanz", "schwert_flechte"]];
export const callSkill = (n: number) => `schwert_ruf_${n}`;
const technique = (skills: Skills, n: number) => SWORD_STARS[n - 1].every((k) => !!skills?.includes(k));

/** Erreichte Sterne: der Reihe nach, Technik und Ansage */
export function swordStars(skills: Skills): number {
  let n = 0;
  while (n < SWORD_STARS.length && technique(skills, n + 1) && skills!.includes(callSkill(n + 1))) n++;
  return n;
}
/** Stern, dessen Technik (und die aller Sterne davor) sitzt, dem aber noch die Ansage fehlt; null, wenn keiner */
export function openCall(skills: Skills): number | null {
  if (!skills) return null;
  for (let n = 1; n <= SWORD_STARS.length && technique(skills, n); n++) if (!skills.includes(callSkill(n))) return n;
  return null;
}
export const swordStarLine = (skills: Skills) => { const n = swordStars(skills); return `Schwert ${"★".repeat(n)}${"☆".repeat(SWORD_STARS.length - n)}`; };
/** Zählt im Stand mit, sobald es ein Schwert gibt oder etwas gelernt ist */
export const countsSword = (s: Pick<AppState, "user" | "equipment">): boolean => s.equipment.some((e) => e.has.sword) || !!s.user.skills?.some((k) => k.startsWith("schwert_"));

const key = (n: number) => `ruf:${n}`;
/** Antwort auf „Alle Hiebe sauber auf Ansage?“; wirkt erst beim Abschließen der Einheit, damit die Karte stehen bleibt */
export const answerCall = (st: AppState, n: number, clean: boolean, date: string): AppState => ({ ...st, tech: { ...(st.tech ?? {}), [key(n)]: { r: clean ? "perfekt" : "unsauber", date } } });
export const callAnswer = (st: Pick<AppState, "tech">, n: number, date: string): "ja" | "nein" | "" => { const t = st.tech?.[key(n)]; return t?.date !== date ? "" : t.r === "perfekt" ? "ja" : "nein"; };
/** Beim Abschließen: Häkchen für den heute sauber gerufenen Stern */
export function callProof(st: Pick<AppState, "tech" | "user">, date: string): string[] {
  const n = openCall(st.user.skills);
  return n && callAnswer(st, n, date) === "ja" ? [callSkill(n)] : [];
}
