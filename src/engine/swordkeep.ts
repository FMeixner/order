/* Schwert-Erhalt (2.2, Friedrich 23.12.2026): Baustein des Sockels, Teil des Skill-Erhalts.
   Jeder Orden hat mindestens einmal pro Woche Schwert. Steht keins im Plan (Aufwärmhiebe zählen nicht), kommt der Ansage-Drill
   „Klinge“ dazu: Die App ruft den Hieb, du antwortest. Knapp fünf Minuten, frisch am Anfang, am leichten Tag, solange der kurz bleibt, sonst am kürzesten.
   Das ist zugleich ein reaktiver Reiz; dass er die Schnellkraft erhält, ist nicht belegt. Deshalb zählt er im
   Schnellkraft-Erhalt nicht mit.
   Orden mit `sword_star` (2.4, Kensei; 2.9 Freelancer mit Ziel Skill) bekommen stattdessen die Skill-Karte Schwert: Inhalt der Stufe, danach die Ansage in Kurzform.
   Orden mit eigenem Schwertblock behalten ihn; solange einem Stern der Nachweis auf Ansage fehlt, hängt die Ansage in Kurzform daran (2.4.1).
   Ohne Schwert oder Stock am Ort der Woche entfällt er. */
import { FOCUS_BY_ID } from "../data";
import type { Block, Focus, Role } from "../types";
import { openCall } from "./swordstars";
import { keepRank, LIGHT_FULL, lightRole, type KeepDay } from "./cardiokeep";
import { keepMinutes } from "./slots";

export const SWORD_KEEP: Block = { type: "module", module: "call", variant: "klinge" };
export const SWORD_STAR: Block[] = [{ type: "module", module: "sword", variant: "stern" }, { ...SWORD_KEEP, short: true } as Block];
const isCall = (b: Block) => b.type === "module" && b.module === "call" && b.variant === "klinge";
const isModule = (b: Block) => b.type === "module" && b.module === "sword";
const isSword = (b: Block) => b.type === "module" && (b.module === "sword" || (b.module === "call" && /klinge|stab/.test(b.variant)) || (b.module === "flow" && b.variant === "stabtanz"));
const leads = (b: Block) => b.type === "module" && b.module !== "run" && b.module !== "call";

export function swordKeepShape(f: Focus, days: KeepDay[], skills?: string[] | null): Focus {
  const roles = days.map((d) => d.role).filter((r, i, a) => a.indexOf(r) === i && f.roles[r] && !f.roles[r].skipped && f.roles[r].blocks.length);
  const light = lightRole(days), rank = keepRank(f, days);
  const put = (rk: string, at: number, add: Block[]): Focus => {
    const role = f.roles[rk], grown: Role = { ...role, blocks: [...role.blocks.slice(0, at), ...add, ...role.blocks.slice(at)] };
    return { ...f, roles: { ...f.roles, [rk]: { ...grown, cap: Math.round((role.cap ?? Math.max(role.minutes, f.session_min)) + keepMinutes(grown) - keepMinutes(role)) } } };
  };
  if (roles.some((r) => f.roles[r].blocks.some(isSword))) {
    if (!openCall(skills) || roles.some((r) => f.roles[r].blocks.some(isCall))) return f;
    const rk = roles.filter((r) => f.roles[r].blocks.some(isModule) && days.some((d) => d.role === r && d.eligible && d.profile?.has.sword)).sort((a, b) => rank(a) - rank(b))[0];
    return rk ? put(rk, f.roles[rk].blocks.findIndex(isModule) + 1, [SWORD_STAR[1]]) : f;
  }
  const target = roles.filter((r) => days.some((d) => d.role === r && d.eligible && d.profile?.has.sword))
    .sort((a, b) => Number(b === light && rank(b) <= LIGHT_FULL) - Number(a === light && rank(a) <= LIGHT_FULL) || rank(a) - rank(b))[0];
  if (!target) return f;
  const role = f.roles[target];
  let i = 0;
  while (i < role.blocks.length && leads(role.blocks[i])) i++;
  return put(target, i, f.sword_star || FOCUS_BY_ID[f.id]?.sword_star ? SWORD_STAR : [SWORD_KEEP]);
}
