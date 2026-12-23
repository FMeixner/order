/* Bewegungsmuster (1.99, Friedrich 22.12.2026, docs/UMBAU-2027.md I): die Sprache für Sätze pro Woche. Acht Grundmuster
   trägt der Sockel (mindestens ein, zwei harte Sätze pro Woche); Ergänzungsmuster (Curls, Seitheben …) gehören dem Orden.
   Die Zuordnung folgt den Tauschgruppen (`swaps.json`), sonst Stichworten im Namen. Die Muskelrechnung (`volume.ts`)
   bleibt unter der Haube: Dosis, Auffüll-Bestien und Erhaltung rechnen weiter je Muskel. */
import { SWAP_GROUPS } from "../data";
import { alsoOf, poolOf } from "./pools";
import type { AppState, Block, Slot } from "../types";

export type PatternId = "squat" | "hinge" | "push_h" | "push_v" | "pull_h" | "pull_v" | "core" | "twist" | "arms" | "delts" | "calves" | "fly";
export const PATTERN_NAME: Record<PatternId, string> = {
  squat: "Kniebeugen", hinge: "Hüftbeugen", push_h: "Drücken waagerecht", push_v: "Drücken senkrecht", pull_h: "Ziehen waagerecht", pull_v: "Ziehen senkrecht",
  core: "Rumpf beugen und halten", twist: "Drehen und Tragen", arms: "Arme", delts: "Schulter seitlich und hinten", calves: "Waden und Unterarme", fly: "Brust-Fly",
};
export const BASE_PATTERNS: PatternId[] = ["squat", "hinge", "push_h", "push_v", "pull_h", "pull_v", "core", "twist"];
export const EXTRA_PATTERNS: PatternId[] = ["arms", "delts", "calves", "fly"];

const OF_GROUP: Record<string, PatternId> = {
  Kniebeuge: "squat", Einbeinig: "squat", Beinstrecker: "squat",
  Hüftbeuge: "hinge", Kreuzheben: "hinge", Swing: "hinge", "Sumo Pull": "hinge", Hüftstrecker: "hinge", Beinbeuger: "hinge",
  "Drücken flach": "push_h", "Drücken schräg": "push_h", Dips: "push_h", "Brust Fly": "fly",
  "Drücken über Kopf": "push_v", "Ziehen senkrecht": "pull_v", "Ziehen senkrecht, Untergriff": "pull_v", Rudern: "pull_h",
  Seitheben: "delts", "Hintere Schulter": "delts", Bizeps: "arms", Trizeps: "arms", Waden: "calves",
  Bauch: "core", "Rumpf gegen Streckung": "core", "Rumpf mit Becken": "core", Rotation: "twist", Tragen: "twist",
};
/** Pool → Muster (2.0). Ganzkörper entscheidet der Name (Thruster: Kniebeuge, Sandsack: Hüfte) */
const OF_POOL: Record<string, PatternId> = {
  squat: "squat", single_leg: "squat", leg_ext: "squat", hinge: "hinge", deadlift: "hinge", swing: "hinge", hip_thrust: "hinge", leg_curl: "hinge", abduction: "hinge",
  press_flat: "push_h", press_incline: "push_h", dips: "push_h", fly: "fly", press_vertical: "push_v", pull_vertical: "pull_v", chin: "pull_v", lat_straight: "pull_v", row: "pull_h",
  lateral_raise: "delts", rear_delt: "delts", biceps: "arms", triceps: "arms", calves: "calves", tibialis: "calves", abs: "core", anti_extension: "core", lateral_core: "core", rotation: "twist", anti_rotation: "twist", carry: "twist",
};
/** Von oben nach unten: das erste Muster gewinnt */
const BY_NAME: [RegExp, PatternId][] = [
  [/wrist|forearm|finger|calf|tibialis|neck/i, "calves"],
  [/get-up|rotation|twist|woodchop|cocoon|wiper|carry|march|suitcase|halo|windmill|pallof|landmine|side bend|bird dog|crawl/i, "twist"],
  [/handstand|hspu|pike|overhead press|shoulder press|push press|z press|arnold/i, "push_v"],
  [/curl negative|leg curl|nordic|romanian|deadlift|swing|hip thrust|bridge|good morning|hyperextension|back extension|glute|pull-through|hip abduction|superman/i, "hinge"],
  [/curl|triceps|kickback|pushdown|skull/i, "arms"],
  [/lateral raise|rear delt|face pull|pull-apart|upright row|y-t-w|external rotation/i, "delts"],
  [/pull-up|chin-up|pulldown|muscle-up|front lever|dead hang|commando|pullover|ski pull/i, "pull_v"],
  [/\brow\b|table row/i, "pull_h"],
  [/fly|pec deck/i, "fly"],
  [/push-up|bench|chest press|floor press|\bdip\b|planche|support hold|clap/i, "push_h"],
  [/squat|lunge|step-up|leg press|leg extension|pistol|shrimp|wall sit|split|thruster/i, "squat"],
  [/plank|hollow|crunch|sit-up|jackknife|leg raise|l-sit|rollout|dead bug|v-up|toes|knee raise|dragon|copenhagen|bear|ab /i, "core"],
];
/** Sprünge, Würfe, Sprints, Umsetzen und Reißen: Schnellkraft, keine harten Sätze eines Musters */
const POWER = /jump|sprung|\bhops?\b|bound|throw|slam|sprint|pogo|skater|chest pass|toss|clean|snatch|clap|shuttle/i;

const memo = new Map<string, PatternId | null>();
export function patternOf(full: string): PatternId | null {
  const name = full.replace(/ \(for Time\)$/, "");
  if (memo.has(name)) return memo.get(name)!;
  let out: PatternId | null = null;
  if (!POWER.test(name)) {
    const g = Object.entries(SWAP_GROUPS).find(([k, m]) => OF_GROUP[k] && m.includes(name))?.[0];
    out = g ? OF_GROUP[g] : OF_POOL[poolOf(name) ?? ""] ?? BY_NAME.find(([rx]) => rx.test(name))?.[1] ?? null;
  }
  memo.set(name, out);
  return out;
}

/** Zweites Muster einer Übung mit zwei Aufgaben (2.0, „Zählt auch für“): zählt halb */
export function secondOf(name: string): PatternId | null {
  const main = patternOf(name);
  return alsoOf(name).map((p) => OF_POOL[p]).find((p) => p && p !== main) ?? null;
}

export const blockSlots = (b: Block): Slot[] => (b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : b.type === "contrast" ? [b.heavy, b.explosive] : []);
/** Harter Satz eines Musters: Kraft- oder Halteübung */
export const isPatternSlot = (s: Slot) => ["strength", "hold"].includes(s.kind ?? "strength");

export type PatternSets = Partial<Record<PatternId, number>>;
/** Erledigte Sätze je Muster in den Einheiten einer Woche (nach Datum) */
export function doneSets(state: Pick<AppState, "sessions">, from: string, to: string): PatternSets {
  const out: PatternSets = {};
  for (const s of state.sessions) {
    if (!s.done || s.date < from || s.date > to) continue;
    for (const e of Object.values(s.entries)) {
      const p = patternOf(e.name), n = e.sets.filter((x) => x.done).length;
      const q = secondOf(e.name);
      if (p && n) out[p] = (out[p] ?? 0) + n;
      if (q && n) out[q] = (out[q] ?? 0) + n / 2;
    }
  }
  return out;
}

/** Geplante Sätze je Muster in den Rollen einer Woche */
export function plannedSets(blocks: Block[]): PatternSets {
  const out: PatternSets = {};
  for (const b of blocks) for (const s of blockSlots(b)) {
    const p = isPatternSlot(s) ? patternOf(s.name) : null;
    if (p) out[p] = (out[p] ?? 0) + (s.sets ?? 3);
    const q = isPatternSlot(s) ? secondOf(s.name) : null;
    if (q) out[q] = (out[q] ?? 0) + (s.sets ?? 3) / 2;
  }
  return out;
}

const LEGS: PatternId[] = ["squat", "hinge", "calves"];
/** Beintag (2.0.4): mindestens die Hälfte der Kraftsätze mit klarem Muster trifft die Beine */
export function legDay(r: { blocks: Block[] }): boolean {
  let legs = 0, all = 0;
  for (const s of r.blocks.flatMap((b) => ("keep" in b && b.keep ? [] : blockSlots(b)))) {
    const p = patternOf(s.name);
    if (!p || p === "core" || p === "twist") continue;
    all += s.sets ?? 3;
    if (LEGS.includes(p)) legs += s.sets ?? 3;
  }
  return all > 0 && legs * 2 >= all;
}
