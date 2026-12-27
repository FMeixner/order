/* Harte Einheit (1.98, Friedrich 22.12.2026, docs/UMBAU-2027.md I): Baustein des Sockels.
   Jede Woche trägt mindestens fünf Minuten harte Kondition. Das ist kein neues Element: Die klassische Bestie auf Zeit ist
   die harte Einheit. Sie bekommt hier nur ihre Mindestlänge; fehlt sie ganz (und gibt es keine harten Läufe oder
   Intervalle), kommt eine Plage ans Ende des kürzesten Tages ohne Bestie. */
import type { Block, Focus, Role } from "../types";
import { beastLast, lightRole, type KeepDay } from "./cardiokeep";
import { keepMinutes } from "./slots";
import { roleAxes } from "./axes";

export const HARD_MIN = 5;
/** So viel Platz bekommt die harte Bestie mindestens (kurze Plagen dauern 5–8 Minuten) */
export const HARD_ROOM = 8;
const OUTSIDE_MIN = 5;

type BeastBlock = Extract<Block, { type: "beast" }>;
const isHardBeast = (b: Block): b is BeastBlock => b.type === "beast" && !b.cardioKeep && b.pace !== "easy";
const HARD_NAME = /intervalle|sprint|\d+ ?× ?\d+ ?m\b/i;
/** Harte Läufe und Intervalle zählen wie eine harte Bestie */
const isHardOther = (b: Block): boolean => {
  if (b.type === "module") return b.module === "run" && b.variant === "hart";
  const slots = b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : [];
  return slots.some((s) => (s.kind === "interval" || s.kind === "timer") && HARD_NAME.test(s.name));
};

export function hardKeepShape(f: Focus, days: KeepDay[]): Focus {
  const roles = days.map((d) => d.role).filter((r, i, a) => a.indexOf(r) === i && f.roles[r] && !f.roles[r].skipped && f.roles[r].blocks.length);
  // Kondition von außen zählt mit (2.9)
  const outside = roles.filter((r) => f.roles[r].own?.tick).reduce((t, r) => t + roleAxes(f.roles[r]).kondition, 0);
  if (!roles.length || outside >= OUTSIDE_MIN || roles.some((r) => f.roles[r].blocks.some(isHardOther))) return f;
  const eligible = (r: string) => days.some((d) => d.role === r && d.eligible);
  const put = (rk: string, role: Role): Focus => ({ ...f, roles: { ...f.roles, [rk]: role } });
  const have = roles.filter((r) => f.roles[r].blocks.some(isHardBeast));
  if (have.length) {
    // Eine Bestie der Woche bekommt die Mindestlänge; an Kurz-, Leise- und Schonend-Tagen bleibt alles, wie es ist
    const rk = have.find(eligible);
    if (!rk) return f;
    const role = f.roles[rk], i = role.blocks.findIndex(isHardBeast);
    return put(rk, { ...role, blocks: role.blocks.map((b, k) => (k === i ? { ...(b as BeastBlock), hardKeep: true as const } : b)) });
  }
  const free = roles.filter((r) => eligible(r) && !f.roles[r].blocks.some((b) => b.type === "beast"));
  if (!free.length) return f;
  const light = lightRole(days);
  const rk = free.sort((a, b) => Number(a === light) - Number(b === light) || Number(beastLast(f, a)) - Number(beastLast(f, b)) || keepMinutes(f.roles[a]) - keepMinutes(f.roles[b]))[0];
  const role = f.roles[rk];
  let at = role.blocks.length;
  while (at > 0 && role.blocks[at - 1].type === "module" && ["sharpen", "flow", "breath", "scan"].includes((role.blocks[at - 1] as { module: string }).module)) at--;
  const beast: BeastBlock = { type: "beast", id: `hard-${rk}`, classes: ["plage"], hardKeep: true };
  return put(rk, { ...role, blocks: [...role.blocks.slice(0, at), beast, ...role.blocks.slice(at)], cap: Math.max(role.cap ?? 0, role.minutes, f.session_min, Math.ceil((keepMinutes(role) + 11) / 5) * 5) });
}
