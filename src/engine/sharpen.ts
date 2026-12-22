/* Zwei Schwerpunkt-Slots: Slot 1 (Schwachstelle) heilt den Bereich, der nach der letzten Testwoche am
   meisten fehlt; Slot 2 (Vertiefung) vertieft das Sekundärziel des Ordens — beim Allrounder stattdessen
   das zweite slotfähige Defizit, beim Spezialisten immer die Vertiefung. Regeln:
   1. Klein: die Dosis kommt aus data/modules/sharpen.json; beide Slots zusammen höchstens SLOT_BUDGET
      (25 %) der geschätzten Wochenzeit. Bei Überschreitung kürzt zuerst Slot 2 seine Tage (auf einen,
      dann ganz), erst danach Slot 1 — die Schwachstelle ist messungsgetrieben und fällt nie zuerst.
   2. Ein Slot pro Tag: Slot 1 belegt seine Tage zuerst, Slot 2 füllt die übrigen (nie am selben Tag).
   3. Passend: Bereiche, die der Orden selbst trainiert, überspringt der Slot. Bereiche, die das Ziel
      stören (Interferenz) oder einen eigenen Block brauchen (Maximalkraft, Skill), kommen in den
      Vorschlag für die Blockfolge. Slot 1 und Slot 2 liegen nie auf derselben Achse der Jahresbalance.
   4. Kein Nachlaufen: Defizit nur deutlich unter der Norm (≤ 40 Punkte bei mehreren Tests, ≤ 30 bei einem)
      oder, ohne Norm, wenn Tests jenseits des Messfehlers schlechter wurden und keiner besser.
   Seit 0.93 heilt auch der Spezialist mit (Slot 1); die Allrounder/Spezialist-Wahl steuert nur Slot 2.
   Laufende Phasen bekommen Slot 1 nur, wenn vor ihrem Start getestet wurde; Slot 2 läuft auch ohne Testwoche. */
import { DOMAINS, SHARPEN, FOCUS_BY_ID } from "../data";
import type { AppState, Block, Focus, Goal, PlanBlock, SpeedDomain } from "../types";
import type { AxisId } from "./balance";
import { estimateRole } from "./duration";
import { addDays, blockFocus, dayRoleMap, daysBetween, focusName, isTestBlock, isoDate, rolesFor, placeOf } from "./plan";
import { WEEKDAYS } from "../types";
import { evaluateBlock } from "./norms";
import { CLOCKS, residualClocks, type ClockId } from "./residual";
import { checkpointRelease } from "./fitness";
import { isDeloaded } from "./deload";
import { dayMods } from "./dayadj";
import { speedDomainFor, speedWeekKey } from "./speed";

export type DomainId = "speed" | "power" | "strength" | "ke" | "anaerob" | "aerob" | "skill" | "mobility";
export interface Deficit { id: DomainId; name: string; score: number | null; kind: "norm" | "trend" | "estimate" }

/** Welche Bereiche ein Ziel direkt trainiert */
export const GOAL_DOMAINS: Record<Goal, DomainId[]> = {
  speed: ["speed"], power: ["power"], strength: ["strength"], hypertrophy: ["strength"],
  conditioning: ["ke", "anaerob"], fatloss: ["anaerob"], endurance: ["aerob"], mobility: ["mobility"],
  skill: ["skill"], wellbeing: [], test: [],
};
/** Bereich → Achse der Jahresbalance */
export const DOMAIN_AXIS: Record<DomainId, AxisId> = {
  speed: "schnellkraft", power: "schnellkraft", strength: "kraft", ke: "kondition", anaerob: "kondition",
  aerob: "ausdauer", skill: "skill", mobility: "beweglichkeit",
};
const INTERFERE_GOALS: Goal[] = ["hypertrophy", "strength", "power", "speed"];
const domainName = (id: string) => SHARPEN[id]?.name ?? DOMAINS.find((d) => d.id === id)?.name ?? id;

/** Anteil der geschätzten Wochenzeit, den beide Slots zusammen höchstens einnehmen dürfen */
export const SLOT_BUDGET = 0.25;

/** Orden mit Slots: mindestens 45 Min., keine wöchentlich wechselnden Orden */
export function slotEligible(f: Focus): boolean {
  return f.session_min >= 45 && !f.medley?.length;
}
/** Interferenz (1.53): Lockere Ausdauer stört Muskelaufbau und Maximalkraft im Mittel kaum (Schumann et al., 2022), nur die Schnellkraft —
    sie bleibt in Bär und Stier wählbar, im Falke nicht. Harte Intervalle bleiben in allen Kraftorden außen vor. */
export const interferes = (f: Focus, d: DomainId) => (d === "anaerob" && INTERFERE_GOALS.includes(f.goals.primary)) || (d === "aerob" && (f.goals.primary === "power" || f.goals.primary === "speed"));
/** Schwerpunkte, die eine Ordensklasse schon abdeckt (1.50): Athletik = Sprungkraft und Schnelligkeit usw. */
const CLASS_DOMAINS: Partial<Record<string, DomainId[]>> = { athletik: ["speed", "power"], kondition: ["anaerob"], ausdauer: ["aerob"], skill: ["skill"] };
/** Trainiert der Orden diesen Bereich schon als Sekundärziel? Dann ist der Slot dafür ausgegraut und wird nicht gewählt. */
export const coveredBy = (f: Focus, d: DomainId) => {
  // Eingefrorene Fassungen laufender Phasen kennen die Klassifikation noch nicht: dann gilt die aktuelle Ordensdatei
  const sec = (f.class ?? FOCUS_BY_ID[f.id]?.class)?.secondary;
  return !!sec && !!CLASS_DOMAINS[sec]?.includes(d);
};
/** Für den Slot gesperrt: stört das Ziel oder ist schon abgedeckt */
export const blockedFor = (f: Focus, d: DomainId) => interferes(f, d) || coveredBy(f, d);

/** Defizite aus einer Testauswertung, schwächstes zuerst */
export function deficitsOf(state: AppState, blockId: string): Deficit[] {
  const ev = evaluateBlock(state, blockId);
  const norm: Deficit[] = [], trend: Deficit[] = [], est: Deficit[] = [];
  for (const d of ev.domains) {
    const scored = d.tests.filter((t) => t.norm && !t.norm.noScore);
    if (d.score != null) {
      if ((scored.length >= 2 && d.score <= 40) || (scored.length === 1 && d.score <= 30)) norm.push({ id: d.id as DomainId, name: d.name, score: d.score, kind: "norm" });
      continue;
    }
    const ch = d.tests.map((t) => t.change);
    if (ch.includes("worse") && !ch.includes("better")) { trend.push({ id: d.id as DomainId, name: d.name, score: null, kind: "trend" }); continue; }
    // Schätzung zählt halb: nur wenn sie trotz Unsicherheit klar hinten liegt (≤ 25), und hinter echten Defiziten
    if (d.estimate && d.estimate.score <= 25) est.push({ id: d.id as DomainId, name: d.name, score: d.estimate.score, kind: "estimate" });
  }
  // Nicht doppelt zählen: Ist ein Quellbereich der Schätzung (Kraftausdauer, Sprungkraft) schon selbst ein Defizit,
  // trägt er die Schwäche bereits — die Schätzung fällt dann weg.
  const srcDomains = new Set(ev.domains.filter((d) => d.estimate).flatMap((d) => ev.domains.filter((x) => x.id !== d.id && x.tests.some((t) => d.estimate!.from.includes(t.test.name))).map((x) => x.id)));
  if (norm.some((n) => srcDomains.has(n.id))) est.length = 0;
  return [...norm.sort((a, b) => a.score! - b.score!), ...trend, ...est];
}

/** Letzte Testwoche vor einem Datum (Block der jüngsten Testergebnisse) */
export function latestTest(state: AppState, before: string): { blockId: string; date: string } | null {
  let best: { blockId: string; date: string } | null = null;
  for (const list of Object.values(state.tests ?? {})) for (const r of list) {
    if (r.date < before && (!best || r.date > best.date)) best = { blockId: r.blockId, date: r.date };
  }
  return best;
}
export function deficitsBefore(state: AppState, date: string): { blockId: string; list: Deficit[] } | null {
  const t = latestTest(state, date);
  return t ? { blockId: t.blockId, list: deficitsOf(state, t.blockId) } : null;
}

export interface SlotPlan {
  domain: DomainId | null;
  /** Zweck aus dem Jahresplan (1.3) */
  purpose?: SlotPurpose;
  source: "auto" | "manual" | "off" | "none";
  /** Klartext, warum dieser Bereich (oder keiner) */
  reason: string;
}
export interface SlotsPlan {
  /** Slot 1: Schwachstelle aus der letzten Testwoche */
  s1: SlotPlan;
  /** Slot 2: Vertiefung des Sekundärziels — beim Allrounder stattdessen das zweite Defizit */
  s2: SlotPlan;
  /** Defizite, die in keinen Slot passen: Kandidaten für die Blockfolge */
  deferred: Deficit[];
}

/* ---------- Jahresplan der Schwerpunkte (1.3) ----------
   Jeder Orden hat einen Schwerpunkt-Slot. Befüllt wird er in der Jahresgesamtschau, Phase für Phase in Zeitfolge,
   mit genau einem von vier Zwecken — nicht jede Phase muss alles schaffen, das Jahr muss stimmen:
   - Testdefizit: Bereich deutlich unter der Norm (oder schlechter geworden) in der letzten Testwoche.
   - Erhalt: Bereich, den der Plan sonst verfallen ließe — die Hochrechnung der Uhren (letzter Reiz durch Orden,
     Bestien oder einen früheren Slot) liegt zur Phasenmitte über 70 % seines Haltefensters.
   - Double down: der Orden trainiert den Bereich selbst und hat ein Modul dafür — der Slot legt nach.
   - Sekundärziel: ein Nebenziel des Ordens mit Modul.
   Nie gegen den Orden: Bereiche, die das Ordensziel stören (Interferenz), bekommen keinen Slot. Derselbe Bereich
   zweimal in Folge kostet (außer bei einem Testdefizit). Eigene Wahl und „aus“ im Phasenblatt gehen immer vor. */
export type SlotPurpose = "defizit" | "erhalt" | "double" | "sekundaer";
export const PURPOSE_LABEL: Record<SlotPurpose, string> = { defizit: "Testdefizit", erhalt: "Erhalt", double: "Double down", sekundaer: "Sekundärziel" };
export interface YearSlot { domain: DomainId | null; purpose?: SlotPurpose; reason: string; /** Schwerpunkt 2 (1.68), kürzer */ domain2?: DomainId | null; purpose2?: SlotPurpose; reason2?: string }

/** Schwerpunkt 2 (1.68): nur bei Orden, die es vertragen. Skill gibt nichts ab; Explosiv nimmt keine Ausdauer; die
    Erneuerung nur Leichtes (Beweglichkeit, lockere Grundlage); Ausdauer-Orden profitieren von Kraft (günstig, +1). */
export function s2Allowed(f: Focus, b: PlanBlock, d: DomainId): boolean {
  const g = f.goals.primary;
  if (g === "skill") return false;
  if ((g === "power" || g === "speed") && d === "aerob") return false;
  if (b.klammer === "regeneration" || g === "mobility" || g === "wellbeing") return d === "mobility" || d === "aerob";
  return true;
}
const s2Bonus = (f: Focus, d: DomainId) => ((f.goals.primary === "endurance" || f.goals.primary === "conditioning") && d === "strength" ? 1 : 0);

const clockOfDomain = (d: DomainId): ClockId | null => (d === "speed" || d === "power" ? "schnellkraft" : (["ke", "anaerob", "aerob", "mobility"] as string[]).includes(d) ? (d as ClockId) : null);
const budgetOf = (c: ClockId) => CLOCKS.find((x) => x.id === c)?.budget ?? 21;
/** Bereiche, die ein Orden ohne Slot reizt: Haupt- und Nebenziele, Bestien halten Kraftausdauer und Intervalle */
function orderTouches(f: Focus): Set<DomainId> {
  const out = new Set<DomainId>([...GOAL_DOMAINS[f.goals.primary], ...f.goals.secondary.flatMap((g) => GOAL_DOMAINS[g])]);
  if (Object.values(f.roles).some((r) => r.blocks.some((x) => x.type === "beast"))) { out.add("ke"); out.add("anaerob"); }
  return out;
}

const yearCache = new WeakMap<AppState, Map<string, YearSlot>>();
/** Schwerpunkte aller laufenden und künftigen Phasen, in der Jahresgesamtschau befüllt */
export function yearSlots(state: AppState, today: string = isoDate(new Date())): Map<string, YearSlot> {
  const hit = yearCache.get(state);
  if (hit) return hit;
  const out = new Map<string, YearSlot>();
  const blocks = [...state.plan].filter((b) => !isTestBlock(b)).sort((a, b) => a.start.localeCompare(b.start));
  const first = blocks.find((b) => b.end >= today);
  // Hochrechnung startet mit den echten Uhren zum Beginn der laufenden Phase — so bleibt deren Slot stabil
  const last = new Map<ClockId, string | null>();
  if (first) for (const c of residualClocks(state, first.start)) last.set(c.id, c.last);
  const aim1 = state.yearAims?.find((a) => a.prio === 1)?.aim;
  let prev: DomainId | null = null;
  for (const b of blocks) {
    if (b.end < today) continue;
    const f = blockFocus(b);
    if (!f || !slotEligible(f)) { out.set(b.id, { domain: null, reason: f ? `${focusName(f.id)} hat keinen Schwerpunkt-Slot.` : "" }); continue; }
    const mid = addDays(b.start, Math.floor(daysBetween(b.start, b.end) / 2));
    const own = new Set(GOAL_DOMAINS[f.goals.primary]);
    const sec = new Set(f.goals.secondary.flatMap((g) => GOAL_DOMAINS[g]));
    const touches = orderTouches(f);
    const defs = deficitsBefore(state, b.start)?.list ?? [];
    let best: { d: DomainId; s: number; purpose: SlotPurpose; reason: string } | null = null;
    const all: { d: DomainId; s: number; purpose: SlotPurpose; reason: string }[] = [];
    for (const d of Object.keys(SHARPEN) as DomainId[]) {
      if (blockedFor(f, d) || b.sharpenReleased?.includes(d)) continue;
      let sc = 0, purpose: SlotPurpose = "sekundaer", reason = "";
      const def = defs.find((x) => x.id === d);
      const c = clockOfDomain(d);
      const ago = c ? (last.get(c) ? daysBetween(last.get(c)!, mid) : Infinity) : 0;
      if (def && !own.has(d)) { sc = def.kind === "norm" ? 5 : def.kind === "estimate" ? 3 : 4; purpose = "defizit"; reason = `Testdefizit: ${def.kind === "norm" ? `${def.score} Punkte` : def.kind === "estimate" ? `geschätzt ${def.score} Punkte` : "schlechter als beim letzten Test"}.`; }
      // Erhalt: länger vernachlässigt zählt mehr — absolut, sonst gewinnt das kürzeste Haltefenster immer
      else if (c && !touches.has(d) && ago >= 0.7 * budgetOf(c)) { sc = 3 + Math.min(0.5, Math.max(0, ago - budgetOf(c)) / 60); purpose = "erhalt";  reason = `Erhalt: ohne Slot läge der letzte Reiz zur Phasenmitte ${ago === Infinity ? "nie" : `${ago} Tage`} zurück (hält etwa ${budgetOf(c)}).`; }
      // Hauptziel des Jahres: Double down vor Erhalt (Spezialist entfällt seit 1.76)
      if (own.has(d)) { const x = aim1 && DOMAIN_AXIS[d] === aim1 ? 3.6 : 2.2; if (x > sc) { sc = x; purpose = "double"; reason = `Double down: ${focusName(f.id)} trainiert ${domainName(d)} selbst, der Slot legt nach.`; } }
      // Hirsch: Der Slot hält dein wichtigstes Jahresziel warm, damit die Atempause nichts kostet
      if (b.klammer === "regeneration" && aim1 && DOMAIN_AXIS[d] === aim1 && !own.has(d) && 4.5 > sc) { sc = 4.5; purpose = "erhalt"; reason = `Erhalt in der Erneuerung: ${domainName(d)} ist dein wichtigstes Ziel und bleibt in der Atempause warm.`; }
      if (sec.has(d) && !own.has(d) && 1.8 > sc) { sc = 1.8; purpose = "sekundaer"; reason = `Sekundärziel: ${domainName(d)} vertieft das Nebenziel von ${focusName(f.id)}.`; }
      if (sc > 0 && prev === d && purpose !== "defizit") sc -= 0.8;
      if (sc > 0) all.push({ d, s: sc, purpose, reason });
      if (sc > 0 && (!best || sc > best.s)) best = { d, s: sc, purpose, reason };
    }
    let chosen: DomainId | null = best?.d ?? null;
    // Laufende Phase: die automatische Wahl ist festgehalten (sharpenAuto) und springt nicht mehr
    // Ein festgehaltener Bereich, den es als Schwerpunkt nicht mehr gibt (Kraftausdauer, Beweglichkeit seit 1.47), gilt nicht
    const pinned = b.sharpenAuto && !(b.sharpen && b.sharpen !== "off" && SHARPEN[b.sharpen]) && b.sharpen !== "off" && pinOk(b.sharpenAuto, b) ? b.sharpenAuto : null;
    if (pinned) { chosen = (pinned.domain as DomainId | null) ?? null; out.set(b.id, { domain: chosen, purpose: pinned.purpose as SlotPurpose | undefined, reason: pinned.reason }); }
    else if (b.sharpen === "off") { chosen = null; out.set(b.id, { domain: null, reason: "Für diese Phase ausgeschaltet." }); }
    else if (b.sharpen && SHARPEN[b.sharpen]) { chosen = b.sharpen as DomainId; out.set(b.id, { domain: chosen, reason: "Selbst gewählt." }); }
    else out.set(b.id, best ? { domain: best.d, purpose: best.purpose, reason: best.reason } : { domain: null, reason: "Kein Bereich braucht hier einen Slot." });
    // Schwerpunkt 2 (1.68): der nächstbeste Bereich auf einer anderen Achse, wenn der Orden es verträgt; eigene Wahl oder „Aus“ gehen vor
    let chosen2: DomainId | null = null;
    if (chosen) {
      const cur = out.get(b.id)!;
      const ok2 = (d: DomainId) => d !== chosen && DOMAIN_AXIS[d] !== DOMAIN_AXIS[chosen!] && s2Allowed(f, b, d) && !blockedFor(f, d);
      if (b.sharpenS2 === "off") out.set(b.id, { ...cur, domain2: null, reason2: "Für diese Phase ausgeschaltet." });
      else if (b.sharpenS2 && SHARPEN[b.sharpenS2] && b.sharpenS2 !== chosen) { chosen2 = b.sharpenS2 as DomainId; out.set(b.id, { ...cur, domain2: chosen2, reason2: "Selbst gewählt." }); }
      else {
        const b2 = all.filter((x) => ok2(x.d)).sort((x, y) => y.s + s2Bonus(f, y.d) - (x.s + s2Bonus(f, x.d)))[0];
        if (b2) { chosen2 = b2.d; out.set(b.id, { ...cur, domain2: b2.d, purpose2: b2.purpose, reason2: b2.reason }); }
        else out.set(b.id, { ...cur, domain2: null, reason2: s2Allowed(f, b, chosen) || f.goals.primary !== "skill" ? "Kein zweiter Bereich braucht hier einen Slot." : "Skill-Orden geben keine Zeit an einen zweiten Schwerpunkt ab." });
      }
    }
    // Hochrechnung fortschreiben: Was Orden und Slot in dieser Phase reizen, ist zum Phasenende frisch
    for (const d of [...touches, ...(chosen ? [chosen] : []), ...(chosen2 ? [chosen2] : [])]) { const c = clockOfDomain(d); if (c) last.set(c, b.end); }
    prev = chosen;
  }
  yearCache.set(state, out);
  return out;
}

export function slotsFor(state: AppState, b: PlanBlock): SlotsPlan {
  const f = blockFocus(b);
  const none = (reason: string): SlotPlan => ({ domain: null, source: "none", reason });
  if (!f) return { s1: none(""), s2: none(""), deferred: [] };
  if (!slotEligible(f)) return { s1: none(`${focusName(f.id)} hat keinen Schwerpunkt-Slot.`), s2: none(""), deferred: [] };
  const deferred: Deficit[] = [];
  const src = deficitsBefore(state, b.start);
  const list = src?.list ?? [];
  const own = new Set(GOAL_DOMAINS[f.goals.primary]);
  for (const d of list) if (!own.has(d.id) && (!SHARPEN[d.id] || blockedFor(f, d.id)) && !deferred.includes(d)) deferred.push(d);

  // --- Slot 1: Schwachstelle (auch für Spezialisten), manuell übersteuerbar, abschaltbar
  const s1: SlotPlan = (() => {
    if (b.sharpen === "off") return { domain: null, source: "off", reason: "Für diese Phase ausgeschaltet." };
    if (b.sharpen && SHARPEN[b.sharpen]) return { domain: b.sharpen as DomainId, source: "manual", reason: "Selbst gewählt." };
    if (!src) return none("Noch keine Testwoche vor dieser Phase.");
    if (!list.length) return none("Keine klaren Defizite in der letzten Testwoche.");
    const skipped: string[] = [];
    for (const d of list) {
      if (own.has(d.id)) { skipped.push(`${d.name} trainiert ${focusName(f.id)} selbst`); continue; }
      if (deferred.includes(d)) continue;
      const basis = d.kind === "norm" ? `${d.score} Punkte in der letzten Testwoche` : d.kind === "estimate" ? `geschätzt ${d.score} Punkte in der letzten Testwoche` : "schlechter als beim letzten Test";
      return { domain: d.id, source: "auto", reason: `${basis[0].toUpperCase()}${basis.slice(1)}.${skipped.length ? ` ${skipped.join(", ")}, deshalb der nächste Bereich.` : ""}` };
    }
    return none(skipped.length ? `${skipped.join(", ")}. Die übrigen Defizite passen nicht in einen Slot.` : "Die Defizite passen nicht in einen Slot, sie gehen in den Vorschlag für die Blockfolge.");
  })();

  // --- Seit 1.3 ein Schwerpunkt je Orden: Laufende und künftige Phasen befüllt der Jahresplan (yearSlots),
  //     vergangene behalten die alte Regel (Schwachstelle aus der Testwoche). Slot 2 gibt es nicht mehr.
  const ys = yearSlots(state).get(b.id);
  // Eigene Wahl und „aus“ der übergebenen Phase gehen vor (auch wenn sie noch nicht im Plan gespeichert ist)
  const s1y: SlotPlan = b.sharpen === "off" || (b.sharpen && SHARPEN[b.sharpen]) ? s1
    : ys ? { domain: ys.domain, source: ys.domain ? "auto" : "none", reason: ys.reason, purpose: ys.purpose } : s1;
  // Schwerpunkt 2 (1.68): aus dem Jahresplan; eigene Wahl und „Aus“ der übergebenen Phase gehen vor
  const s2: SlotPlan = !s1y.domain ? none("Ohne Schwerpunkt 1 kein zweiter.")
    : b.sharpenS2 === "off" ? { domain: null, source: "off", reason: "Für diese Phase ausgeschaltet." }
    : b.sharpenS2 && SHARPEN[b.sharpenS2] && b.sharpenS2 !== s1y.domain ? { domain: b.sharpenS2 as DomainId, source: "manual", reason: "Selbst gewählt." }
    : ys?.domain2 && ys.domain2 !== s1y.domain && s2Allowed(f, b, ys.domain2) ? { domain: ys.domain2, source: "auto", reason: ys.reason2 ?? "", purpose: ys.purpose2 }
    : none(ys?.reason2 ?? "Kein zweiter Bereich.");
  return { s1: s1y, s2, deferred };

}

/** Orden dieser Phase mit eingebauten Slots. Ändert nichts, wenn kein Slot aktiv ist.
    Slot 1 belegt seine Tage zuerst, Slot 2 füllt die übrigen (nie am selben Tag).
    Beide Slots zusammen dürfen SLOT_BUDGET der geschätzten Wochenzeit nicht übersteigen;
    sonst kürzt die Leiter erst die Tage von Slot 2, dann Slot 2 selbst, dann die Tage von Slot 1. */
export function applySlots(f: Focus, state: AppState, b: PlanBlock, week?: number): Focus {
  const original = slotsFor(state, b);
  const manualSkill = [original.s1, original.s2].some((s) => s.source === "manual" && s.domain === "skill");
  const manualAerob = [original.s1, original.s2].some((s) => s.source === "manual" && s.domain === "aerob");
  const rest = week != null && isDeloaded(state, b, week);
  const roles = rolesFor(state, b, f);
  const eligible = slotRoles(state, b, f, roles);
  const isSkill = (x: Block) => x.type === "module" && x.module === "sharpen" && x.variant === "skill" && !x.short;
  // Nur wenn der Orden bereits Skill-Module hat, bedeutet manuell Skill „vertiefen“. Bei anderen Orden
  // bleibt die bisherige Skill-Karte erhalten, statt die Auswahl wirkungslos zu machen.
  const hasSkillTarget = eligible.some((rk) => f.roles[rk]?.blocks.some(isSkill));
  const deepSkill = manualSkill && !rest && hasSkillTarget;
  const activeAerob = manualAerob && !rest;
  const skillAsDeepening = manualSkill && (rest || deepSkill);
  // Manuell Skill erzeugt bei vorhandenen Modulen nie einen Zweitblock. In Deload wird auch manuell
  // Ausdauer nicht neu gesetzt; ohne vorhandenes Skill-Modul bleibt die normale Skill-Karte möglich.
  const strip = (s: SlotPlan): SlotPlan => ({
    ...s,
    domain: (skillAsDeepening && s.domain === "skill") || (manualAerob && rest && s.domain === "aerob") ? null : s.domain,
    source: (skillAsDeepening && s.domain === "skill") || (manualAerob && rest && s.domain === "aerob") ? "none" : s.source,
    reason: skillAsDeepening && s.domain === "skill" ? "Vorhandene Skill-Module werden vertieft, kein Zusatzblock." : s.reason,
  });
  const plan: SlotsPlan = { ...original, s1: strip(original.s1), s2: strip(original.s2) };
  // Nur ein ausdrücklich manuell aktiver Kensei-Speed-Slot wird rotierend umgebaut. Die Automatik soll dadurch
  // weder einen bisher nicht sichtbaren Slot erhalten noch ihre bestehende Dosis verlieren.
  const kenseiSpeed = f.id === "kensei" && [plan.s1, plan.s2].some((s) => s.source === "manual" && s.domain === "speed");
  const base: Focus = deepSkill ? {
    ...f,
    roles: Object.fromEntries(Object.entries(f.roles).map(([rk, r]) => [rk, eligible.includes(rk) ? {
      ...r,
      blocks: r.blocks.map((x) => isSkill(x) ? { ...x, deep: true as const } : x),
    } : r])),
  } : f;

  // Kein Schwerpunkt, obwohl automatisch (auch kurze Orden ohne Slot): an einem Tag „Mehr vom Ordensziel“.
  // Eine manuelle Vertiefung oder ein ruhtender manueller Slot erzeugt dagegen keinen Füllblock.
  const free = plan.s1.source === "off" || (plan.s1.source === "none" && (!b.sharpen || b.sharpen === "off"));
  if (!plan.s1.domain && !plan.s2.domain && !deepSkill && !activeAerob) {
    if (manualSkill || manualAerob) return f;
    return free && !(blockFocus(b) ?? f).medley?.length ? withFill(f, state, b) : f;
  }

  const p = state.equipment[0];
  const weekOf = (ff: Focus): number =>
    p ? roles.reduce((sum, rk) => sum + estimateRole(ff.roles[rk], p, state.user).total, 0) : 0;
  const w0 = weekOf(f);
  // Kensei-Pilot (1.83): aus den bisherigen zwei Speed-Tagen wird genau eine rotierende Karte pro Woche.
  // Andere Orden und alle anderen Schwerpunkte behalten ihre bisherige Tageszahl.
  const daysOf = (domain: string) => kenseiSpeed && domain === "speed" ? 1 : SHARPEN[domain].days;

  const build = (d1: "full" | 1 | 0, d2: "full" | 1 | 0): Focus => {
    const out = { ...base.roles };
    const slottedRoles = new Set<string>();
    const isSlot = (x: Block): x is Extract<Block, { type: "module" }> & { module: "sharpen" } => x.type === "module" && x.module === "sharpen";
    const put = (rk: string, domain: string, start: boolean, short = false): boolean => {
      const speed = kenseiSpeed && domain === "speed";
      let shortened = speed ? false : short;
      let speedDomain: SpeedDomain | undefined;
      if (speed) {
        const w = week ?? 1;
        const day = dayRoleMap(state, b, f, w).find((d) => d.role === rk)?.day;
        const mods = dayMods(state, b, w, rk, day);
        // Schonend bekommt keinen maximalen Speed-Reiz. Kurz und Deload reduzieren ihn über das short-Flag.
        if (mods.gentle) return false;
        shortened = shortened || mods.short || rest;
        speedDomain = speedDomainFor(state, speedWeekKey(b, w));
      }
      const blk: Block = { type: "module", module: "sharpen", variant: domain, ...(shortened ? { short: true } : {}), ...(speedDomain ? { speedDomain } : {}) };
      const r = out[rk];
      out[rk] = { ...r, blocks: start || speed ? [blk, ...r.blocks] : [...r.blocks, blk] };
      slottedRoles.add(rk);
      return true;
    };
    const minutes = (rk: string) => p && out[rk] ? estimateRole(out[rk], p, state.user).total : out[rk]?.minutes ?? 99;
    const shortest = (candidates: string[]) => candidates.reduce((best, rk) => minutes(rk) < minutes(best) ? rk : best, candidates[0]);
    // Kensei hat auf jedem Tag bereits ein Skill-Modul. Der aktive Speed-Slot darf genau eine zusätzliche
    // Karte neben diesem Bestandsmodul bekommen; die allgemeine Regel „nur ganz freie Tage“ würde ihn sonst
    // still verwirken. Bereits vom allgemeinen Pfad platzierte Speed-Karten und andere neue Slots bleiben unangetastet.
    const finish = (roles: Focus["roles"]): Focus => {
      const speedDays = !kenseiSpeed ? 0 : plan.s1.domain === "speed" ? d1 : plan.s2.domain === "speed" ? d2 : 0;
      const already = Object.values(roles).some((r) => r.blocks.some((x) => isSlot(x) && x.variant === "speed" && x.speedDomain));
      if (speedDays !== 0 && !already) {
        const candidates = eligible.filter((rk) => roles[rk] && !roles[rk].skipped && !slottedRoles.has(rk) &&
          !roles[rk].blocks.some((x) => isSlot(x) && x.variant === "speed"));
        // Kein stilles Verschieben auf einen anderen Tag: Ist der ausgewählte Tag schonend, entfällt der Maximalreiz.
        if (candidates.length) put(shortest(candidates), "speed", true);
      }
      return { ...base, roles };
    };

    if (activeAerob) {
      // Manuell Ausdauer: andere Schwerpunkte behalten ihre Tagesregeln. Der eine lockere Finisher
      // darf dagegen neben einem ordens-eigenen Skill-Modul liegen und sucht den tatsächlich kürzesten freien Tag.
      const used = new Set<string>();
      const regular = (sp: SlotPlan, d: "full" | 1 | 0, short: boolean) => {
        if (!sp.domain || sp.domain === "aerob" || d === 0) return;
        const mod = SHARPEN[sp.domain];
        const candidates = eligible.filter((rk) => out[rk] && !out[rk].skipped && !used.has(rk) && !out[rk].blocks.some(isSlot));
        if (!candidates.length) return;
        let idx: string[];
        if (d === "full" && daysOf(sp.domain) === "all") idx = candidates;
        else if (d === "full" && daysOf(sp.domain) === 2) idx = [...new Set([candidates[0], candidates[Math.floor(candidates.length / 2)]])];
        else idx = [shortest(candidates)];
        for (const rk of idx) { put(rk, sp.domain, mod.place === "start", short); used.add(rk); }
      };
      regular(plan.s1, d1, false);
      regular(plan.s2, d2, true);
      const sp = plan.s1.domain === "aerob" ? plan.s1 : plan.s2.domain === "aerob" ? plan.s2 : null;
      const d = plan.s1.domain === "aerob" ? d1 : d2;
      if (sp?.domain && d !== 0) {
        const candidates = eligible.filter((rk) => out[rk] && !out[rk].skipped && !used.has(rk));
        if (candidates.length) put(shortest(candidates), "aerob", false);
      }
      return finish(out);
    }

    const freeRoles = eligible.filter((rk) => out[rk] && !out[rk].skipped && !out[rk].blocks.some(isSlot));
    // Schwerpunkt 1 und 2 (1.68): ein Slot je Tag. S2 braucht mindestens zwei Slot-Tage — bei zwei Tagen je einer, ab drei
    // Tagen zwei für S1 und einer für S2. S1 hat den besseren Platz, S2 hängt kürzer am Ende.
    if (plan.s1.domain && plan.s2.domain && d1 !== 0 && d2 !== 0 && freeRoles.length >= 2) {
      const n1 = d1 === "full" && daysOf(plan.s1.domain) !== 1 ? Math.min(2, freeRoles.length - 1) : 1;
      const i1 = n1 === 2 ? [0, Math.floor(freeRoles.length / 2)] : [0];
      const i2 = [...freeRoles.keys()].filter((i) => !i1.includes(i)).pop()!;
      for (const i of i1) put(freeRoles[i], plan.s1.domain, SHARPEN[plan.s1.domain].place === "start");
      put(freeRoles[i2], plan.s2.domain, false, true);
      return finish(out);
    }
    if (!plan.s1.domain || d1 === 0 || !freeRoles.length) return finish(out);
    const mod = SHARPEN[plan.s1.domain];
    let idx: number[];
    if (d1 === "full" && daysOf(plan.s1.domain) === "all") idx = freeRoles.map((_, i) => i);
    else if (d1 === "full" && daysOf(plan.s1.domain) === 2) idx = [...new Set([0, Math.floor(freeRoles.length / 2)])];
    else {
      let best = 0;
      freeRoles.forEach((rk, i) => { if ((f.roles[rk]?.minutes ?? 99) < (f.roles[freeRoles[best]]?.minutes ?? 99)) best = i; });
      idx = [best];
    }
    for (const i of idx) put(freeRoles[i], plan.s1.domain, mod.place === "start");
    return finish(out);
  };
  if (!p || w0 <= 0) return build("full", "full");
  const over = (ff: Focus): boolean => { const w1 = weekOf(ff); return w1 > 0 && (w1 - w0) / w1 > SLOT_BUDGET; };
  let out = build("full", "full");
  if (over(out)) out = build("full", 1);
  if (over(out)) out = build("full", 0);
  if (over(out)) out = build(1, 0);
  if (over(out)) out = build(0, 0);
  // Die manuelle Vertiefung bleibt ebenfalls innerhalb der harten 25-%-Grenze.
  if ((deepSkill || activeAerob) && over(out)) return f;
  return out;
}

/** Manuell erweiterte Kensei-Fenster (1.82, Friedrich, 21.12.2026): Die Zusatzdosis bleibt bestehen, das cap wird
    erst nach Kurz, Deload, Zwei-Tage-Woche und eigenen Drill-Änderungen aus der echten Tagesdauer gebildet.
    Nur Rollen mit tatsächlich wirksamer manueller Vertiefung oder Ausdauer bekommen ein höheres cap, auf volle
    fünf Minuten aufgerundet. Automatik und andere Orden behalten ihre bisherigen Fenster. */
export function expandKenseiManualWindows(state: AppState, b: PlanBlock, week: number, f: Focus): Focus {
  const slots = slotsFor(state, b);
  const manualSkill = [slots.s1, slots.s2].some((s) => s.source === "manual" && s.domain === "skill");
  const manualAerob = [slots.s1, slots.s2].some((s) => s.source === "manual" && s.domain === "aerob");
  if ((!manualSkill && !manualAerob) || f.id !== "kensei" || !state.equipment.length) return f;
  const days = dayRoleMap(state, b, f, week);
  let changed = false;
  const roles = Object.fromEntries(Object.entries(f.roles).map(([rk, r]) => {
    const manual = r.blocks.some((x) => x.type === "module" && x.module === "sharpen" &&
      ((manualSkill && x.deep && !x.short) || (manualAerob && x.variant === "aerob")));
    if (!manual) return [rk, r];
    const day = days.find((d) => d.role === rk);
    const pid = day ? placeOf(state, b.id, week, rk, day.profileId) : state.profileFor?.[`${b.id}:${week}:${rk}`];
    const profile = state.equipment.find((e) => e.id === pid) ?? state.equipment[0];
    if (!profile) return [rk, r];
    const baseCap = r.cap ?? Math.max(r.minutes, f.session_min);
    const total = estimateRole(r, profile, state.user, week).total;
    const needed = Math.max(baseCap, Math.ceil((total - 0.01) / 5) * 5);
    if (needed <= baseCap) return [rk, r];
    changed = true;
    return [rk, { ...r, cap: needed }];
  }));
  return changed ? { ...f, roles } : f;
}

/** 1.47: Sobald eine Phase läuft, wird ihre automatische Wahl festgehalten. Testwerte, Training und Schwerpunkt-Einheiten
    verschieben die Uhren; ohne Festhalten sprang „Automatisch“ dadurch mitten in der Phase (Schnelligkeit → Beweglichkeit). */
const pinOk = (p: { domain: string | null; v?: number }, b?: PlanBlock) => {
  // „Kein Bereich“ von vor 1.51 neu prüfen: Seitdem gibt es den Schwerpunkt Skill
  if (p.domain == null) return (p.v ?? 0) >= 2;
  if (!SHARPEN[p.domain]) return false;
  const f = b ? FOCUS_BY_ID[b.focusId] : undefined;
  return !f || !coveredBy(f, p.domain as DomainId);
};
export function pinAutoSlots(state: AppState, today: string = isoDate(new Date())): AppState | null {
  // Ungültige Festlegungen (Bereich ohne Schwerpunkt-Modul) erst lösen, dann neu festhalten
  if (state.plan.some((b) => b.sharpenAuto && !pinOk(b.sharpenAuto, b))) state = { ...state, plan: state.plan.map((b) => (b.sharpenAuto && !pinOk(b.sharpenAuto, b) ? { ...b, sharpenAuto: undefined } : b)) };
  const ys = yearSlots(state, today);
  let changed = false;
  const plan = state.plan.map((b) => {
    if (isTestBlock(b) || b.start > today || b.end < today) return b;
    // Checkpoint (1.47): Ist der festgehaltene Bereich zweimal in Folge besser geworden, wird er frei und der nächste rückt nach
    const dom = b.sharpenAuto?.domain;
    const why = dom ? checkpointRelease(state, b.id, b.start, dom) : null;
    if (b.sharpenAuto && dom && why) {
      const released = [...(b.sharpenReleased ?? []), dom];
      const tmp = { ...b, sharpen: undefined, sharpenAuto: undefined, sharpenReleased: released };
      const y = yearSlots({ ...state, plan: state.plan.map((x) => (x.id === b.id ? tmp : x)) }, today).get(b.id);
      changed = true;
      return { ...b, sharpenReleased: released, sharpenAuto: { v: 2, domain: y?.domain ?? null, ...(y?.purpose ? { purpose: y.purpose } : {}), reason: `${why} ${y?.reason ?? ""}`.trim() } };
    }
    if (b.sharpenAuto) return b;
    // Echte automatische Wahl, auch wenn gerade eine eigene Wahl oder „Aus“ gilt (für den Fall, dass du zurückschaltest)
    const y = b.sharpen ? yearSlots({ ...state, plan: state.plan.map((x) => (x.id === b.id ? { ...x, sharpen: undefined } : x)) }, today).get(b.id) : ys.get(b.id);
    if (!y) return b;
    changed = true;
    return { ...b, sharpenAuto: { v: 2, domain: y.domain, ...(y.purpose ? { purpose: y.purpose } : {}), reason: y.reason } };
  });
  return changed ? { ...state, plan } : null;
}

/** Einmalig (1.35): Phasen, deren Schwerpunkt fest auf genau dem steht, was „Automatisch“ ohnehin wählen würde (früher
    per „Übernehmen“ in der Auswertung festgeschrieben), wieder auf „Automatisch“ – die Vorgabe ist immer automatisch. */
export function unpinAutoSlots(state: AppState): AppState {
  const today = isoDate(new Date());
  const plan = state.plan.map((b) => {
    if (!b.sharpen || b.sharpen === "off" || b.end < today) return b;
    const auto = slotsFor(state, { ...b, sharpen: undefined }).s1.domain;
    return auto === b.sharpen ? { ...b, sharpen: undefined } : b;
  });
  return { ...state, plan, autoSlots: true };
}

/** Rollen, an denen ein Schwerpunkt landen darf: nach Wochentag sortiert (erster und mittlerer Tag sind echte
    Wochentage), nur an den Tagen aus Setup › Deine Woche (sharpenDays; fehlt: alle Trainingstage). */
function slotRoles(state: AppState, b: PlanBlock, f: Focus, roles: string[]): string[] {
  const days = dayRoleMap(state, b, f);
  const dayOf = (rk: string) => days.find((d) => d.role === rk)?.day;
  const ok = (rk: string) => { const d = dayOf(rk); return !state.sharpenDays || (!!d && state.sharpenDays.includes(d)); };
  const ix = (rk: string) => { const d = dayOf(rk); return d ? WEEKDAYS.indexOf(d) : 99; };
  // Freiwillige Tage (z. B. Slayer am Samstag) tragen keinen Schwerpunkt, sonst fiele er mit dem Tag aus (1.51)
  const fixed = roles.filter((rk) => !f.roles[rk]?.optional);
  return (fixed.length ? fixed : roles).filter(ok).sort((x, y) => ix(x) - ix(y));
}

/** Platzhalter „Mehr vom Ordensziel“ am kürzesten Trainingstag; bei Schnellkraft und Schnelligkeit frisch am Anfang */
function withFill(f: Focus, state: AppState, b: PlanBlock): Focus {
  const roles = slotRoles(state, b, f, rolesFor(state, b, f).filter((rk) => f.roles[rk]));
  if (!roles.length) return f;
  const rk = roles.reduce((best, x) => ((f.roles[x].minutes ?? 99) < (f.roles[best].minutes ?? 99) ? x : best), roles[0]);
  const blk: Block = { type: "module", module: "sharpen", variant: "ordensziel" };
  const start = f.goals.primary === "power" || f.goals.primary === "speed";
  const r = f.roles[rk];
  return { ...f, roles: { ...f.roles, [rk]: { ...r, blocks: start ? [blk, ...r.blocks] : [...r.blocks, blk] } } };
}

/** Defizite als Gewichte für die Blockfolge: schwächster Bereich zählt am meisten */
export function deficitWeights(list: Deficit[]): { axis: AxisId; w: number }[] {
  const ws = [1, 0.7, 0.5, 0.35];
  const out = new Map<AxisId, number>();
  // Schätzungen zählen halb
  list.slice(0, ws.length).forEach((d, i) => out.set(DOMAIN_AXIS[d.id], Math.max(out.get(DOMAIN_AXIS[d.id]) ?? 0, ws[i] * (d.kind === "estimate" ? 0.5 : 1))));
  return [...out].map(([axis, w]) => ({ axis, w }));
}

export { domainName };
