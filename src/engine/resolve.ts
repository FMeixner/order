/* Wählt für einen Slot die konkrete Übung passend zum Equipment-Profil des Tages. */
import { EXERCISES, GUIDED, GUIDED_HEAVY, SWAP_GROUPS } from "../data";
import type { Choice, Equip, EquipmentProfile, Finish, Prog, Slot, SlotKind, Tier } from "../types";
import { hasBands } from "../types";
import { isLoadable, loadScale, kbPairs } from "./loads";
import { alsoOf, memberOf, poolOf, POOLS, rankedOf } from "./pools";
import { ladderStart, regressions, skillOk, type SkillSet } from "./skills";

export interface Resolved {
  slotId: string;
  key: string; // slotId|Name: daran hängt die Historie
  name: string;
  /** Welche Variante des Slots gewählt wurde (Hauptübung = gym) */
  tier: Tier;
  equip: Equip;
  sets: number;
  reps: string;
  prog: Prog;
  kind: SlotKind;
  hold?: number;
  minutes?: number;
  max?: number;
  step: number;
  interval?: { work: number; rest: number; rounds: number };
  ladder?: string[];
  rest: number;
  note?: string;
  /** Satzende am letzten Satz (Myo-Reps, Drop-Set, mechanischer Drop), nur wenn es zur aufgelösten Übung passt */
  finish?: Finish;
  /** Cluster-Satz: Portionen mit kurzer Pause (nur an der Hauptübung des Slots) */
  cluster?: { size: number; rest: number };
  /** Mechanischer Dropsatz (1.69): Kette je Satz */
  chain?: string[];
  proposal?: boolean;
  missingEquipment: boolean;
  /** Über eine instead-Kette ersetzt; Original und Notfallcharakter bleiben sichtbar */
  replaced?: boolean;
  emergency?: boolean;
  activation?: boolean;
  /** Notfallziele dieses Slots, die nicht als gleichwertige manuelle Swaps erscheinen */
  emergencyAlts?: string[];
  amrapSeconds?: number;
  checkpoint?: string;
  loadable: boolean;
  /** Keine Steigerung durch die App (2.5) */
  steady?: boolean;
  /** Weste im Superset (1.46): dieselbe Weste wie der Partner (dessen Gewicht), Wiederholungen ab 6 */
  vestShared?: { partner: string; kg: number | null; reps?: number };
  /** AMRAP nur zum Einmessen (1.52) */
  calibrate?: boolean;
  /** Teil eines Supersets (1.52): Westen-Entscheidung trifft das Superset gemeinsam */
  inSuperset?: boolean;
  /** Geführte Variante statt freier Übung (Phase mit hoher Last) */
  guided?: boolean;
  /** Vom Nutzer getauschte Übung */
  swapped?: boolean;
  /** Bewusst die freie Originalübung gewählt (1.50): bleibt frei, auch wenn der Tag geführte Varianten bekommt */
  freeChosen?: boolean;
  /** Feste Regel des Ordens für hohe Last (Slot.guided) */
  guideRule?: "never" | "high";
  /** Anpassungen durch die App, für die Details */
  why?: string[];
  /** Pool-Stelle (2.0): Aufgabe, aus der die Übung gewählt ist */
  pool?: string;
  /** Übung, die ohne Tausch dran wäre */
  original: string;
  /** Übungen, die im Slot selbst stehen (Studio, Zuhause, Unterwegs, Leiter) */
  alts: string[];
  /** Gewählter Tausch, der mit diesem Profil nicht machbar ist */
  swapUnavailable?: string;
  /** Leichtere Übung, weil der Skill fehlt: ursprünglicher Name */
  regressedFrom?: string;
  /** Startstufe der Leiter nach Skillcheck */
  ladderStart?: number;
  /** Faktor je Leiterstufe (1.87): ≠ 1, wo die Stufe am Ort durch eine leichtere Übung mit mehr Wiederholungen ersetzt ist */
  ladderScale?: number[];
}

/** Schlüssel für einen Tausch: gilt je Slot und Ort (Equipment-Profil) */
export const swapKey = (slotId: string, profileId: string) => `${slotId}:${profileId}`;

/** Reihenfolge der Varianten eines Slots: Hauptübung des Ordens, dann die Varianten mit weniger Equipment.
    Der Ort hat keine Kategorie; es zählt nur, was dort verfügbar ist. */
const VARIANT_ORDER: Tier[] = ["gym", "home", "reise"];

function choiceFor(slot: Slot, tier: Tier): Choice | null | undefined {
  const own: Choice = slot.load ? { name: slot.name, load: slot.load } : { name: slot.name };
  if (tier === "gym") return own;
  const v = tier === "home" ? slot.home : slot.reise;
  if (v === null) return null;
  if (v === undefined) {
    if (tier === "reise") return slot.home === undefined ? own : choiceFor(slot, "home");
    return own;
  }
  return typeof v === "string" ? { name: v } : v;
}

export function equipOf(name: string): Equip {
  return EXERCISES[name]?.equip ?? "bodyweight";
}

/** Satzende nur, wo es passt: Myo-Reps an Kraftübungen; Drop-Set braucht Gewicht in Stufen;
    mechanischer Drop nur, wenn die Übung in der Kette steht (dann ab ihr weiter) */
function finishFor(slot: Slot, name: string, kind: SlotKind, loadable: boolean, equip: Equip): Finish | undefined {
  const f = slot.finish;
  if (!f || kind !== "strength") return undefined;
  if (f.kind === "drop") return loadable && ["dumbbell", "kettlebell", "machine", "smith", "cable", "barbell"].includes(equip) ? f : undefined;
  if (f.kind === "mech") {
    const i = (f.chain ?? []).indexOf(name);
    return i >= 0 && i < (f.chain ?? []).length - 1 ? { kind: "mech", chain: f.chain!.slice(i) } : undefined;
  }
  return f;
}

/** Ist die Übung mit diesem Profil (und, wenn angegeben, diesen Skills) machbar? */
export function available(name: string, p: EquipmentProfile, skills?: SkillSet): boolean {
  if (!skillOk(name, skills)) return false;
  const ex = EXERCISES[name];
  if (!ex) return true;
  const e = ex.equip;
  if (e === "band" && !hasBands(p)) return false;
  if (isLoadable(e) && e !== "vest" && !loadScale(p, e)) return false;
  // Kurzhantel-Übungen brauchen Kurzhanteln (1.83.2): Eine Kettlebell ersetzt kein Kurzhantelpaar
  // (kein „DB Romanian Deadlift · 16 kg“ mit einer einzelnen 16er-Kettlebell). Umgekehrt bleibt eine
  // Kurzhantel als Kettlebell-Ersatz erlaubt (Swing, Goblet, Halo gehen mit einer Kurzhantel).
  if (e === "dumbbell" && !p.dumbbells.length) return false;
  // Ersatzleiter Freigewicht (1.84): Hat die Kettlebell-Übung einen eigenen DB-Zwilling im Katalog,
  // läuft sie ohne Kettlebell unter diesem Namen (Nomenklatur bleibt ehrlich), nicht als „KB …“ mit Kurzhantel.
  if (e === "kettlebell" && !p.kettlebells.length && twinOf(name)) return false;
  for (const n of ex.needs ?? []) {
    if (n === "bar" && !p.has.bar) return false;
    if (n === "rings" && !p.has.rings) return false;
    // Fähigkeiten (1.60): Schlinge = TRX oder Ringe (dieselben Übungen), Hängen = Stange oder hohe Ringe
    if (n === "sling" && !p.has.trx && !p.has.rings) return false;
    if (n === "hang" && !p.has.bar && !p.has.rings) return false;
    // Tiefe Stange (1.67): Multipresse oder Langhantel im Rack, für Inverted Rows
    if (n === "lowbar" && !(p.has.smith ?? p.has.machines) && !p.barbell) return false;
    if (n === "bench" && !p.has.bench) return false;
    if (n === "rower" && !p.has.rower) return false;
    if (n === "bike" && !p.has.bike) return false;
    if (n === "medball" && !p.has.medball) return false;
    if (n === "box" && !p.has.box) return false;
    // Kettlebell-Paar (1.91): ein Gewicht zweimal in der Liste
    if (n === "kbpair" && !kbPairs(p).length) return false;
    // Freie Wand (1.87): Handstand an der Wand; fehlt die Angabe, ist eine da
    if (n === "wall" && p.has.wall === false) return false;
    if (n === "dip" && !p.has.dip) return false;
    if (n === "wheel" && !p.has.wheel) return false;
    // Gerät im Studio (z. B. 45°-Bank / Roman Chair): da, wo Maschinen stehen
    if (n === "machines" && !p.has.machines) return false;
    if (n === "sword" && !p.has.sword) return false;
    // Springseil: fehlt der Eintrag im Profil, gilt es als vorhanden
    if (n === "rope" && p.has.rope === false) return false;
    // Gewichtsplatten (1.51.16): eigene Platten am Ort oder Langhantel-Scheiben
    if (n === "plates" && !p.plates?.length && !p.barbell) return false;
    // Defizit: Liegestützgriffe, Yoga-Blöcke, Ringe oder Kurzhanteln als Griffe
    if (n === "deficit" && !p.has.handles && !p.has.rings && !p.dumbbells.length) return false;
  }
  // Tagesanpassung: Leise und Kein Platz
  if (p.quiet && ex.loud) return false;
  if (p.tight && ex.space) return false;
  return true;
}

/** Zusatzlast (Gürtel mit Scheiben oder Weste): nur mit Platten, Langhantelscheiben oder Weste am Ort */
function loadOk(c: Choice, p: EquipmentProfile): boolean {
  return c.load !== "plate" || !!p.barbell || !!p.plates?.length || p.vest.length > 0;
}

/** Gleiche Übung mit dem anderen Freigewicht: „KB Goblet Squat“ ↔ „DB Goblet Squat“ (nur, wenn im Katalog) */
export function twinOf(name: string): string | null {
  const t = name.startsWith("KB ") ? `DB ${name.slice(3)}` : name.startsWith("DB ") ? `KB ${name.slice(3)}` : null;
  return t && EXERCISES[t] ? t : null;
}

/** Ersatz einer Übung, die am Ort nicht geht (Feld „instead“ in exercises.json).
    Erst alle direkt verfügbaren Einträge in Kurationsreihenfolge, danach die rekursiven Ketten.
    So bleibt eine verfügbare Bandvariante vor der Bodyweight-Notfalllösung; Zyklen brechen sicher ab. */
export function insteadOf(name: string, p: EquipmentProfile, skills?: SkillSet, seen: ReadonlySet<string> = new Set()): Choice | null {
  if (available(name, p, skills) || seen.has(name)) return null;
  const path = new Set(seen);
  path.add(name);
  // Zwilling zuerst (1.83.2): „KB X“ ↔ „DB X“, wenn es die Übung im Katalog gibt und sie am Ort geht.
  const twin = twinOf(name);
  if (twin && !path.has(twin) && available(twin, p, skills)) return { name: twin };
  const alts = EXERCISES[name]?.instead ?? [];
  const ordered = [...alts.filter((x) => !x.emergency), ...alts.filter((x) => x.emergency)];
  // Direkte Ersatzübungen haben Vorrang vor rekursiven Umwegen; innerhalb dieser Ebene kommt der Notfall zuletzt.
  for (const alt of ordered) if (available(alt.name, p, skills)) return alt;
  for (const alt of ordered) {
    const deep = insteadOf(alt.name, p, skills, path);
    if (!deep) continue;
    const sets = (alt.sets ?? 0) + (deep.sets ?? 0);
    return {
      ...alt, ...deep,
      sets: sets || undefined,
      reps: deep.reps ?? alt.reps,
      emergency: deep.emergency ?? alt.emergency,
      activation: deep.activation ?? alt.activation,
    };
  }
  return null;
}

function slotNames(slot: Slot): string[] {
  const n = (v: Slot["home"]) => (v == null ? null : typeof v === "string" ? v : v.name);
  return [slot.name, n(slot.home), n(slot.reise), ...(slot.ladder ?? [])].filter((x): x is string => !!x);
}

/** Übung aus dem Pool an der Stelle: Dosis bleibt, nur die Form folgt der Übung (je Seite, Halten, Meter, Leiter) */
function memberSlot(slot: Slot, name: string): Slot {
  const m = memberOf(slot.pool!, name);
  const f = m?.form ?? {};
  const hold = f.kind === "hold";
  let reps = f.reps ?? (slot.kind === "hold" ? "8-15" : slot.reps ?? "8-12");
  if (!f.reps && !hold) {
    const side = /\/Seite$/.test(reps);
    if (m && !m.bilateral && !side && /^[\d\s–-]+$/.test(reps)) reps += "/Seite";
    if (m?.bilateral && side) reps = reps.replace(/\/Seite$/, "");
  }
  const load = isLoadable(equipOf(name));
  const prog: Prog = f.prog ?? (slot.prog === "none" ? "none" : m?.ladder ? "ladder" : load ? "double" : "reps");
  return {
    id: slot.id, name: m?.ladder?.[0] ?? name, core: slot.core, guided: slot.guided, sets: slot.sets, rest: slot.rest, rotation: slot.rotation, gate_week: slot.gate_week, finish: slot.finish, why: slot.why,
    ...(hold ? { kind: "hold" as const, hold: f.hold, max: (f.hold ?? 30) + 30, step: 5 } : { reps }), prog, ...(m?.ladder && prog === "ladder" ? { ladder: m.ladder } : {}),
  };
}
/** Pool-Stelle (2.0): die Rangliste der Phase durchgehen, das erste Mitglied zählt, das am Ort geht. Danach die alte Ersatzleiter. */
function resolvePool(slot: Slot, p: EquipmentProfile, reduced: boolean, skills?: SkillSet): Resolved | null {
  const names = POOLS[slot.pool!].name;
  const own = resolveBase(slot, p, reduced, skills, true), curated = own ?? resolveBase(slot, p, reduced, skills);
  for (const name of rankedOf(slot)) {
    // Die Übung des Ordens steht für ihre ganze kuratierte Ersatzkette (etwa Ring Row → Band Row); der Notfall kommt nach dem Pool
    if (name === slot.name) { const r = own ?? (curated && !curated.emergency ? curated : null); if (r) return { ...r, pool: slot.pool }; continue; }
    const s = memberSlot(slot, name);
    if (!available(s.name, p, skills)) continue;
    const r = resolveBase(s, p, reduced, skills, true);
    if (!r) continue;
    // Dieselbe Übung wie im Notfall: Der Hinweis „aktiviert nur“ bleibt
    if (!own && curated?.name === r.name) return { ...curated, pool: slot.pool };
    const why = own ? `Aus dem Pool „${names}“: ${own.name} lief zuletzt oft, darum ist diesmal eine andere Übung dran.` : `Aus dem Pool „${names}“: ${slot.name} geht hier nicht, das ist die nächste passende Übung.`;
    return { ...r, pool: slot.pool, why: [...(r.why ?? []), why], alts: [...new Set([...slotNames(slot), ...r.alts])] };
  }
  return curated && { ...curated, pool: slot.pool };
}

export function resolveSlot(slot: Slot, p: EquipmentProfile, reduced = false, swap?: string, skills?: SkillSet): Resolved | null {
  let base = slot.pool && POOLS[slot.pool] ? resolvePool(slot, p, reduced, skills) : resolveBase(slot, p, reduced, skills);
  let synthetic = false;
  // Ein verfügbarer manueller Tausch darf auch eine sonst unauflösbare Katalogstelle retten.
  if (!base && swap && available(swap, p, skills)) {
    base = resolveBase({ ...slot, name: swap, home: null, reise: null, ladder: undefined, chain: undefined, finish: undefined, checkpoint: undefined, amrapSeconds: undefined }, p, reduced, skills);
    synthetic = !!base;
  }
  if (!base || !swap) return base;
  if (!synthetic && swap === base.name) return { ...base, freeChosen: true };
  if (!available(swap, p, skills)) return { ...base, swapUnavailable: swap };
  const equip = equipOf(swap);
  let prog: Prog = base.prog;
  if (prog === "ladder") prog = base.kind === "hold" ? "hold" : "reps";
  if (isLoadable(equip) && (prog === "reps" || prog === "none") && base.kind === "strength" && slot.prog !== "none") prog = "double";
  if ((prog === "double" || prog === "weight" || prog === "topset") && !isLoadable(equip)) prog = "reps";
  const loadable = isLoadable(equip) && (prog === "double" || prog === "weight" || prog === "topset");
  return {
    ...base,
    key: `${slot.id}|${swap}`,
    name: swap,
    equip,
    prog,
    loadable,
    ladder: undefined,
    ladderStart: undefined,
    missingEquipment: false,
    swapped: true,
    replaced: false,
    emergency: false,
    activation: false,
    finish: undefined,
    cluster: undefined,
    chain: undefined,
    amrapSeconds: undefined,
    checkpoint: undefined,
    note: base.amrapSeconds ? undefined : base.note,
    original: synthetic ? slot.name : base.original,
    alts: slotNames(slot),
  };
}

const emergencyMemo = new Map<string, string[]>();
/** Notfallnamen einer Übung (Katalog ist fest, daher gemerkt) */
function collectEmergencyNames(name: string, out: Set<string>): void {
  let hit = emergencyMemo.get(name);
  if (!hit) { const x = new Set<string>(); walkEmergency(name, x); emergencyMemo.set(name, (hit = [...x])); }
  for (const n of hit) out.add(n);
}
function walkEmergency(name: string, out: Set<string>, seen: Set<string> = new Set()): void {
  if (seen.has(name)) return;
  seen.add(name);
  for (const alt of EXERCISES[name]?.instead ?? []) {
    if (alt.emergency) out.add(alt.name);
    walkEmergency(alt.name, out, seen);
  }
}

/** `strict`: nur die Übungen der Stelle selbst, ohne Ersatzketten aus dem Katalog */
function resolveBase(slot: Slot, p: EquipmentProfile, reduced: boolean, skills?: SkillSet, strict = false): Resolved | null {
  let chosen: { c: Choice; tier: Tier; original: string; replaced: boolean; twin?: boolean } | null = null;
  let regressedFrom: string | undefined;
  const cands = VARIANT_ORDER.map((t) => ({ t, c: choiceFor(slot, t) })).filter((x): x is { t: Tier; c: Choice } => !!x.c);
  const emergencyAlts = new Set<string>();
  for (const { c } of cands) {
    if (c.emergency) emergencyAlts.add(c.name);
    collectEmergencyNames(c.name, emergencyAlts);
  }
  for (const name of slot.ladder ?? []) collectEmergencyNames(name, emergencyAlts);

  // Feste Einheit (2.5): genau diese Übung, auch wenn der Ort sie nicht kennt
  if (slot.fixed) { reduced = false; chosen = { c: { name: slot.name }, tier: "gym", original: slot.name, replaced: false }; }

  // Erster Durchgang: Varianten des Ordens, die am Ort gehen (Hauptübung zuerst).
  if (!chosen) for (const { t, c } of cands) {
    // Als Notfall markierte Ordensvarianten sind der letzte kuratierte Ausweg, nicht der erste Reise-Fallback.
    if (c.emergency) continue;
    const ladderHere = !!slot.ladder && (t === "gym" || c.name === slot.name);
    if (!skillOk(c.name, skills) && !ladderHere) {
      // Skill fehlt: erst eine leichtere Variante derselben Übung, dann die nächste Alternative des Slots.
      const easier = regressions(c.name).find((n) => available(n, p, skills));
      if (easier) { chosen = { c: { ...c, name: easier, load: undefined }, tier: t, original: c.name, replaced: false }; regressedFrom = c.name; break; }
      continue;
    }
    if (!available(c.name, p)) {
      // Ersatzleiter Freigewicht (1.84): erst dieselbe Übung mit dem anderen Freigewicht (KB → DB),
      // dann die Ordensvarianten mit weniger Equipment.
      const t2 = twinOf(c.name);
      if (t2 && available(t2, p, skills)) { chosen = { c: { ...c, name: t2, load: undefined }, tier: t, original: c.name, replaced: false, twin: true }; break; }
      continue;
    }
    if (loadOk(c, p)) { chosen = { c, tier: t, original: c.name, replaced: false }; break; }
    // Zusatzlast fehlt: dieselbe Übung ohne Last, außer der Orden hat dafür eine eigene Variante.
    if (!cands.some((x) => x.c !== c && x.c.name === c.name && loadOk(x.c, p))) { chosen = { c: { ...c, load: undefined }, tier: t, original: c.name, replaced: false }; break; }
  }

  if (!chosen && strict) return null;

  // Zweiter Durchgang: verfügbare direkte und rekursive Ersatzaktionen aus der Bibliothek. Direkte Katalog-Notfälle
  // bleiben vor rekursiven Umwegen; die Variante mit dem wenigsten Equipment kommt zuerst.
  if (!chosen) for (const { t, c } of [...cands].reverse()) {
    if (c.emergency) continue;
    // Fehlt der Skill und ist keine Regression verfügbar, darf die Katalogkette trotzdem einen verfügbaren
    // aktivierenden Notfall finden (etwa Y-T-W statt Pull-Up). insteadOf prüft Skill und Equipment je Alternative.
    const alt = insteadOf(c.name, p, skills);
    if (!alt) continue;
    const sets = (c.sets ?? slot.sets ?? 1) + (alt.sets ?? 0);
    chosen = {
      c: {
        ...c, ...alt,
        name: alt.name,
        load: undefined,
        sets,
        reps: alt.reps ?? c.reps ?? slot.reps,
        emergency: alt.emergency ?? c.emergency,
        activation: alt.activation ?? c.activation,
      },
      tier: t,
      original: slot.name,
      replaced: true,
    };
    break;
  }
  // Dritter Durchgang: erst jetzt ausdrücklich als Notfall markierte Ordensvarianten. Sie bleiben als Ersatz
  // zum eigentlichen Slot sichtbar und verlieren dadurch auch Timer, Notiz und Checkpoint des Originals.
  if (!chosen) for (const { t, c } of [...cands].reverse()) {
    if (!c.emergency) continue;
    if (!skillOk(c.name, skills) && !(slot.ladder && (t === "gym" || c.name === slot.name))) continue;
    const direct = available(c.name, p, skills);
    const alt = direct ? null : insteadOf(c.name, p, skills);
    if (!direct && !alt) continue;
    const choice: Choice = direct ? { ...c, load: loadOk(c, p) ? c.load : undefined, emergency: true } : {
      ...c, ...alt!, name: alt!.name, load: undefined,
      sets: (c.sets ?? slot.sets ?? 1) + (alt!.sets ?? 0),
      reps: alt!.reps ?? c.reps ?? slot.reps,
      emergency: true,
      activation: alt!.activation ?? c.activation,
    };
    chosen = { c: choice, tier: t, original: slot.name, replaced: true };
    break;
  }
  // Neue Invariante: keine nicht verfügbare aktive Karte und kein stiller Fallback auf das Ausgangsprofil.
  if (!chosen) return null;
  const pick = chosen;
  const c = pick.c;
  const equip: Equip = c.load === "plate" ? "plate" : equipOf(c.name);
  const kind: SlotKind = c.kind ?? slot.kind ?? "strength";
  let prog: Prog = c.prog ?? slot.prog ?? "none";
  if (c.load === "plate" && (prog === "reps" || prog === "ladder")) prog = "double";

  // Leiter: fehlt der Skill für die erste Stufe, kommt eine leichtere davor; mit Skill startet sie höher.
  // Ein Ersatz über instead bekommt keine ungeprüfte Originalleiter mehr.
  let ladder = !pick.replaced && (pick.tier === "gym" || c.name === slot.name) ? slot.ladder : undefined;
  if (ladder && !skillOk(ladder[0], skills)) {
    const easier = regressions(ladder[0]).find((n) => available(n, p, skills) && !ladder!.includes(n));
    if (easier) ladder = [easier, ...ladder];
  }
  if (regressedFrom && ladder) ladder = undefined;
  // Stufen, die am Ort nicht gehen, durch ihren verfügbaren Ersatz tauschen; ohne Ersatz entfällt die Stufe.
  // 1.87: Eine Ersatzstufe mit `scale` (Pike statt Wall HSPU ohne Wand) trägt ihren Faktor in ladderScale.
  let ladderScale: number[] | undefined;
  if (ladder) {
    const rungs = ladder.map((n) => {
      if (available(n, p, skills)) return { n, k: 1 };
      const alt = insteadOf(n, p, skills);
      return alt && available(alt.name, p, skills) ? { n: alt.name, k: alt.scale ?? 1 } : null;
    }).filter((x): x is { n: string; k: number } => !!x);
    ladder = rungs.map((x) => x.n);
    ladderScale = rungs.some((x) => x.k !== 1) ? rungs.map((x) => x.k) : undefined;
    // Gleiche Übung mit anderem Faktor ist eine eigene Stufe (ohne Wand und Box: Pike ×1 … ×2,5)
    if (!ladder.length || new Set(rungs.map((x) => `${x.n}×${x.k}`)).size === 1) { ladder = undefined; ladderScale = undefined; }
  }
  if (prog === "ladder" && !ladder) prog = kind === "hold" ? "hold" : "reps";
  const loadable = isLoadable(equip) && (prog === "double" || prog === "weight" || prog === "topset");
  if ((prog === "double" || prog === "weight" || prog === "topset") && !isLoadable(equip)) prog = "reps";
  const baseSets = c.sets ?? slot.sets ?? 1;
  return {
    slotId: slot.id,
    ...(slot.steady ? { steady: true } : {}),
    key: `${slot.id}|${c.name}`,
    name: c.name,
    tier: pick.tier,
    equip,
    sets: reduced ? Math.max(1, baseSets - 1) : baseSets,
    reps: c.reps ?? (c.scale ? scaleReps(slot.reps ?? "", c.scale) : slot.reps) ?? "",
    ladderScale,
    prog,
    kind,
    hold: c.hold ?? slot.hold,
    minutes: slot.minutes,
    max: slot.max,
    step: slot.step ?? (prog === "hold" ? 5 : prog === "minutes" ? 5 : 1),
    calibrate: slot.calibrate,
    interval: slot.interval,
    amrapSeconds: !pick.replaced && c.name === slot.name ? slot.amrapSeconds : undefined,
    checkpoint: !pick.replaced && c.name === slot.name ? slot.checkpoint : undefined,
    ladder,
    ladderStart: ladder ? ladderStart(ladder, skills) : undefined,
    regressedFrom,
    rest: compactRest(slot.rest ?? 90),
    note: slot.amrapSeconds && pick.replaced ? undefined : slot.note,
    why: slot.why,
    finish: finishFor(slot, c.name, kind, loadable, equip),
    cluster: kind === "strength" && c.name === slot.name ? slot.cluster : undefined,
    chain: c.name === slot.name ? slot.chain : pick.replaced || pick.twin ? downgradeChain(slot.chain, c.name, p, skills) : undefined,
    proposal: slot.proposal,
    guideRule: slot.guided,
    missingEquipment: false,
    replaced: pick.replaced || undefined,
    emergency: pick.replaced ? c.emergency : undefined,
    activation: pick.replaced ? c.activation : undefined,
    emergencyAlts: [...emergencyAlts],
    loadable,
    original: pick.original,
    alts: slotNames(slot),
  };
}

/** Mechanischer Dropsatz auf der Ersatzstufe (1.84): Die Ersatzübung führt die Kette an, die weiteren Glieder
    bleiben, wo sie am Ort gehen, sonst ihr Freigewicht-Zwilling; was gar nicht geht, entfällt.
    KB Goblet Jump Squat → DB Goblet Jump Squat · DB Goblet Squat · Bodyweight Squat · Bodyweight Squat (Assisted). */
function downgradeChain(chain: string[] | undefined, head: string, p: EquipmentProfile, skills?: SkillSet): string[] | undefined {
  if (!chain?.length) return undefined;
  const rest = chain.slice(1).map((n) => {
    if (available(n, p, skills)) return n;
    const t = twinOf(n);
    return t && available(t, p, skills) ? t : null;
  });
  const out = [...new Set([head, ...rest.filter((n): n is string => !!n)])];
  return out.length >= 2 ? out : undefined;
}

/** Pausen 15 s kürzer als in der Orden-Datei, mit Untergrenzen: schwere Sätze nie unter 2 Min,
    übrige nie unter 60 s, kurze Pausen bleiben. Mehr Dichte ohne messbaren Verlust für Muskelaufbau
    (Singer et al., 2024); für Maximalkraft bleiben lange Pausen wichtig (Grgic et al., 2018). */
export function compactRest(rest: number): number {
  if (rest >= 150) return Math.max(120, rest - 15);
  if (rest >= 75) return Math.max(60, rest - 15);
  return rest;
}

/** Tauschoptionen für eine Stelle: der ganze Pool (2.0) in seiner Reihenfolge, Übungen, die diese Aufgabe mit erledigen,
    die alten Tauschgruppen, die Alternativen des Slots und die geführte Variante. Verfügbare zuerst. */
export function swapOptions(r: Resolved, p: EquipmentProfile, skills?: SkillSet): { name: string; available: boolean }[] {
  const seeds = new Set([r.original, ...r.alts]);
  const out = new Set<string>(r.alts);
  const pools = new Set([r.pool, ...[...seeds, r.name].map(poolOf)].filter((x): x is string => !!x));
  for (const id of pools) POOLS[id].members.forEach((m) => out.add(m.name));
  for (const x of Object.values(POOLS)) for (const m of x.members) if (alsoOf(m.name).some((q) => pools.has(q))) out.add(m.name);
  for (const members of Object.values(SWAP_GROUPS)) if (members.some((m) => seeds.has(m))) members.forEach((m) => out.add(m));
  for (const s of seeds) if (GUIDED[s]) out.add(GUIDED[s].to);
  const order = [...pools].flatMap((id) => POOLS[id].members.map((m) => m.name));
  const rank = (n: string) => { const i = order.indexOf(n); return i < 0 ? 999 : i; };
  out.delete(r.name);
  // Geführt (etwa Seated Dip Machine statt Dip): das freie Original bleibt wählbar (1.50)
  if (!r.guided) out.delete(r.original);
  return [...out]
    .filter((name) => !r.emergencyAlts?.includes(name))
    .map((name) => ({ name, available: available(name, p, skills) }))
    .sort((a, b) => Number(b.available) - Number(a.available) || rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
}

/* ---------- Geführte Varianten bei hoher Phasenlast ---------- */
export const FREE_WEIGHT: Equip[] = ["barbell", "dumbbell", "kettlebell", "plate", "vest", "sandbag"];

/** Die gleiche Stelle mit geführter Übung. null, wenn es keine gibt oder das Profil sie nicht hat.
    Eigener Wiederholungsbereich in guided.json (1.51.16): Die Maschine führt ihn nicht die Reps des freien Slots mit. */
export function toGuided(r: Resolved, p: EquipmentProfile, heavy = false): Resolved | null {
  const g = heavy ? GUIDED_HEAVY[r.name] : GUIDED[r.name];
  if (!g || !available(g.to, p)) return null;
  const equip = equipOf(g.to);
  if (!isLoadable(equip)) return null;
  const prog: Prog = r.prog === "topset" || r.prog === "weight" ? r.prog : "double";
  return { ...r, key: `${r.slotId}|${g.to}`, name: g.to, equip, prog, reps: g.reps ?? r.reps, loadable: true, ladder: undefined, missingEquipment: false, guided: true };
}

/** Welche Stellen eines Tages geführt werden: Ziel ist, dass etwa die Hälfte aller Kraftübungen des Tages an
    Maschine oder Kabel läuft. Was schon geführt ist, zählt mit; ein Maschinentag bleibt also, wie er ist.
    Der erste freie Lift bleibt frei, schwere Sätze in Kontrastpaaren bleiben frei,
    bevorzugt die späteren Übungen des Tages. Gibt die Slot-Schlüssel zurück. */
export function guidedKeys(list: { r: Resolved; contrast: boolean; group?: number }[], p: EquipmentProfile, extra = 0): Set<string> {
  // Superset: nie zwei feste Geräte im Wechsel. Ist der Partner schon Maschine oder Kabel, bleibt die Übung frei (und zählt nicht mit).
  const station = (r: Resolved) => r.equip === "machine" || r.equip === "cable";
  const partnerStation = (x: { r: Resolved; group?: number }) => x.group != null && list.some((o) => o !== x && o.group === x.group && station(o.r));
  const free = list.filter((x) => FREE_WEIGHT.includes(x.r.equip) && !partnerStation(x));
  const strength = list.filter((x) => x.r.kind === "strength");
  const n = Math.max(0, Math.round(strength.length / 2) + extra - strength.filter((x) => station(x.r)).length);
  if (!n) return new Set();
  const cands = free.slice(1).filter((x) => !x.contrast && !x.r.swapped && !x.r.freeChosen && !partnerStation(x) && toGuided(x.r, p));
  const out = new Set<string>();
  const taken = new Set<number>();
  for (const x of cands.slice().reverse()) {
    if (out.size >= n) break;
    if (x.group != null && taken.has(x.group)) continue;
    out.add(x.r.key);
    if (x.group != null) taken.add(x.group);
  }
  return out;
}

/** Wiederholungsangabe zerlegen: "8-10/Seite", "AMRAP-2", "12", "40 m" */
/** Wiederholungsbereich hochskalieren (1.87): „6-10“ ×2 → „12-20“, „/Seite“ bleibt, AMRAP und Freitext bleiben */
export function scaleReps(reps: string, k: number): string {
  if (!k || k === 1) return reps;
  const r = parseReps(reps);
  if (r.amrap || r.lo == null) return reps;
  const lo = Math.round(r.lo * k), hi = Math.round((r.hi ?? r.lo) * k);
  return `${lo}${hi !== lo ? `-${hi}` : ""}${r.suffix}`;
}

export function parseReps(reps: string): { lo: number | null; hi: number | null; amrap: boolean; minus: number; suffix: string } {
  const s = reps.trim();
  const am = s.match(/^AMRAP(?:\s*[-−]\s*(\d+))?(.*)$/i);
  if (am) return { lo: null, hi: null, amrap: true, minus: am[1] ? parseInt(am[1]) : 0, suffix: am[2] ?? "" };
  const m = s.match(/^(\d+)(?:\s*[-–]\s*(\d+))?(\/Seite)?$/);
  if (m) {
    const lo = parseInt(m[1]);
    const hi = m[2] ? parseInt(m[2]) : lo;
    return { lo, hi, amrap: false, minus: 0, suffix: m[3] ?? "" };
  }
  return { lo: null, hi: null, amrap: false, minus: 0, suffix: s };
}
