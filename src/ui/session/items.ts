/* Inhalte einer Einheit sammeln (Übungen, Bestien, Module) und Bestien festhalten. */
import { dirtySkills, lastTech, regressDrill } from "../../engine/technique";
import { musclesOf } from "../../engine/volume";
import { callView, type CallView } from "../../engine/call";
import { speedCardView, type SpeedCardView } from "../../engine/speed";
import { EXERCISES } from "../../data";
import type { AppState, Beast, BeastClass, BeastRun, Block, Session, Slot, WeaponModule } from "../../types";
import { dayMods, withDay } from "../../engine/dayadj";
import { blockSeconds, estimateRole, timedBeast } from "../../engine/duration";
import { affectDowngrade, asWeaponBlock, CLASS_ORDER, beastById, beastFitsPlace, beastForDay, type BeastTarget, dayRoleMap, placeOf, type DrillView, finisherBlock, isAWeek, isRaised, isWeaponModule, moduleDrills, pickBeast, roleAt, setWeekBeastBlocks, shortDrills, shortSwordDrills, weekdayOf } from "../../engine/plan";
import { bodyweightOf, landFloor, loadedRange, loadPhase, vestKg, vestLanding } from "../../engine/progression";
import { loadScale } from "../../engine/loads";
import { specialMessDue } from "../../engine/messpunkte";
import { isKin, kinDue } from "../../engine/messkin";
import { isDeloaded } from "../../engine/deload";
import { available, guidedKeys, parseReps, type Resolved, resolveSlot, swapKey, toGuided } from "../../engine/resolve";
import { UNI_NOTE, uniFor } from "../../engine/unilateral";
import { focusForCached, guidedLevel } from "../../engine/weekplan";
import { boostOf, runSubOf, type SessionCtx, sessionId, skillSet } from "./ctx";
import { RFT_MAX_DAY, fixedRft, openSets, rftDay, rftFor, type Rft } from "../../engine/rft";
import { type CardioSub, SUB_EXERCISE } from "../../engine/cardio";
import { maxStar, practiceFor, practiceSlot, starLevels, starLine, starLog, weakestDims, type StarDim } from "../../engine/stars";

/* ---------- Slots dieser Einheit sammeln ---------- */
export interface Item { /** Bestie mit ruhiger Alternative (1.51): Block-Id, gewählt ja/nein, Name der Alternative */ alt?: { blockId: string; on: boolean; label: string }; call?: CallView; speed?: SpeedCardView; block: Block; resolved: Resolved[]; beast?: Beast | null; drills?: DrillView[]; /** Laufen in der Bestie ersetzt durch dieses Gerät */ cardio?: CardioSub; /** Waffenblock (Messer, Langschwert, Stab), der hier mangels Schwert und Stock ersetzt ist (die Vorschau zeigt ihn trotzdem) */ sword?: Extract<Block, { type: "module" }> & { module: WeaponModule }; /** „Mehr vom Ordensziel“: Überschrift der Karte */ fill?: string; /** Originale ohne verfügbare Kataloglösung (1.82): Karte entfällt, Name bleibt als Hinweis sichtbar */ dropped?: string[]; /** Bestie heute durch den Pulstest ersetzt (1.67) */ pulse?: boolean; /** Messpunkt an einer Sonderstelle (1.95): Test-Id; die Karte ersetzt den Block (Cooper) oder steht vor ihm (500 m Rudern) */ mess?: string; /** Der Messpunkt ersetzt den ersten Satz dieser Übung (1.97) */ messFor?: string; /** Er steht als einzelner Satz davor, die Übung bleibt vollständig (Kontrastpaar, 1.98) */ messFree?: boolean; /** Reps for Time (1.99): letztes Element des Tages */ rft?: Rft }

/** Stabiler Schlüssel einer Übungskarte (1.89, Reihenfolge per Ziehen): Slot-Ids, Bestien-Block, sonst Modul */
export function itemKey(it: Item, i: number): string {
  // Messpunkt zuerst: Er trägt den Block seiner Übung und hätte sonst deren Schlüssel
  if (it.mess) return `mess:${it.mess}`;
  const b = it.block;
  if (b.type === "single") return b.slot.id;
  if (b.type === "superset") return b.slots.map((x) => x.id).join("+");
  if (b.type === "contrast") return `${b.heavy.id}+${b.explosive.id}`;
  if (b.type === "beast") return `beast:${b.id}`;
  if (b.type === "module") return `mod:${b.module}:${b.variant ?? ""}:${i}`;
  return `i${i}`;
}

/** Skill-Karte des Ordens oder auslaufender Schwerpunkt (module/sharpen) */
export const isSlotBlock = (b: Block) => b.type === "module" && b.module === "sharpen";
/** Für heute gelöscht (1.67): Teile dieser Einheit, die heute nicht kommen */
export const dropsOf = (state: Pick<AppState, "dropToday">, sid: string): Set<string> => new Set(state.dropToday?.[sid] ?? []);
/** Tag ohne das heute Gelöschte (für Liste und Dauer) */
export function withoutDrops<R extends { blocks: Block[] }>(role: R, state: Pick<AppState, "dropToday">, sid: string): R {
  const d = dropsOf(state, sid);
  return d.has("slot") ? { ...role, blocks: role.blocks.filter((b) => !isSlotBlock(b)) } : role;
}
/** Für heute löschen bzw. alles Gelöschte des Tages zurückholen (1.67) */
export function dropToday(st: AppState, sid: string, part: string): AppState {
  return { ...st, dropToday: { ...(st.dropToday ?? {}), [sid]: [...new Set([...(st.dropToday?.[sid] ?? []), part])] } };
}
export const pulseKey = (sid: string, blockId: string) => `${sid}|${blockId}`;
/** Stelle der verwandten Übung in einer Karte (1.97): mindestens zwei Sätze; nie ein mechanischer Dropsatz (Kraftausdauer, 1.98); im Superset nie der letzte Teil (an ihm hängt die Pausenuhr) */
const kinIndex = (it: Item, test: string): number => it.mess ? -1 : it.resolved.findIndex((r, j) => r.kind === "strength" && r.sets >= 2 && !r.chain && isKin(test, r.name) && (it.block.type !== "superset" || j < it.resolved.length - 1));
/** Grundlageneinheit, die der Cooper-Test in der Messwoche ersetzen darf (1.95): Fahrtspiel des Cardio-Erhalts, ruhige Bestie, ruhiger oder langer Lauf */
export const isEnduranceUnit = (b: Block): boolean =>
  (b.type === "beast" && (!!b.cardioKeep || b.pace === "easy")) || (b.type === "module" && b.module === "run" && ["ruhig", "grundlage", "lang"].includes(b.variant));
/** Platz für den Ausdauer-Messpunkt ohne Grundlageneinheit (1.99, King, Conqueror, Gladiator): ein längerer Intervall- oder
    Laufblock. Der Test steht davor, der Block läuft halb. */
export const isEnduranceSpare = (b: Block): boolean =>
  b.type === "single" && ((b.slot.kind === "interval" && !!b.slot.interval && (b.slot.interval.rounds * (b.slot.interval.work + b.slot.interval.rest)) / 60 >= 10) || (b.slot.kind === "timer" && (b.slot.minutes ?? 0) >= 15));
const halfSpare = (b: Block): Block => (b.type !== "single" ? b : b.slot.kind === "timer" ? { ...b, slot: { ...b.slot, minutes: Math.max(5, Math.round((b.slot.minutes ?? 15) / 2 / 5) * 5), note: "Heute kürzer, der Test davor zählt mit." } }
  : { ...b, slot: { ...b.slot, interval: { ...b.slot.interval!, rounds: Math.max(2, Math.ceil(b.slot.interval!.rounds / 2)) }, name: b.slot.name, note: `Heute nur ${Math.max(2, Math.ceil(b.slot.interval!.rounds / 2))} Runden, der Test davor zählt mit.` } });
/** „Doch die Grundlage“ (1.95): abgewählter Cooper-Test für diesen Block und diese Einheit */
export const cooperKey = (sid: string, b: Block) => `${sid}|${b.type === "beast" ? b.id : b.type === "module" ? `run:${b.variant}` : b.type === "single" ? b.slot.id : "x"}|cooper`;

/** Isolationsübung (1.49): höchstens ein Muskel — wie halfOf in warmup.ts, nur andersherum */
export const isIsolation = (name: string) => Object.keys(musclesOf(name)).length < 2;

/** Slots des Blocks; Originale ohne verfügbare Kataloglösung entfallen und stehen sichtbar in `dropped` */
function slotsWithDrops(b: Block, ctx: SessionCtx): { resolved: Resolved[]; dropped?: string[] } {
  const dropped: string[] = [];
  const resolved = slotsOf(b, ctx, dropped);
  return dropped.length ? { resolved, dropped } : { resolved };
}

function slotsOf(b: Block, ctx: SessionCtx, dropped: string[] = []): Resolved[] {
  const r = (s: Parameters<typeof resolveSlot>[0]) => {
    if (s.gate_week && ctx.week < s.gate_week) return null;
    const res = resolveSlot(s, ctx.profile, ctx.reduced && (s.kind ?? "strength") !== "timer", ctx.state.swaps?.[swapKey(s.id, ctx.profile.id)], skillSet(ctx.state));
    // Kataloglücke sichtbar machen, aber niemals eine nicht verfügbare Übung als aktive Karte zeigen.
    if (!res) { if ((s.kind ?? "strength") === "strength") dropped.push(s.name); return null; }
    if (res.missingEquipment && (res.kind ?? "strength") === "strength" && isIsolation(res.name)) { dropped.push(res.name); return null; }
    if ("keep" in b && b.keep === "skill") return res;
    // Grenze erreicht: dieselbe Übung mit Zusatzlast
    return loadPhase(res, ctx.state.slots[res.key], ctx.profile);
  };
  switch (b.type) {
    case "single": return [r(b.slot)].filter(Boolean) as Resolved[];
    case "superset": return b.slots.map(r).filter(Boolean) as Resolved[];
    case "contrast": return [r(b.heavy), r(b.explosive)].filter(Boolean) as Resolved[];
    case "module": return isWeaponModule(b.module) && !ctx.profile.has.sword && b.fallback ? ([r(b.fallback)].filter(Boolean) as Resolved[]) : [];
    default: return [];
  }
}

/** Läuft in diesem Block gelaufen? */
export const isRunBlock = (b: Block) => b.type === "single" && !!EXERCISES[b.slot.name]?.run;

/** Alle Bestien einer Woche mit Ort, so wie die Einheiten sie zeigen (A/B-Wechsel, „kein Laufen“) */
setWeekBeastBlocks((state, pb, week) => {
  const f = focusForCached(state, pb, week);
  if (!f) return [];
  const ab = isAWeek(week) ? "A" : "B";
  return dayRoleMap(state, pb, f, week).flatMap((d) => {
    const pid = placeOf(state, pb.id, week, d.role, d.profileId);
    const p0 = state.equipment.find((e) => e.id === pid);
    if (!p0) return [];
    const profile = withDay(p0, dayMods(state, pb, week, d.role, d.day));
    const noRun = runSubOf(state, sessionId(pb.id, week, d.role)) === "beast";
    const ctx = { profile } as SessionCtx;
    return (f.roles[d.role] ? roleAt(f.roles[d.role], profile).blocks : [])
      .filter((b) => !b.rotation || b.rotation === ab)
      .map((b) => (noRun && isRunBlock(b) ? runToBeast(b, ctx) : finisherBlock(b, week) ?? b))
      .filter((b): b is Extract<Block, { type: "beast" }> => b.type === "beast" && !(b.alt && state.beastAlt?.[`${sessionId(pb.id, week, d.role)}|${b.id}`]))
      .map((b) => [b, profile] as BeastTarget);
  });
});

/** Laufen ersetzt durch ein Gerät: Dauerlauf gleiche Zeit im gleichen Tempo, Sprints als kurze Sprints auf dem Gerät (etwa 0,17 s pro Meter, mindestens 5 s) */
function runToDevice(b: Block, to: CardioSub): Block {
  if (b.type !== "single") return b;
  const s = b.slot;
  const note = s.kind === "timer" || s.kind === "interval" ? `Statt ${s.name}: gleiche Zeit, gleiches Tempo (Sprechtempo bleibt Sprechtempo).` : `Statt ${s.name}: kurze Sprints auf dem Gerät, volle Pause wie geplant.`;
  if (s.kind === "timer" || s.kind === "interval") return { ...b, slot: { ...s, name: SUB_EXERCISE[to], note } };
  const per = (m: number) => Math.max(5, Math.round(m * 0.17));
  const reps = (s.reps ?? "").replace(/(\d+)\s?m\b/g, (_x, m: string) => `${per(Number(m))} s`);
  return { ...b, slot: { ...s, name: SUB_EXERCISE[to], reps: /\bs\b/.test(reps) ? `${reps} Sprint` : "6 s Sprint", note } };
}

/** Kein Laufen möglich: Laufblock wird zur Bestie ähnlicher Dauer */
function runToBeast(b: Block, ctx: SessionCtx): Block {
  if (b.type !== "single") return b;
  const min = blockSeconds(b, ctx.profile) / 60;
  const cls: BeastClass = min <= 10.5 ? "plage" : min <= 17.5 ? "bestie" : min <= 25.5 ? "ungeheuer" : "uralte";
  return { type: "beast", id: `norun-${b.slot.id}`, classes: [cls], note: `Statt ${b.slot.name}.`, rotation: b.rotation };
}

export function collectItems(ctx: SessionCtx): Item[] {
  const sid0 = sessionId(ctx.block.id, ctx.week, ctx.roleKey);
  const role = withoutDrops(roleAt(ctx.focus.roles[ctx.roleKey], ctx.profile), ctx.state, sid0);
  const ab = isAWeek(ctx.week) ? "A" : "B";
  const sub = runSubOf(ctx.state, sessionId(ctx.block.id, ctx.week, ctx.roleKey));
  const noRun = sub === "beast";
  const cardio = sub && sub !== "beast" ? sub : undefined;
  const cur = ctx.state.sessions.find((s) => s.id === sessionId(ctx.block.id, ctx.week, ctx.roleKey));
  const done = cur?.done ? cur : undefined;
  // Angefangen oder erledigt: die Bestien bleiben, wie sie beim ersten Klick waren (nicht neu würfeln)
  const pinned = cur?.beastRuns;
  const beastItem = (b: Extract<Block, { type: "beast" }>): Item => {
    const r = pinned?.[b.id] ?? (done && !done.beastRuns && role.blocks.filter((x) => x.type === "beast").length === 1 ? { beast: done.beast, parts: done.beastParts } : undefined);
    const logged = r?.parts?.length ? r.parts.map((p) => p.id).join("+") : r?.beast?.id;
    const lb = logged ? beastById(logged) : null;
    // Festgehalten, aber noch ohne echte Zeit: passt sie nicht zu Leise, Kein Platz oder dem Equipment des Orts, wird neu gewählt
    if (lb && (done || hasTime(r) || (!isRaised(lb.id) && beastForDay(lb, ctx.profile) && beastFitsPlace(lb, ctx.profile)))) return { block: b, resolved: [], beast: lb };
    return { block: b, resolved: [], beast: pickBeast(b, { blockId: ctx.block.id, week: ctx.week, profile: ctx.profile, state: ctx.state, reduced: ctx.reduced, downgrade: !!ctx.focus.affect_rule && affectDowngrade(ctx.state), boost: boostOf(ctx) }) };
  };
  const otherItem = (b: Block): Item => {
    // Kensei-Speed-Pilot (1.83): Domäne und Fallback werden erst hier gegen das echte Tagesprofil aufgelöst.
    if (b.type === "module" && b.module === "sharpen" && b.variant === "speed" && b.speedDomain) {
      const speed = speedCardView(ctx.state, ctx.block, ctx.week, ctx.roleKey, b, ctx.profile, ctx.reduced || !!b.short);
      return { block: b, resolved: [], ...(speed ? { speed } : {}) };
    }
    // Schwerpunkt Skill (1.51): die schwächste(n) Dimension(en) auf den nächsten Stern hin, als echte Übung zum Loggen
    if (b.type === "module" && b.module === "sharpen" && b.variant === "skill") return skillItems(ctx, b, role.skillDims)[0] ?? { block: b, resolved: [] };
    if (b.type === "module" && b.module === "call") return { block: b, resolved: [], call: callView(b, ctx.state.user, ctx.week, ctx.profile, { deload: ctx.reduced }) ?? undefined };
    if (b.type === "module" && b.module !== "call" && (b.module === "flow" || b.module === "sharpen" || b.module === "run" || ctx.profile.has.sword)) {
      const full = moduleDrills(b.variant, ctx.state.user, ctx.week, b.module);
      // Kurztag: beim Schwert bleibt jede Übung, ein Satz weniger (der Ersatz-Flow ohne Schwert läuft in der Kurzfassung)
      const drills = b.short ? shortSwordDrills(full) : full;
      // Viel Energie: jede Schwertübung einen Satz mehr
      const boosted = isWeaponModule(b.module) && boostOf(ctx) ? drills.map((d) => ({ ...d, groups: d.groups.map((g) => ({ ...g, sets: g.sets + 1 })) })) : drills;
      // Technik (1.61): letztes Mal unsauber → diesmal etwas weniger, langsam und sauber
      return { block: b, resolved: [], drills: isWeaponModule(b.module) ? boosted.map((d) => (lastTech(ctx.state, `drill:${d.id}`, ctx.date) === "unsauber" ? regressDrill(d) : d)) : boosted };
    }
    if (b.type === "module" && b.fallbackFlow) {
      const flow: Block = { type: "module", module: "flow", variant: b.fallbackFlow, rotation: b.rotation };
      const full = moduleDrills(b.fallbackFlow, ctx.state.user, ctx.week, "flow");
      return { block: flow, resolved: [], drills: b.short ? shortDrills(full) : full, sword: asWeaponBlock(b) };
    }
    if (b.type === "module" && isWeaponModule(b.module)) return { block: b, resolved: slotsOf(b, ctx), sword: asWeaponBlock(b) };
    return { block: b, ...slotsWithDrops(b, ctx) };
  };
  const all: Item[] = role.blocks
    .filter((b) => !b.rotation || b.rotation === ab)
    .map((b) => (noRun && isRunBlock(b) ? runToBeast(b, ctx) : cardio && isRunBlock(b) ? runToDevice(b, cardio) : b))
    .map((b) => {
      // Finisher: passt eine Bestie aus dem Pool, kommt sie statt des Supersets (erledigte Einheit: so, wie sie war)
      const fb = finisherBlock(b, ctx.week);
      if (fb && (pinned ? pinned[fb.id] : !done)) {
        const it = beastItem(fb);
        if (it.beast) return cardio ? { ...it, cardio } : it;
      }
      if (b.type === "beast" && b.alt) {
        // Bestie oder ruhige Alternative (1.51): die Wahl steht auf der Karte
        const on = !!ctx.state.beastAlt?.[`${sessionId(ctx.block.id, ctx.week, ctx.roleKey)}|${b.id}`];
        const label = `${b.alt.minutes ?? ""} Min ${b.alt.name}`.trim();
        if (on) {
          const alt: Block = { type: "single", slot: b.alt, rotation: b.rotation };
          return { ...otherItem(cardio && isRunBlock(alt) ? runToDevice(alt, cardio) : alt), alt: { blockId: b.id, on, label } };
        }
        return { ...beastItem(b), ...(cardio ? { cardio } : {}), alt: { blockId: b.id, on, label } };
      }
      if (b.type === "beast" && ctx.state.beastMess?.[pulseKey(sid0, b.id)]) return { ...beastItem(b), pulse: true };
      // Skill-Karten (1.68): in Skill-Orden je Tages-Dimension eine eigene Karte, höchstens zwei
      if (b.type === "module" && b.module === "sharpen" && b.variant === "skill") { const xs = skillItems(ctx, b, role.skillDims); return xs.length ? xs : [{ block: b, resolved: [] }]; }
      return b.type === "beast" ? { ...beastItem(b), ...(cardio ? { cardio } : {}) } : otherItem(b);
    }).flat();
  // Feste Einheit (2.5): keine Messpunkte, kein Tausch, nichts dazu
  if (role.own) return all.filter((it) => it.resolved.length || it.beast !== undefined || it.drills || it.call);
  // Messpunkte an Sonderstellen (1.95): Cooper-Test statt einer Grundlageneinheit, 500 m Rudern vor der Bestie des Tages
  const coop = specialMessDue(ctx.state, ctx.profile, ctx.date, "endurance", { sid: sid0 });
  if (coop) {
    // Test plus Grundlage (1.96): der Messpunkt steht davor, die Grundlage wird kürzer, das Wochenvolumen bleibt
    // Ohne Grundlage in der ganzen Woche: der längste Intervall- oder Laufblock macht Platz (1.99)
    const open = (it: Item) => !ctx.state.beastMess?.[cooperKey(sid0, it.block)];
    const none = !dayRoleMap(ctx.state, ctx.block, ctx.focus, ctx.week).some((d) => ctx.focus.roles[d.role]?.blocks.some(isEnduranceUnit));
    const spare = none ? all.map((it, k) => ({ k, it })).filter(({ it }) => isEnduranceSpare(it.block) && open(it)).sort((a, b) => blockSeconds(b.it.block, ctx.profile) - blockSeconds(a.it.block, ctx.profile))[0]?.k ?? -1 : -1;
    const own = all.findIndex((it) => isEnduranceUnit(it.block) && open(it));
    const i = own >= 0 ? own : spare;
    if (i >= 0) {
      const b = all[i].block;
      const short: Block | null = b.type === "beast" ? { ...b, id: `${b.id}-test`, classes: ["bestie"], testShort: true, cardioKeep: b.cardioKeep ?? true }
        : b.type === "module" ? { ...b, short: true } : b.type === "single" ? halfSpare(b) : null;
      const rest = short ? (short.type === "beast" ? { ...beastItem(short), ...(cardio ? { cardio } : {}) } : otherItem(short)) : all[i];
      all.splice(i, 1, { block: b, resolved: [], mess: coop.id }, rest);
    }
  }
  const row = specialMessDue(ctx.state, ctx.profile, ctx.date, "beast", { sid: sid0 });
  if (row && ctx.state.messLater?.[row.id] !== ctx.date) {
    const i = all.findIndex((it) => it.block.type === "beast" && !it.block.cardioKeep && !it.pulse && !it.mess && it.beast);
    if (i >= 0) {
      // Teil der harten Einheit (1.99): Der Test zählt mit, die Bestie danach ist eine Klasse kürzer (eine Plage bleibt, wie sie ist)
      const b = all[i].block as Extract<Block, { type: "beast" }>;
      const lower = CLASS_ORDER[Math.max(0, Math.min(...(b.classes?.length ? b.classes : (["bestie"] as BeastClass[])).map((c) => CLASS_ORDER.indexOf(c))) - 1)];
      const long = (all[i].beast?.minutes ?? 0) > 10.5 && !b.pool?.length;
      const after = long ? { ...beastItem({ ...b, id: `${b.id}-row`, classes: [lower], hardKeep: true }), ...(cardio ? { cardio } : {}) } : all[i];
      all.splice(i, 1, { block: b, resolved: [], mess: row.id }, after.beast ? after : all[i]);
    }
  }
  // Erst geführt tauschen, dann Supersets prüfen (1.51.7): sonst landeten zwei Maschinen im Superset
  // Phase mit hoher Alltagslast: etwa die Hälfte aller Übungen geführt (schon geführte zählen mit), sofern das Profil Maschinen oder Kabel hat
  const guided = guidedLevel(ctx.state.sections, ctx.block, ctx.week);
  if (guided) {
    // Feste Regeln des Ordens (Slot.guided, 1.50) gehen vor: „never“ bleibt frei, „high“ wird immer geführt
    const flat = all.flatMap((it, g) => it.resolved.map((r, i) => ({ r, contrast: it.block.type === "contrast" && i === 0, group: it.block.type === "superset" ? g : undefined })))
      .filter((x) => !x.r.guideRule);
    const keys = guidedKeys(flat, ctx.profile, guided - 1);
    // Schwerer Teil eines Kontrastpaares (1.70): nur gegen eine schwer beladbare Variante, sonst frei
    for (const it of all) it.resolved = it.resolved.map((r, i) => (r.freeChosen || r.swapped || r.guideRule === "never" ? r : (r.guideRule === "high" || keys.has(r.key)) ? toGuided(r, ctx.profile, it.block.type === "contrast" && i === 0) ?? r : r));
  }
  // Nie zwei feste Geräte (Maschine, Kabel) im Superset, auch nicht nach Tausch oder Ortswechsel: dann nacheinander.
  // Ebenso, wenn nur ein Teil des Supersets mit Weste läuft.
  const station = (r: Resolved) => r.equip === "machine" || r.equip === "cable";
  const split = all.flatMap((it0): Item[] => {
    let it = it0;
    const b = it.block;
    // Weste (1.44/1.46): nie mitten im Superset an- oder ausziehen. Trägt nur ein Teil die Weste, bekommen die anderen
    // dieselbe Weste, wenn sie Zusatzlast vertragen (Wiederholungen dann ab 6, immer noch Muskelaufbau-Bereich);
    // sonst läuft das Superset nacheinander.
    if (b.type === "superset") it = { ...it, resolved: it.resolved.map((r) => ({ ...r, inSuperset: true })) };
    // Gehaltene Zusatzlast (Scheibe vor der Brust, 1.59.1) ist keine Weste: kein Grund, das Superset zu trennen
    let vest = it.resolved.filter((r) => r.equip === "plate" && !EXERCISES[r.name]?.held).length;
    // Gemeinsame Weste (1.52): Laufen alle Teile noch ohne Weste, kommt sie für alle, sobald jeder mit ihr auf seiner
    // Mindestzahl landet (Kraft 4, Hypertrophie 6, kleine Muskeln 8) — sonst für keinen. Gewicht aus der Ausrüstung.
    const bw = bodyweightOf(ctx.state);
    if (b.type === "superset" && !b.keep && vest === 0 && bw && loadScale(ctx.profile, "plate") && it.resolved.every((r) => r.kind === "strength" && EXERCISES[r.name]?.weighted && EXERCISES[r.name]?.equip === "bodyweight")) {
      const kg = vestKg(ctx.profile);
      const plan = it.resolved.map((r) => {
        const st = ctx.state.slots[r.key];
        const top = r.ladder ? r.ladder.length - 1 : 0;
        if (r.ladder && (st?.stage ?? 0) < top) return null;
        const name = r.ladder ? r.ladder[top] : r.name;
        const last = cur?.entries[r.key] ? null : Object.values(ctx.state.sessions.filter((s) => s.done).sort((a, c) => c.date.localeCompare(a.date)).find((s) => s.entries[r.key])?.entries[r.key]?.sets ?? []).map((x) => x.reps ?? 0);
        const reps = Math.max(st?.target ?? 0, last?.length ? Math.min(...last) : 0);
        const land = reps ? vestLanding(reps, bw, kg) : -1;
        return land >= landFloor(name, parseReps(r.reps).lo ?? 8) ? { name, land } : null;
      });
      if (plan.every(Boolean)) {
        it = { ...it, resolved: it.resolved.map((r, i) => ({ ...r, name: plan[i]!.name, equip: "plate" as const, loadable: true, prog: "double" as const, reps: r.ladder ? r.reps : loadedRange(plan[i]!.name), ladder: undefined, vestShared: { partner: it.resolved.filter((_, j) => j !== i).map((x) => x.name).join(", "), kg, reps: plan[i]!.land } })) };
        vest = it.resolved.length;
      }
    }
    if (b.type === "superset" && vest > 0 && vest < it.resolved.length) {
      const lead = it.resolved.find((r) => r.equip === "plate")!;
      const kg = cur?.entries[lead.key]?.sets.find((x) => x.weight != null)?.weight ?? ctx.state.slots[lead.key]?.weight ?? null;
      const canVest = (r: Resolved) => r.equip === "plate" || (!!EXERCISES[r.name]?.weighted && r.kind === "strength");
      if (it.resolved.every(canVest)) {
        it = { ...it, resolved: it.resolved.map((r) => r.equip === "plate" ? r : { ...r, equip: "plate", loadable: true, prog: "double", reps: "6-10", ladder: undefined, vestShared: { partner: lead.name, kg } }) };
        vest = it.resolved.length;
      }
    }
    // Selbst gekoppelt (1.59.1): die eigene Wahl gilt, auch mit Weste nur an einer Übung
    const vestSplit = b.type === "superset" && !b.own && vest > 0 && vest < it.resolved.length;
    if (!vestSplit && (b.type !== "superset" || (b.sameStation && it.resolved.every((r) => r.equip === "cable")) || it.resolved.filter(station).length < 2)) return [it];
    if (b.type !== "superset") return [it];
    // Nacheinander statt Superset (1.78): Die Superset-Erklärung der Verdichtung passte zum Paar, nicht zur Einzelliste — sie fällt weg
    return it.resolved.map((r, i) => {
      const s = b.slots.find((x) => x.id === r.slotId) ?? b.slots[i];
      const why = s.why?.filter((w) => !w.startsWith("Verdichtet: als Superset") && w !== "Als Superset gepaart, damit der Tag in seine Zeit passt.");
      return { block: { type: "single", slot: { ...s, ...(s.why ? { why } : {}), rest: b.rest ?? 60 } }, resolved: [r] };
    });
  });
  if (ctx.block.unilateral) unilateralize(split, ctx);
  // Testen, ohne zu testen (1.97): Der fällige Messpunkt ersetzt den ersten Satz einer verwandten Übung dieser Einheit.
  // Höchstens einer am Tag; nicht am Kurztag, in Entlastung oder bei −1 Satz.
  const at = done ? done.date : ctx.dayDate && ctx.dayDate > ctx.date ? ctx.dayDate : ctx.date;
  const mods = dayMods(ctx.state, ctx.block, ctx.week, ctx.roleKey, weekdayOf(at));
  if (!ctx.reduced && !mods.short && !mods.gentle && !isDeloaded(ctx.state, ctx.block, ctx.week)) for (const d of kinDue(ctx.state, ctx.profile, at, { sid: sid0 })) {
    // Steht die Testübung selbst im Plan, hat sie Vorrang vor einer verwandten
    const same = split.findIndex((it) => { const k = kinIndex(it, d.id); return k >= 0 && d.id === "t-broad" && it.resolved[k].name === "Broad Jump"; });
    const i = same >= 0 ? same : split.findIndex((it) => kinIndex(it, d.id) >= 0);
    if (i < 0) continue;
    const it = split[i], k = kinIndex(it, d.id), name = it.resolved[k].name;
    // Kontrastpaar (1.98, Friedrich): Das Paar bleibt vollständig, der Test ist ein einzelner loser Satz davor
    const free = it.block.type === "contrast";
    if (!free) split[i] = { ...it, resolved: it.resolved.map((r, j) => (j === k ? { ...r, sets: r.sets - 1 } : r)) };
    split.splice(i, 0, { block: it.block, resolved: [], mess: d.id, messFor: name, ...(free ? { messFree: true } : {}) });
    break;
  }
  // Reps for Time (1.99): offene Sätze der Woche, immer zuletzt. Angefangenes bleibt, wie es war.
  const rft = cur?.rft ?? (!done && !dropsOf(ctx.state, sid0).has("rft") && !ctx.reduced && !mods.short && !mods.gentle && !mods.skip && !isDeloaded(ctx.state, ctx.block, ctx.week) && !ctx.focus.medley
    // Festes Reps for Time im Orden (2.1) ersetzt das automatische der Woche
    ? Object.values(ctx.focus.roles).some((r) => r.rft) ? (role.rft && !timedBeast(role) ? fixedRft(ctx.state, role.rft, ctx.profile, at, openSets(ctx.state, ctx.block, ctx.week, ctx.roleKey, at)) : null) : !(ctx.dayDate && ctx.dayDate > ctx.date)
    && rftDay(ctx.state, ctx.block, ctx.week, (r, day) => { const m = dayMods(ctx.state, ctx.block, ctx.week, r, day); return m.short || m.gentle || m.skip || !!ctx.focus.roles[r]?.own; }) === ctx.roleKey
    && estimateRole(role, ctx.profile, ctx.state.user, ctx.week).total <= RFT_MAX_DAY ? rftFor(ctx.state, ctx.block, ctx.week, ctx.roleKey, ctx.profile, at) : null : null);
  if (rft) split.push({ block: { type: "single", slot: { id: "rft", name: rft.name } as Slot, keep: "rft" }, resolved: [], rft });
  const items: Item[] = split.filter((it) => it.rft || it.resolved.length || it.beast !== undefined || it.drills || it.sword || it.call || it.speed || it.dropped?.length || it.mess);
  return items;
}

/** Seiten ausgleichen (1.51): je Körperhälfte die erste beidseitige Nebenübung mit einseitiger Variante tauschen,
    sofern die Variante am Ort geht. Hauptübungen, Kontrastpaare und selbst getauschte Übungen bleiben. */
function unilateralize(items: Item[], ctx: SessionCtx) {
  const used = new Set<string>();
  for (const it of items) {
    const b = it.block;
    if (b.type !== "single" && b.type !== "superset") continue;
    const slots = b.type === "single" ? [b.slot] : b.slots;
    it.resolved = it.resolved.map((r) => {
      const slot = slots.find((x) => x.id === r.slotId);
      const u = uniFor(r.name);
      if (!slot || slot.core || r.swapped || r.freeChosen || !u || used.has(u.half) || !EXERCISES[u.name] || !available(u.name, ctx.profile)) return r;
      const bw = EXERCISES[u.name].equip === "bodyweight";
      const res = resolveSlot({ ...slot, name: u.name, home: undefined, reise: undefined, ...(bw ? { prog: "reps", reps: slot.reps && /AMRAP/.test(slot.reps) ? slot.reps : "8-15" } : {}) } as Slot, ctx.profile, ctx.reduced, undefined, skillSet(ctx.state));
      if (!res) return r;
      used.add(u.half);
      return { ...(loadPhase(res, ctx.state.slots[res.key], ctx.profile)), freeChosen: true, note: [UNI_NOTE, slot.note].filter(Boolean).join(" ") };
    });
  }
}

/** Gezeigte Bestien festhalten, sobald die Einheit angefangen ist: spätere Änderungen am Zustand würfeln sie nicht neu */
export function runFor(beast: Beast): BeastRun {
  return beast.parts ? { parts: beast.parts.map((p) => ({ id: p.id, seconds: null })) } : { beast: { id: beast.id, seconds: null } };
}
/** Bewusste Anpassung (Ort, −1 Satz, viel Energie, kein Laufen): festgehaltene Bestien ohne Zeit freigeben, damit sie neu passen */
/** Echte Zeit eingetragen (0 Sekunden zählt nicht) */
export const hasTime = (r?: BeastRun) => !!r && ((r.beast?.seconds ?? 0) > 0 || !!r.parts?.some((p) => (p.seconds ?? 0) > 0));
export function unpinBeasts(st: AppState, match: (s: Session) => boolean): AppState {
  const timed = hasTime;
  return {
    ...st,
    sessions: st.sessions.map((s) => {
      if (s.done || !s.beastRuns || !match(s)) return s;
      const runs = Object.fromEntries(Object.entries(s.beastRuns).filter(([, r]) => timed(r)));
      return { ...s, beastRuns: runs };
    }),
  };
}
export function pinBeasts(s: Session, items: Item[]): Session {
  if (s.done || (s.beast !== undefined || s.beastParts?.length) && !s.beastRuns) return s;
  // Fehlt der Eintrag oder zeigt die Einheit inzwischen eine andere Bestie (alter Eintrag ohne Zeit), gilt die gezeigte
  const shownId = (r: BeastRun) => (r.parts?.length ? r.parts.map((p) => p.id).join("+") : r.beast?.id);
  const missing = items.flatMap((it) => {
    if (!it.beast || it.block.type !== "beast" || it.pulse) return [];
    const r = s.beastRuns?.[it.block.id];
    return !r || (!hasTime(r) && shownId(r) !== shownId(runFor(it.beast))) ? [{ id: it.block.id, beast: it.beast }] : [];
  });
  if (!missing.length) return s;
  const runs = { ...(s.beastRuns ?? {}) };
  for (const m of missing) runs[m.id] = runFor(m.beast);
  return { ...s, beastRuns: runs };
}

/** Schwerpunkt Skill (1.51): Übung(en) für den nächsten Stern der schwächsten Dimension; bei Gleichstand zwei im Wechsel.
    Skill-Orden (1.68): Der Tag nennt seine Dimensionen (`role.skillDims`, höchstens zwei) — je Dimension eine eigene Karte;
    eine Dimension mit allen Sternen fällt weg. Tage ohne Angabe üben wie bisher die schwächste. */
function skillItems(ctx: SessionCtx, b: Block, dayDims?: StarDim[]): Item[] {
  // Eingefroren (1.51.3): Was in dieser Einheit geloggt wird, zählt erst ab der nächsten — die Karte springt nicht um
  const sid = sessionId(ctx.block.id, ctx.week, ctx.roleKey);
  const log = starLog(ctx.state, sid);
  const ticks = new Set(ctx.state.user.skills ?? []);
  const lv = starLevels(ctx.state, sid);
  const dirty = dirtySkills(ctx.state, ctx.date);
  const short = b.type === "module" && b.short;
  const deep = b.type === "module" && b.deep;
  const pick = (d: StarDim) => {
    const x = practiceFor(d, lv[d], ctx.profile, log, ticks, dirty);
    const sl = practiceSlot(d, lv[d], ctx.profile, ctx.roleKey, log, ticks, dirty);
    // Kurz (1.51.7): ein Satz statt zwei. Manuell vertieft (1.82): drei statt zwei, kein Zusatzblock.
    return x && sl ? { d, x, s: short ? { ...sl, sets: 1 } : deep ? { ...sl, sets: 3 } : sl } : null;
  };
  const title = (ps: { d: StarDim; x: NonNullable<ReturnType<typeof practiceFor>> }[]) => `Skill · ${ps.map(({ d, x }) => `${starLine(d, lv[d])} → ${x.crit.name}`).join(" · ")}`;
  const day = (dayDims ?? []).filter((d) => lv[d] < maxStar(d)).slice(0, 2);
  if (day.length) {
    return day.map(pick).filter((p): p is NonNullable<ReturnType<typeof pick>> => !!p).flatMap((p) => {
      const r = resolveSlot(p.s, ctx.profile, false);
      return r ? [{ block: { type: "single", slot: p.s } as Block, resolved: [r], fill: title([p]) }] : [];
    });
  }
  const weak = weakestDims(lv, ctx.week);
  const dims = weak.length > 1 && lv[weak[0]] === lv[weak[1]] ? weak.slice(0, 2) : weak.slice(0, 1);
  const picks = dims.map(pick).filter((p): p is NonNullable<ReturnType<typeof pick>> => !!p);
  if (!picks.length) return [];
  const resolved = picks.map((x) => resolveSlot(x.s, ctx.profile, false)).filter((r): r is Resolved => !!r);
  const block: Block = picks.length > 1 ? { type: "superset", rest: 120, slots: picks.map((x) => x.s) } : { type: "single", slot: picks[0].s };
  return [{ block, resolved, fill: title(picks) }];
}
