/* Cardio-Erhalt (1.93, Friedrich 22.12.2026, docs/UMBAU-2027.md A):
   Jeder Orden erhält Ausdauer. Hat keine Einheit der Woche 30 Minuten Ausdauer/Kondition, wird an einem Tag die Bestie
   zur langen Fahrtspiel-Bestie (ruhiges Grundtempo, kurze Spitzen, ohne Bestzeit). Gibt es keine Bestie, kommt eine
   ans Ende des kürzesten geeigneten Tages. Kein zusätzlicher Trainingstag. */
import type { Block, Focus } from "../types";
import { BEASTS } from "../data";
import { roleAxes } from "./axes";
import { planMinutes } from "./slots";
import { CLASS_RANGE } from "./plan";

export const CARDIO_KEEP_MIN = 30;
/** Vorhandene Bestien, die im Grundtempo als Fahrtspiel taugen (1.93.1): ruhiger Lauf als Grundlage, kurze Spitzen dazwischen.
    Im Grundtempo dauern sie etwa ein Drittel länger als auf Zeit (`easypace.ts`), also gut 25–40 Minuten. */
export const FAHRTSPIEL_FROM_POOL = ["or-wolper", "or-barg", "or-erl", "ng-suttung", "or-reiter"];
export const FAHRTSPIEL_IDS = [...BEASTS.filter((b) => b.fahrtspiel).map((b) => b.id), ...FAHRTSPIEL_FROM_POOL.filter((id) => BEASTS.some((b) => b.id === id))];
export const CARDIO_KEEP_NOTE = "Cardio-Erhalt · Fahrtspiel: Grundtempo, in dem du noch sprechen kannst; die Spitzen (Sprints, Sprünge, Burpees) kurz und zügig, danach wieder ruhig.";

type BeastBlock = Extract<Block, { type: "beast" }>;
const keepBlock = (b: BeastBlock, role: string): BeastBlock => ({ ...b, id: `keep-${role}`, classes: ["uralte"], pool: FAHRTSPIEL_IDS, strict: false, pace: "easy", cardioKeep: true, fill: false, benchmark_every: undefined, alt: undefined, note: CARDIO_KEEP_NOTE });

/** Minuten Ausdauer und Kondition einer Rolle (wie das Achsenmodell) */
export const cardioMinutes = (r: Focus["roles"][string]) => { const x = roleAxes(r); return x.ausdauer + x.kondition; };

/** Tage der Woche: Rolle und ob sie den Erhalt tragen darf (offen, nicht Kurz, Leise, Schonend, ausgefallen) */
export interface KeepDay { role: string; eligible: boolean }

export function cardioKeepShape(f: Focus, days: KeepDay[]): Focus {
  if (!FAHRTSPIEL_IDS.length) return f;
  const roles = days.map((d) => d.role).filter((r, i, a) => a.indexOf(r) === i && f.roles[r] && !f.roles[r].skipped);
  if (!roles.length || roles.some((r) => cardioMinutes(f.roles[r]) >= CARDIO_KEEP_MIN)) return f;
  const ok = roles.filter((r) => days.some((d) => d.role === r && d.eligible));
  if (!ok.length) return f;
  const len = (r: string) => planMinutes(f.roles[r]);
  const withBeast = ok.filter((r) => f.roles[r].blocks.some((b) => b.type === "beast" && !b.rotation));
  const target = (withBeast.length ? withBeast : ok).slice().sort((a, b) => len(a) - len(b))[0];
  const role = f.roles[target];
  const i = role.blocks.findIndex((b) => b.type === "beast" && !b.rotation);
  // Ohne Bestie: als letztes Trainingselement, vor einem Schwerpunkt-Platzhalter am Ende
  let at = role.blocks.length;
  while (at > 0 && role.blocks[at - 1].type === "module" && (role.blocks[at - 1] as { module: string }).module === "sharpen") at--;
  const blocks = i >= 0
    ? role.blocks.map((b, k) => (k === i ? keepBlock(b as BeastBlock, target) : b))
    : [...role.blocks.slice(0, at), keepBlock({ type: "beast", id: "" }, target), ...role.blocks.slice(at)];
  const out = { ...f.roles, [target]: grow(f, role, { ...role, blocks }) };
  // Zweite Bestie (1.96, Friedrich): Wird die einzige Bestie zum Fahrtspiel, wandert die klassische Bestie auf einen
  // anderen offenen Tag — Kondition und Muskelvolumen über Päckchen bleiben. Orden mit eigener Grundlage behalten eine.
  if (i >= 0) {
    const orig = role.blocks[i] as BeastBlock;
    const host = ok.filter((r) => r !== target && !f.roles[r].blocks.some((b) => b.type === "beast")).sort((a, b) => len(a) - len(b))[0];
    if (host) {
      const h = f.roles[host];
      let k = h.blocks.length;
      while (k > 0 && h.blocks[k - 1].type === "module" && (h.blocks[k - 1] as { module: string }).module === "sharpen") k--;
      const moved = grow(f, h, { ...h, blocks: [...h.blocks.slice(0, k), { ...orig, rotation: undefined, note: undefined }, ...h.blocks.slice(k)] });
      // Platz für die ganze Klasse der Bestie, sonst kürzte das Tagesbudget sie unter ihr Original (1.96.1)
      const top = Math.max(...(orig.classes?.length ? orig.classes : (["bestie", "ungeheuer"] as const)).map((c) => CLASS_RANGE[c][1]));
      out[host] = { ...moved, cap: Math.max(moved.cap ?? 0, Math.ceil((len(host) + top + 1) / 5) * 5) };
    }
  }
  return { ...f, roles: out };
}

/** Der Tag wird um die zusätzlichen Achsenminuten länger; das Zeitfenster wächst mit (auf volle fünf Minuten) */
function grow(f: Focus, before: Focus["roles"][string], after: Focus["roles"][string]): Focus["roles"][string] {
  const tot = (r: Focus["roles"][string]) => Object.values(roleAxes(r)).reduce((a, c) => a + c, 0);
  const extra = Math.max(0, Math.ceil((tot(after) - tot(before)) / 5) * 5);
  return extra ? { ...after, cap: (before.cap ?? Math.max(before.minutes, f.session_min)) + extra } : after;
}
