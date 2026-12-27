/* Zustand der App: im Browser gespeichert (localStorage), exportier- und importierbar als JSON. */
import { liftExternal, liftRole, registerOwn } from "./engine/own";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { AppState, EquipmentProfile, Focus, PlanBlock, SpeedDomain, SpeedMode, Weekday } from "./types";

export const KEY = "order:v1";

export function uid(prefix = "id"): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}

export const EQUIPMENT_PRESETS: { label: string; make: () => EquipmentProfile }[] = [
  {
    label: "Studio komplett",
    make: () => ({
      id: uid("eq"), name: "Studio",
      dumbbells: range(2.5, 50, 2.5), kettlebells: [8, 12, 16, 20, 24, 28, 32],
      barbell: { bar: 20, smallestPlate: 1.25 }, cableStep: 2.5, machineStep: 5, vest: [], bands: [],
      has: { bar: true, rings: false, trx: true, bench: true, rower: true, bike: true, box: true, sandbag: false, cable: true, machines: true, medball: false, sword: false, handles: true, dip: true, wheel: true, run: true, sprint: false, rope: true, roll: true, ball: false },
    }),
  },
  {
    label: "Zuhause: Kurzhanteln und Stange",
    make: () => ({
      id: uid("eq"), name: "Zuhause",
      dumbbells: range(2, 24, 2), kettlebells: [], barbell: null, cableStep: 2.5, machineStep: 5, vest: [],
      bands: ["leicht", "mittel", "schwer"],
      has: { bar: true, rings: false, bench: true, rower: false, bike: false, box: false, sandbag: false, cable: false, machines: false, medball: false, sword: false, handles: false, dip: false, wheel: true, run: true, sprint: false, rope: true, roll: true, ball: true },
    }),
  },
  {
    label: "Unterwegs: nur Bänder",
    make: () => ({
      id: uid("eq"), name: "Unterwegs",
      dumbbells: [], kettlebells: [], barbell: null, cableStep: 2.5, machineStep: 5, vest: [],
      bands: ["leicht", "mittel", "schwer"],
      has: { bar: false, rings: false, bench: false, rower: false, bike: false, box: false, sandbag: false, cable: false, machines: false, medball: false, sword: false, handles: false, dip: false, wheel: false, run: true, sprint: false, rope: false, roll: false, ball: false },
    }),
  },
];

function range(a: number, b: number, s: number): number[] {
  const out: number[] = [];
  for (let w = a; w <= b + 1e-9; w = Math.round((w + s) * 100) / 100) out.push(w);
  return out;
}

export function emptyState(): AppState {
  return {
    version: 1, onboarded: false,
    user: { name: "", birthYear: null, sex: null, skills: null },
    equipment: [], schedule: {}, roleOrder: {}, plan: [], slots: {}, sessions: [], beastTimes: {},
    tests: {}, who5: [], feeling: [], swaps: {}, weaponMerge: true,
    speedRotation: { completions: [], results: {}, pace: { sword: 0, direction: 0 } },
  };
}

/** Fehlende Felder aus älteren Ständen ergänzen */
export function migrate(raw: unknown): AppState {
  const base = emptyState();
  if (!raw || typeof raw !== "object") return base;
  const s = { ...base, ...(raw as Partial<AppState>) } as AppState;
  s.user = { ...base.user, ...(s.user ?? {}) };
  // 0.16: Asymmetrie-Korrektur entfernt
  delete s.user.asym;
  // 0.23: Skill-Training (verhexte Bestien als Übung) entfernt, Skills legen nur die Auswahl fest
  delete s.user.skillTraining;
  // 0.26: eine hexed-Id je Bestie („a~hex“), alle hexed-Varianten teilen sich die Bestzeit
  const hx = (id: string) => id.replace(/~hex:[^×+]*/g, "~hex");
  if (s.beastTimes) {
    const bt: AppState["beastTimes"] = {};
    for (const [id, t] of Object.entries(s.beastTimes)) bt[hx(id)] = [...(bt[hx(id)] ?? []), ...t];
    s.beastTimes = bt;
  }
  // 2.1.1: beschädigte Listen und Einheiten reparieren, statt die ganze App daran scheitern zu lassen
  const list = <T,>(x: T[] | undefined): T[] => (Array.isArray(x) ? x.filter((y) => !!y && typeof y === "object") : []);
  s.plan = list(s.plan).map((b) => (b.own ? { ...b, own: liftExternal(b.own) } : b));
  s.sessions = list(s.sessions).map((se) => ({
    ...se, entries: se.entries ?? {}, drills: se.drills ?? {}, ...(se.plan ? { plan: liftRole(se.plan) } : {}),
    ...(se.beast ? { beast: { ...se.beast, id: hx(se.beast.id) } } : {}),
    ...(se.beastParts ? { beastParts: se.beastParts.map((pt) => ({ ...pt, id: hx(pt.id) })) } : {}),
    ...(se.beastRuns ? { beastRuns: Object.fromEntries(Object.entries(se.beastRuns).map(([k, r]) => [k, { ...(r.beast ? { beast: { ...r.beast, id: hx(r.beast.id) } } : {}), ...(r.parts ? { parts: r.parts.map((pt) => ({ ...pt, id: hx(pt.id) })) } : {}) }])) } : {}),
  }));
  s.equipment = list(s.equipment).map((e) => ({ ...e, has: e.has ?? ({} as EquipmentProfile["has"]), dumbbells: e.dumbbells ?? [], kettlebells: e.kettlebells ?? [], vest: e.vest ?? [], bands: e.bands ?? [], barbell: e.barbell ?? null }));
  s.schedule = s.schedule ?? {};
  registerOwn(s.ownExercises);
  s.slots = s.slots ?? {};
  // 1.80: alte Sicherungen bekommen leere Ordenswechsel-Entscheidungen, vorhandene bleiben unverändert
  s.transitionDecisions = { ...(s.transitionDecisions ?? {}) };
  // 1.83: Speed-Zyklus migrationssicher ergänzen. Pro Kalenderwoche bleibt höchstens ein Abschluss erhalten.
  const domains = new Set<SpeedDomain>(["acceleration", "maxVelocity", "directionChange", "reactive"]);
  const modes = new Set<SpeedMode>(["run10", "fly20", "cod505", "bikeStart", "bikeFly", "shuttle242", "swordCalls", "directionCalls"]);
  const oldSpeed = s.speedRotation;
  const seenWeeks = new Set<string>();
  const completions = (oldSpeed?.completions ?? []).filter((c) => {
    if (!c || typeof c.sessionId !== "string" || typeof c.date !== "string" || typeof c.weekKey !== "string" || !domains.has(c.domain) || seenWeeks.has(c.weekKey)) return false;
    seenWeeks.add(c.weekKey);
    return true;
  });
  const results = Object.fromEntries(Object.entries(oldSpeed?.results ?? {}).filter(([, r]) => r && typeof r.sessionId === "string" && typeof r.date === "string" && typeof r.weekKey === "string" && domains.has(r.domain) && modes.has(r.mode)));
  const pace = (n: number | undefined) => Math.max(0, Math.min(4, Math.round(typeof n === "number" && Number.isFinite(n) ? n : 0)));
  s.speedRotation = { completions, results, pace: { sword: pace(oldSpeed?.pace?.sword), direction: pace(oldSpeed?.pace?.direction) } };
  // 0.1 → 0.2: Schalter „Doppelmesser“ wird zum Equipment „Schwert“ an den Heim-Profilen
  if (s.user.doppelmesser && !s.equipment.some((e) => e.has?.sword)) {
    s.equipment = s.equipment.map((e) => (e.tier === "home" ? { ...e, has: { ...e.has, sword: true } } : e));
  }
  delete s.user.doppelmesser;
  dropTiers(s);
  quietDays(s);
  s.equipment = s.equipment.map((e) => ({ ...e, has: { ...base_has(), ...(e.has ?? {}) } }));
  renameExercises(s);
  if (!(raw as Partial<AppState>).weaponMerge) mergeWeapons(s);
  // 1.70.2: gelernte Gewichtsstufen (1.70) wieder entfernt
  delete (s as { loadSteps?: unknown }).loadSteps; delete (s as { loadStepsV?: unknown }).loadStepsV;
  // 0.75: Umbenennung Witcher → Slayer. 0.91: Soldier und Gladiator ziehen ein, ihre Phasen laufen auf dem Erben weiter
  renameFocus(s);
  // 0.78: Der Schalter „Leicht“ ist weg; der alte „Diese Woche −1 Satz“-Stand wird beim Laden entfernt
  delete (s as { reduced?: Record<string, boolean> }).reduced;
  if (s.dayAdj) {
    const out: NonNullable<AppState["dayAdj"]> = {};
    for (const [k, v] of Object.entries(s.dayAdj)) { const { light: _l, ...rest } = v as Record<string, unknown>; if (Object.keys(rest).length) out[k] = rest as never; }
    s.dayAdj = out;
  }
  return s;
}
/** 0.75: Umbenennung Witcher → Slayer — gleicher Orden, gleiche Rollen; Slot-Ids (w-*), Weibelform „Amazon“ und alle Daten bleiben.
    0.91: Soldier und Gladiator ziehen ein: Phasen und Einheiten laufen auf den Erben weiter
    (Soldier → Troubadour, Gladiator → Slayer). Laufende Blöcke behalten ihren eingefrorenen Inhalt bis zum Ende.
    0.92: Initiate zieht ebenfalls ein (→ Troubadour). */
const RETIRED_FOCUS: Record<string, { id: string; name?: string }> = {
  witcher: { id: "slayer", name: "Slayer" },
  gladiator: { id: "slayer" },
  soldier: { id: "troubadour" },
  initiate: { id: "troubadour" },
};
function renameFocus(s: AppState): void {
  s.plan = s.plan.map((b): PlanBlock => {
    const retired = RETIRED_FOCUS[b.focusId];
    if (!retired) return b;
    const fr = b.frozen;
    const old = fr?.foci?.[b.focusId];
    if (!fr || !old) return { ...b, focusId: retired.id };
    const foci: Record<string, Focus> = { ...fr.foci };
    delete foci[b.focusId];
    foci[retired.id] = { ...old, id: retired.id, ...(retired.name ? { name: retired.name } : {}) };
    return { ...b, focusId: retired.id, frozen: { at: fr.at, foci } };
  });
  s.sessions = (s.sessions ?? []).map((se) => (RETIRED_FOCUS[se.focusId] ? { ...se, focusId: RETIRED_FOCUS[se.focusId].id } : se));
  if (s.drillEdits) {
    const out: AppState["drillEdits"] = {};
    for (const [k, v] of Object.entries(s.drillEdits)) {
      // Witcher heißt nur um (gleiche Rollen), Soldier, Gladiator und Initiate führen ihre Rollen nicht weiter: deren Änderungen entfallen.
      if (k.startsWith("witcher:")) out[`slayer:${k.slice(8)}`] = v;
      else if (!k.startsWith("soldier:") && !k.startsWith("gladiator:") && !k.startsWith("initiate:")) out[k] = v;
    }
    s.drillEdits = out;
  }
}
/** 0.46: Schweißfrei ist kein Ort mehr, sondern „Leise“ an den Wochentagen, an denen dieser Ort im Wochenplan steht */
function quietDays(s: AppState): void {
  const sf = new Set(s.equipment.filter((e) => e.sweatFree).map((e) => e.id));
  if (!sf.size) return;
  const flags = { ...(s.dayFlags ?? {}) };
  for (const sch of [s.schedule ?? {}, ...(s.plan ?? []).map((b) => b.schedule ?? {})])
    for (const [d, pid] of Object.entries(sch) as [Weekday, string | null][]) if (pid && sf.has(pid)) flags[d] = { ...(flags[d] ?? {}), quiet: true };
  s.dayFlags = flags;
  s.equipment = s.equipment.map(({ sweatFree: _sf, ...e }) => e);
}
/** 0.45: Orte ohne Kategorie. Was die Kategorie stillschweigend annahm (Studio: Dip-Barren und Bauchroller,
    Zuhause: Bauchroller), wird zu Ausstattung; Tausche gelten je Ort statt je Kategorie. */
function dropTiers(s: AppState): void {
  const raw = s.equipment as (Omit<EquipmentProfile, "has"> & { has?: Partial<EquipmentProfile["has"]> })[];
  if (!raw.some((e) => e.tier)) return;
  if (s.swaps) {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(s.swaps)) {
      const i = k.lastIndexOf(":");
      const t = k.slice(i + 1);
      if (t === "gym" || t === "home" || t === "reise") {
        for (const e of raw) if (e.tier === t) out[`${k.slice(0, i)}:${e.id}`] = v;
      } else out[k] = v;
    }
    s.swaps = out;
  }
  s.equipment = raw.map(({ tier, ...e }) => {
    if (!tier) return e;
    return { ...e, has: { ...e.has, dip: e.has?.dip ?? tier === "gym", wheel: e.has?.wheel ?? tier !== "reise" } };
  }) as EquipmentProfile[];
}
/** 0.39: eine Übung je Bewegung. Dosierung (Top-Satz, schwer) steht im Slot, Zusatzlast (Weste, Gürtel) ist keine eigene Übung mehr. */
export const RENAMED: Record<string, string> = {
  "Back Squat Top-Satz": "BB Back Squat", "Deadlift Top-Satz": "BB Deadlift", "KB Swing, schwer": "KB Swing",
  "Chin-Up + Weste": "Chin-Up", "Deficit Push-Up + Weste": "Push-Up (Deficit)", "Bulgarian Split Squat + Weste": "DB Bulgarian Split Squat",
  "Pull-Up + Weste": "Pull-Up", "Ring Dip + Weste": "Ring Dip", "Weighted Pull-Up": "Pull-Up", "Weighted Chin-Up": "Chin-Up", "Weighted Dip": "Dip",
  // 0.60: doppelte Einträge im Katalog zusammengeführt
  "Cable Biceps Curl": "Cable Curl", "Lat Pulldown (Overhand)": "Cable Lat Pulldown", "Bent-Over Row": "BB Row", "Rope Crunch": "Cable Crunch", "Medizinball-Brustwurf": "Medicine Ball Chest Pass",
};
/** 1.65: Namen vereinheitlicht (BB, DB, Cable, Band, KB vorne; Attribute englisch in Klammern hinten). Alte Stände werden umbenannt. */
const RENAMED_165: Record<string, string> = {"1-Arm DB Row": "DB Single-Arm Row", "Bulgarian Split Squat": "DB Bulgarian Split Squat", "Chest-Supported Row": "DB Row (Chest-Supported)", "DB Seated Calf Raise": "DB Calf Raise (Seated)", "Deficit Calf Raise": "DB Calf Raise (Deficit)", "Double DB Row": "DB Row (Two-Arm)", "Farmer's Carry": "DB Farmer's Carry", "Farmer's March": "DB Farmer's March", "Goblet Reverse Lunge": "DB Goblet Reverse Lunge", "Hammer Curl": "DB Hammer Curl", "Incline DB Curl": "DB Biceps Curl (Incline)", "Incline DB Press": "DB Bench Press (Incline)", "Reverse Lunge": "DB Reverse Lunge", "Reverse Wrist Curl": "DB Reverse Wrist Curl", "Seated DB Shoulder Press": "DB Shoulder Press (Seated)", "Side-Lying DB External Rotation": "DB External Rotation (Side-Lying)", "Split Squat": "DB Split Squat", "Staggered Stance DB RDL": "DB Romanian Deadlift (Staggered Stance)", "Walking Lunge": "DB Walking Lunge", "Weighted Sit-Up": "DB Sit-Up", "Wrist Curl": "DB Wrist Curl", "Back Squat": "BB Back Squat", "Barbell Curl": "BB Curl", "Barbell Row": "BB Row", "Bench Press": "BB Bench Press", "Deadlift": "BB Deadlift", "Front Squat": "BB Front Squat", "Hang Power Clean": "BB Hang Power Clean", "Hip Thrust": "BB Hip Thrust", "Incline Bench Press": "BB Bench Press (Incline)", "Jump Shrug": "BB Jump Shrug", "Overhead Press": "BB Overhead Press", "Romanian Deadlift": "BB Romanian Deadlift", "Upright Row": "BB Upright Row", "Band-Assisted Chin-Up": "Band Chin-Up", "Band-Assisted Negative Chin-Up": "Band Negative Chin-Up", "Band-Assisted One-Arm Chin-Up": "Band Single-Arm Chin-Up", "Band-Assisted Pull-Up": "Band Pull-Up", "Banded Push-Up": "Band Push-Up", "Spanish Squat": "Band Spanish Squat", "Bayesian Cable Curl": "Cable Bayesian Curl", "Cable Fly (tief nach hoch)": "Cable Fly (Low to High)", "Close-Grip Lat Pulldown": "Cable Lat Pulldown (Close-Grip)", "Face Pull": "Cable Face Pull", "Incline Cable Curl": "Cable Curl (Incline)", "Lat Pulldown": "Cable Lat Pulldown", "Lat Pulldown (Untergriff)": "Cable Lat Pulldown (Underhand)", "Lat Pulldown (V-Griff)": "Cable Lat Pulldown (V-Grip)", "Rope Hammer Curl": "Cable Hammer Curl (Rope)", "Rope Pushdown": "Cable Pushdown (Rope)", "Seated Cable Crunch": "Cable Crunch (Seated)", "Seated Cable Row": "Cable Row (Seated)", "Seated Cable Row (Untergriff)": "Cable Row (Seated, Underhand)", "Seated Row (zwei Seilzüge)": "Cable Row (Seated, Two Cables)", "Single-Arm Cable Row": "Cable Single-Arm Row", "Goblet Squat": "KB Goblet Squat", "Goblet Squat mit Pause": "KB Goblet Squat (Paused)", "Hüftbeuger-Halt mit KB": "KB Hüftbeuger-Halt", "Jefferson Curl": "KB Jefferson Curl", "Neck Curl Complex (leichte KB)": "KB Neck Curl Complex (Light)", "Pancake mit Last": "KB Pancake", "Suitcase Carry": "KB Suitcase Carry", "Suitcase March": "KB Suitcase March", "Suitcase Side Bend": "KB Suitcase Side Bend", "Turkish Get-Up": "KB Turkish Get-Up", "KB Half-Kneeling Press": "KB Press (Half-Kneeling)", "Smith Machine Close-Grip Bench Press": "Smith Machine Bench Press (Close-Grip)", "Incline Chest Press Machine": "Chest Press Machine (Incline)", "Chest-Supported Row Machine": "Row Machine (Chest-Supported)", "Lying Leg Curl": "Leg Curl (Lying)", "Seated Leg Curl": "Leg Curl (Seated)", "Single-Leg Seated Leg Curl": "Single-Leg Leg Curl (Seated)", "Seated Calf Raise": "Calf Raise (Seated)", "Standing Calf Raise": "Calf Raise (Standing)", "Seated Dip Machine": "Dip Machine (Seated)", "Close-Grip Chin-Up": "Chin-Up (Close-Grip)", "Pull-Up (Close Grip)": "Pull-Up (Close-Grip)", "Deficit Push-Up": "Push-Up (Deficit)", "Incline Push-Up": "Push-Up (Incline)", "Knee Push-Up": "Push-Up (Kneeling)", "Incline Archer Push-Up": "Archer Push-Up (Incline)", "Incline One-Arm Push-Up": "Single-Arm Push-Up (Incline)", "One-Arm Push-Up": "Single-Arm Push-Up", "One-Arm Pull-Up": "Single-Arm Pull-Up", "One-Arm Chin-Up": "Single-Arm Chin-Up", "One-Arm Chin-Up (Finger-Hilfe)": "Single-Arm Chin-Up (Finger-Assisted)", "One-Arm Chin-Up Negative": "Single-Arm Chin-Up Negative", "Lying Windshield Wipers": "Windshield Wipers (Lying)", "Prone Y-T-W": "Y-T-W (Prone)", "Single-Leg RDL": "Single-Leg Romanian Deadlift", "Ring Row (Füße erhöht)": "Ring Row (Feet Elevated)", "Pike Push-Up (Füße erhöht)": "Pike Push-Up (Feet Elevated)", "Shrimp Squat (mit Hilfe)": "Shrimp Squat (Assisted)", "Pistol Squat (Gegengewicht)": "Pistol Squat (Counterweight)", "Ab Wheel Rollout (Knie)": "Ab Wheel Rollout (Kneeling)", "Ab Wheel Rollout (Knie, weit)": "Ab Wheel Rollout (Kneeling, Long)", "Ab Wheel Rollout (stehend, Teilbereich)": "Ab Wheel Rollout (Standing, Partial)", "Wall Handstand Push-Up (Teilbereich)": "Wall Handstand Push-Up (Partial)", "Front Lever (ein Bein)": "Front Lever (Single-Leg)", "L-Sit (ein Bein)": "L-Sit (Single-Leg)", "Side Plank (Knie)": "Side Plank (Kneeling)", "Wall Handstand (Brust zur Wand)": "Wall Handstand (Chest to Wall)", "Wall Handstand (Zehen weg)": "Wall Handstand (Toes Free)", "Jefferson Curl (ohne Last)": "Jefferson Curl (Unloaded)", "Turkish Get-Up (ohne Last)": "Turkish Get-Up (Unloaded)", "Chin Tuck mit Halten": "Chin Tuck (Hold)"};
Object.assign(RENAMED, RENAMED_165);
// 1.68: „Plage“ war der Unterarmstütz (Namensfehler)
RENAMED.Plage = "Plank";
const renameKey = (k: string) => { const i = k.indexOf("|"); if (i < 0) return k; const n = k.slice(i + 1); return RENAMED[n] ? `${k.slice(0, i)}|${RENAMED[n]}` : k; };
function renameExercises(s: AppState): void {
  if (s.slots) {
    const out: AppState["slots"] = {};
    for (const [k, v] of Object.entries(s.slots)) { const nk = renameKey(k); if (!out[nk] || (v.updated ?? "") > (out[nk].updated ?? "")) out[nk] = v; }
    s.slots = out;
  }
  s.sessions = s.sessions.map((se) => {
    if (!Object.keys(se.entries ?? {}).some((k) => renameKey(k) !== k)) return se;
    const entries: typeof se.entries = {};
    for (const [k, e] of Object.entries(se.entries)) entries[renameKey(k)] = { ...e, key: renameKey(e.key), name: RENAMED[e.name] ?? e.name };
    return { ...se, entries };
  });
  // 1.70.2: Die Fassung beim Abschließen (`plan`) trägt die Namen von damals. Ohne Umbenennen passten die (umbenannten)
  // Einträge nicht mehr: Übungen standen als nicht erledigt da, geführte Varianten fehlten (Montag Chin-Up statt Lat Pulldown).
  s.sessions = s.sessions.map((se) => {
    if (!se.plan) return se;
    const before = JSON.stringify(se.plan);
    let txt = before;
    for (const [o, n] of Object.entries(RENAMED)) if (txt.includes(JSON.stringify(o))) txt = txt.split(JSON.stringify(o)).join(JSON.stringify(n));
    return txt === before ? se : { ...se, plan: JSON.parse(txt) };
  });
  if (s.swaps) s.swaps = Object.fromEntries(Object.entries(s.swaps).map(([k, v]) => [k, RENAMED[v] ?? v]));
  // Eingefrorene Orden: alte Übungsnamen im eingefrorenen Stand umbenennen (die Fassung selbst bleibt, kein stilles „Übernehmen“)
  s.plan = (s.plan ?? []).map((b) => {
    if (!b.frozen) return b;
    let txt = JSON.stringify(b.frozen);
    const before = txt;
    for (const [o, n] of Object.entries(RENAMED)) txt = txt.split(JSON.stringify(o)).join(JSON.stringify(n));
    return txt === before ? b : { ...b, frozen: JSON.parse(txt) };
  });
  if (s.oneRM) s.oneRM = Object.fromEntries(Object.entries(s.oneRM).map(([k, v]) => [RENAMED[k] ?? k, v]));
  // 1.65: händisch abgehakte Kriterien „crit:Name:Ziel“
  if (s.user.skills) s.user.skills = s.user.skills.map((k) => { const m = k.match(/^crit:(.*):([^:]+)$/); return m && RENAMED[m[1]] ? `crit:${RENAMED[m[1]]}:${m[2]}` : k; });
  // 1.65: Technikbewertung und Tausch-Schlüssel tragen „slotId|Name“
  if (s.tech) s.tech = Object.fromEntries(Object.entries(s.tech).map(([k, v]) => [renameKey(k), v]));
  if (s.swaps) s.swaps = Object.fromEntries(Object.entries(s.swaps).map(([k, v]) => [renameKey(k), v]));
}
/** Vorgabe für Felder, die ein alter Stand nicht kennt: alles aus, außer Laufen und Springseil (0.78: „Laufen möglich“/„Sprints möglich“; 0.79: „Springseil“) */
function base_has(): EquipmentProfile["has"] {
  return { bar: false, rings: false, bench: false, rower: false, bike: false, box: false, sandbag: false, cable: false, machines: false, medball: false, sword: false, handles: false, dip: false, wheel: false, run: true, sprint: false, turns: false, rope: true };
}

/** Unlesbarer Stand (2.1.1): Er wird beiseitegelegt, nie überschrieben. Die App zeigt dann `BrokenData` in `Rescue.tsx`. */
export const BROKEN_KEY = "order:v1:defekt";
export function parseState(raw: string): AppState {
  const x: unknown = JSON.parse(raw);
  // Eine fremde JSON-Datei darf den eigenen Stand nicht durch einen leeren ersetzen
  if (!x || typeof x !== "object" || Array.isArray(x) || !("plan" in x || "sessions" in x || "equipment" in x)) throw new Error("kein Order-Stand");
  return migrate(x);
}
function load(): AppState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
    return raw ? parseState(raw) : emptyState();
  } catch {
    try { if (raw) localStorage.setItem(BROKEN_KEY, raw); } catch { /* Speicher voll oder gesperrt */ }
    return emptyState();
  }
}

/* Schlägt das Speichern fehl (Speicher voll, privater Modus), muss es sichtbar sein: Sonst trainiert man weiter und verliert alles. */
let failed = false;
const watchers = new Set<() => void>();
const setFailed = (v: boolean) => { if (failed !== v) { failed = v; watchers.forEach((f) => f()); } };
export const useSaveFailed = (): boolean => useSyncExternalStore((f) => { watchers.add(f); return () => watchers.delete(f); }, () => failed);

export function useAppState(): [AppState, (fn: (s: AppState) => AppState) => void, (s: AppState) => void] {
  const [state, setState] = useState<AppState>(load);
  const first = useRef(true);
  const adopted = useRef<AppState | null>(null);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (state === adopted.current) return; // kam aus dem anderen Fenster, steht schon im Speicher
    try { localStorage.setItem(KEY, JSON.stringify(state)); setFailed(false); } catch { setFailed(true); }
  }, [state]);
  // Zwei Fenster (2.1.1): Der Stand des anderen Fensters gilt sofort auch hier, sonst überschriebe das nächste Tippen ihn
  useEffect(() => {
    const on = (e: StorageEvent) => {
      if (e.key !== KEY || !e.newValue) return;
      try { const s = parseState(e.newValue); adopted.current = s; setState(s); } catch { /* unlesbar: eigenen Stand behalten */ }
    };
    window.addEventListener("storage", on);
    return () => window.removeEventListener("storage", on);
  }, []);
  const update = useCallback((fn: (s: AppState) => AppState) => setState((s) => fn(s)), []);
  const replace = useCallback((s: AppState) => setState(migrate(s)), []);
  return [state, update, replace];
}

export function exportState(s: AppState): void {
  const blob = new Blob([JSON.stringify(s, null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `order-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** 1.75 (4.8, Friedrich): Langschwert und Stab gehen im Kurzschwert auf. Einmalig: Lernstände übertragen, nichts fängt bei null an.
    - Wer im Kurzschwert-Lernweg schon weiter war, bleibt auf seiner Stufe: Die neuen Stufen (damals Meisterhiebe nach den Kombiformen,
      Bindearbeit nach Klinge & Faust; Reihenfolge seit 2.4 anders, die Häkchen bleiben) gelten als geschafft, wenn die Stufe danach schon erreicht war; sie laufen als Echo mit.
    - Langschwert: Grundhiebe → Hiebe, Meisterhiebe → Meisterhiebe, Zorn-Ort → Bindearbeit. Stab: Hiebe in Zeitlupe → Hiebe.
    Technik-Bewertungen hängen an den Übungs-Ids und bleiben (die Langschwert- und Stab-Übungen behalten ihre Ids). */
export function mergeWeapons(s: AppState): void {
  s.weaponMerge = true;
  if (!s.user.skills) return;
  const have = new Set(s.user.skills);
  const add = (k: string) => have.add(k);
  if (have.has("schwert_kombi")) add("schwert_meister");
  if (have.has("schwert_faust")) add("schwert_bind");
  if (have.has("langschwert_hiebe") || have.has("stab_zeitlupe")) add("schwert_hiebe");
  if (have.has("langschwert_meister")) add("schwert_meister");
  if (have.has("langschwert_ort")) add("schwert_bind");
  s.user = { ...s.user, skills: [...have] };
}
