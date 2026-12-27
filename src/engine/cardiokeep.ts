/* Cardio-Erhalt (1.93, Friedrich 22.12.2026, docs/UMBAU-2027.md A):
   Jeder Orden erhält Ausdauer. Hat keine Einheit der Woche 30 Minuten Ausdauer/Kondition, wird an einem Tag die Bestie
   zur langen Fahrtspiel-Bestie (ruhiges Grundtempo, kurze Spitzen, ohne Bestzeit). Gibt es keine Bestie, kommt eine
   ans Ende des kürzesten geeigneten Tages. Kein zusätzlicher Trainingstag. */
import type { Block, EquipmentProfile, Focus } from "../types";
import { BEASTS, FOCUS_BY_ID } from "../data";
import { roleAxes } from "./axes";
import { keepMinutes } from "./slots";
import { CLASS_RANGE } from "./plan";

export const CARDIO_KEEP_MIN = 30;
/** Vorhandene Bestien, die im Grundtempo als Fahrtspiel taugen (1.93.1): ruhiger Lauf als Grundlage, kurze Spitzen dazwischen.
    Im Grundtempo dauern sie etwa ein Drittel länger als auf Zeit (`easypace.ts`), also gut 25–40 Minuten. */
export const FAHRTSPIEL_FROM_POOL = ["or-wolper", "or-barg", "or-erl", "ng-suttung", "or-reiter"];
export const FAHRTSPIEL_IDS = [...BEASTS.filter((b) => b.fahrtspiel).map((b) => b.id), ...FAHRTSPIEL_FROM_POOL.filter((id) => BEASTS.some((b) => b.id === id))];
export const CARDIO_KEEP_NOTE = "Cardio-Erhalt · Fahrtspiel: Grundtempo, in dem du noch sprechen kannst; die Spitzen (Sprints, Sprünge, Burpees) kurz und zügig, danach wieder ruhig.";

type BeastBlock = Extract<Block, { type: "beast" }>;
const keepBlock = (b: BeastBlock, role: string): BeastBlock => ({ ...b, id: `keep-${role}`, classes: ["uralte"], pool: FAHRTSPIEL_IDS, strict: false, pace: "easy", cardioKeep: true, fill: false, benchmark_every: undefined, alt: undefined, note: CARDIO_KEEP_NOTE });

/** Tag, der eine verlegte Bestie nur bekommt, wenn kein anderer offen ist (2.0.6, `beast_last` im Orden; bei Kensei Beine und Rumpf).
    Aus dem aktuellen Orden gelesen, damit es auch in laufenden Phasen gilt */
export const beastLast = (f: Focus, role: string): boolean => FOCUS_BY_ID[f.id]?.roles[role]?.beast_last === true;

/** Leichter Tag (5.5, gebaut in 2.2): der zweite von vier oder mehr Trainingstagen. Er bekommt kein Fahrtspiel und keine Bestie,
    solange ein anderer Tag offen ist; dafür dürfen die anderen Tage bis etwa 70 Minuten wachsen (Friedrich).
    Tage von außen zählen nicht mit (2.9): Sonst trüge ein einziger Tag den ganzen Sockel. */
export const lightRole = (days: { role: string; outside?: boolean }[]): string | undefined => { const mine = days.filter((d) => !d.outside); return mine.length >= 4 ? mine[1].role : undefined; };

/** Ab so vielen Minuten bekommt der leichte Tag nichts mehr dazu */
export const LIGHT_FULL = 45;
/** Rang für kurze Bausteine des Sockels (Sprünge, Skill, Schwert): kürzester Tag zuerst, der volle leichte Tag zuletzt */
export const keepRank = (f: Focus, days: KeepDay[]) => (role: string): number => keepMinutes(f.roles[role]) + (role === lightRole(days) && keepMinutes(f.roles[role]) > LIGHT_FULL ? 1000 : 0);

/** Eine Bestie, die fest am leichten Tag steht, wandert auf den kürzesten anderen Tag ohne Bestie */
export function lightShape(f: Focus, days: KeepDay[]): Focus {
  const light = lightRole(days), r = light ? f.roles[light] : undefined;
  if (!light || !r || !days.find((d) => d.role === light)?.eligible) return f;
  const i = r.blocks.findIndex((b) => b.type === "beast" && !b.rotation);
  if (i < 0 || r.blocks.filter((b) => b.type === "beast").length > 1) return f;
  const host = days.filter((d) => d.role !== light && d.eligible && f.roles[d.role]?.blocks.length && !f.roles[d.role].skipped && !f.roles[d.role].blocks.some((b) => b.type === "beast")).map((d) => d.role)
    .sort((a, b) => Number(beastLast(f, a)) - Number(beastLast(f, b)) || keepMinutes(f.roles[a]) - keepMinutes(f.roles[b]))[0];
  if (!host) return f;
  const h = f.roles[host];
  return { ...f, roles: { ...f.roles, [light]: { ...r, blocks: r.blocks.filter((_b, k) => k !== i) }, [host]: grow(f, h, { ...h, blocks: [...h.blocks, r.blocks[i]] }) } };
}

/** Minuten Ausdauer und Kondition einer Rolle (wie das Achsenmodell) */
export const cardioMinutes = (r: Focus["roles"][string]) => { const x = roleAxes(r); return x.ausdauer + x.kondition; };

/** Tage der Woche: Rolle und ob sie den Erhalt tragen darf (offen, nicht Kurz, Leise, Schonend, ausgefallen) */
export interface KeepDay { role: string; eligible: boolean; /** Einheit von außen (Freelancer, 2.9) */ outside?: boolean; /** Ort des Tages und Datum (1.99, Skill-Erhalt und Verdichtung) */ profile?: EquipmentProfile; date?: string }

/** Tage, die das Fahrtspiel tragen können, der voraussichtlich kürzeste zuerst (1.99); leer, wenn die Woche keins braucht.
    An einem Tag mit Bestie ersetzt es sie (sie wandert), sonst kommt es ans Ende. Bis 1.98 gewann immer ein Tag mit Bestie,
    das machte lange Tage noch länger. `focusFor` probiert die ersten drei durch und nimmt den, mit dem der längste Tag am kürzesten bleibt. */
export function cardioTargets(f: Focus, days: KeepDay[]): string[] {
  if (!FAHRTSPIEL_IDS.length) return [];
  const roles = days.map((d) => d.role).filter((r, i, a) => a.indexOf(r) === i && f.roles[r] && !f.roles[r].skipped);
  // Einheiten von außen zählen zusammen (2.9): Viermal ein kurzer Finisher hält die Ausdauer auch
  const outside = roles.filter((r) => f.roles[r].own?.tick).reduce((t, r) => t + cardioMinutes(f.roles[r]), 0);
  if (!roles.length || outside >= CARDIO_KEEP_MIN || roles.some((r) => cardioMinutes(f.roles[r]) >= CARDIO_KEEP_MIN)) return [];
  const own = (r: string) => f.roles[r].blocks.some((b) => b.type === "beast" && !b.rotation);
  const rest = new Map(roles.map((r) => [r, keepMinutes({ ...f.roles[r], blocks: f.roles[r].blocks.filter((b) => b.type !== "beast" || !!b.rotation) })]));
  const open = roles.filter((r) => days.some((d) => d.role === r && d.eligible)).sort((a, b) => rest.get(a)! - rest.get(b)! || Number(own(b)) - Number(own(a)));
  // Fester Ausdauertag des Ordens zuerst (2.2), sonst jeder außer dem leichten
  const fixed = open.filter((r) => FOCUS_BY_ID[f.id]?.roles[r]?.cardio_day);
  if (fixed.length) return fixed.slice(0, 1);
  const light = lightRole(days), rest_ = open.filter((r) => r !== light);
  return rest_.length ? rest_ : open;
}

export function cardioKeepShape(f: Focus, days: KeepDay[], target: string | undefined = cardioTargets(f, days)[0]): Focus {
  if (!target) return f;
  const ok = days.map((d) => d.role).filter((r, i, a) => a.indexOf(r) === i && f.roles[r] && !f.roles[r].skipped && days.some((d) => d.role === r && d.eligible));
  const len = (r: string) => keepMinutes(f.roles[r]), light = lightRole(days);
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
    // Ein erledigter Tag, der schon eine klassische Bestie hatte, zählt (2.0.4): Es kommt keine zweite dazu
    const had = days.some((d) => !ok.includes(d.role) && !f.roles[d.role]?.skipped && f.roles[d.role]?.blocks.some((b) => b.type === "beast" && !b.cardioKeep && b.pace !== "easy"));
    const host = had ? undefined : ok.filter((r) => r !== target && !f.roles[r].blocks.some((b) => b.type === "beast")).sort((a, b) => Number(a === light) - Number(b === light) || Number(beastLast(f, a)) - Number(beastLast(f, b)) || len(a) - len(b))[0];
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
