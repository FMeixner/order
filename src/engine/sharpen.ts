/* Defizite aus den Tests (für die Jahresplanung) und auslaufende Schwerpunkte.
   1.99 (Friedrich, 22.12.2026, docs/UMBAU-2027.md I): Das Schwerpunkt-Konzept entfällt — kein automatischer Slot, keine Wahl,
   kein „Mehr vom Ordensziel“. Was früher ein Slot hielt, trägt der Sockel (cardiokeep, hardkeep, powerkeep, basekeep, skillkeep).
   Übergang: Eine Phase, die vor 1.99 begonnen hat, behält ihren von Hand gewählten Schwerpunkt bis zum Ende (`slotRuns`);
   gespeicherte Wahlen späterer Phasen werden ignoriert, nicht gelöscht. `applySlots` kann weg, sobald keine solche Phase mehr läuft. */
import { DOMAINS, SHARPEN } from "../data";
import type { AppState, Block, Focus, Goal, PlanBlock, SpeedDomain } from "../types";
import type { AxisId } from "./balance";
import { estimateRole } from "./duration";
import { blockFocus, dayRoleMap, rolesFor, placeOf } from "./plan";
import { WEEKDAYS } from "../types";
import { evaluateBlock } from "./norms";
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
const domainName = (id: string) => SHARPEN[id]?.name ?? DOMAINS.find((d) => d.id === id)?.name ?? id;

/** Anteil der geschätzten Wochenzeit, den beide Slots zusammen höchstens einnehmen dürfen */
export const SLOT_BUDGET = 0.25;

/** Orden mit Slots: mindestens 45 Min., keine wöchentlich wechselnden Orden */
export function slotEligible(f: Focus): boolean {
  return f.session_min >= 45 && !f.medley?.length;
}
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

export interface SlotPlan { domain: DomainId | null; source: "manual" | "none" }
export interface SlotsPlan { s1: SlotPlan; s2: SlotPlan }

/** Letzter Tag, an dem eine Phase begonnen haben darf, um ihren handgewählten Schwerpunkt zu behalten */
export const SLOTS_UNTIL = "2026-12-22";
export const slotRuns = (b: PlanBlock) => b.start <= SLOTS_UNTIL;

/** Handgewählte Schwerpunkte einer Phase, die vor 1.99 begonnen hat; sonst keine */
export function slotsFor(b: PlanBlock): SlotsPlan {
  const f = blockFocus(b);
  const pick = (d: string | undefined): SlotPlan => (f && slotRuns(b) && slotEligible(f) && d && d !== "off" && SHARPEN[d] ? { domain: d as DomainId, source: "manual" } : { domain: null, source: "none" });
  const s1 = pick(b.sharpen);
  return { s1, s2: s1.domain && b.sharpenS2 !== b.sharpen ? pick(b.sharpenS2) : { domain: null, source: "none" } };
}

/** Orden dieser Phase mit eingebauten Slots. Ändert nichts, wenn kein Slot aktiv ist.
    Slot 1 belegt seine Tage zuerst, Slot 2 füllt die übrigen (nie am selben Tag).
    Beide Slots zusammen dürfen SLOT_BUDGET der geschätzten Wochenzeit nicht übersteigen;
    sonst kürzt die Leiter erst die Tage von Slot 2, dann Slot 2 selbst, dann die Tage von Slot 1. */
export function applySlots(f: Focus, state: AppState, b: PlanBlock, week?: number): Focus {
  const original = slotsFor(b);
  if (!original.s1.domain) return f;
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

  if (!plan.s1.domain && !plan.s2.domain && !deepSkill && !activeAerob) return f;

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
  const slots = slotsFor(b);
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

/** Defizite als Gewichte für die Blockfolge: schwächster Bereich zählt am meisten */
export function deficitWeights(list: Deficit[]): { axis: AxisId; w: number }[] {
  const ws = [1, 0.7, 0.5, 0.35];
  const out = new Map<AxisId, number>();
  // Schätzungen zählen halb
  list.slice(0, ws.length).forEach((d, i) => out.set(DOMAIN_AXIS[d.id], Math.max(out.get(DOMAIN_AXIS[d.id]) ?? 0, ws[i] * (d.kind === "estimate" ? 0.5 : 1))));
  return [...out].map(([axis, w]) => ({ axis, w }));
}

export { domainName };
