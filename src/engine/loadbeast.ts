/* Lastbestien (Morgenland): ein Item, fester Timecap, Leistungsindex = Gewicht (oder Band), mit dem man die Bestie im Timecap bezwingt.
   Alle Lastübungen einer Bestie laufen mit demselben Gewicht (je Hantel) bzw. demselben Band.
   Prozentangaben (Bench Press 50 %) beziehen sich auf das 1RM der Übung: selbst eingetragen oder aus dem Log geschätzt. */
import { BANDS, BEAST_BY_ID } from "../data";
import type { AppState, Beast, BeastTime, EquipmentProfile } from "../types";
import { hasBands } from "../types";
import { beastFamily, beastNeeds, beastRegion } from "./plan";
import { snapNearest, stepLoad } from "./loads";
import { testLog } from "./testweek";

export type LoadKind = "barbell" | "kettlebell" | "dumbbell" | "band" | "sandbag";
export const LOAD_LABEL: Record<LoadKind, string> = { barbell: "Langhantel", kettlebell: "Kettlebell", dumbbell: "Kurzhantel", band: "Band", sandbag: "Sandsack" };

const base = (b: Beast): Beast => BEAST_BY_ID[beastFamily(b.id)[0]] ?? b;
export const isLoadBeast = (b: Beast): boolean => !b.parts && beastRegion(base(b)) === "sued";
export const capOf = (b: Beast): number | null => (isLoadBeast(b) ? (base(b).cap ?? Math.ceil(base(b).minutes * 1.25)) * (b.repeat ?? 1) : null);

const KB_RX = /\bkb\b|kettlebell|swing|halo|goblet|sumo pull|side bend/i;
export function loadKind(b: Beast): LoadKind | null {
  const n = beastNeeds(base(b));
  if (n.has("sandbag")) return "sandbag";
  if (n.has("barbell")) return "barbell";
  if (n.has("kb_db")) return KB_RX.test(b.work) && !/thruster|db |chest fl|reverse fl|curl|triceps|shrug/i.test(b.work) ? "kettlebell" : "dumbbell";
  if (n.has("band") || n.has("band_or_cable")) return "band";
  return null;
}

/** Übung mit Prozentangabe → Übung der Bibliothek, deren 1RM zählt */
const PCT_LIFT: [RegExp, string][] = [[/bench press/i, "BB Bench Press"], [/deadlift/i, "BB Deadlift"], [/squat/i, "BB Back Squat"]];
export function pctLift(b: Beast): { exercise: string; pct: number } | null {
  for (const part of b.work.split(" · ")) {
    const m = part.match(/(\d+)\s?%/);
    if (!m) continue;
    const lift = PCT_LIFT.find(([rx]) => rx.test(part));
    if (lift) return { exercise: lift[1], pct: parseInt(m[1]) / 100 };
  }
  return null;
}

/** Epley: kg × (1 + Wdh/30), nur Sätze bis 12 Wiederholungen */
export const epley = (kg: number, reps: number) => kg * (1 + reps / 30);

/** 1RM: selbst eingetragen hat Vorrang, sonst die beste Schätzung aus dem Log */
export function oneRM(state: AppState, exercise: string): { kg: number; source: "manuell" | "geschätzt"; date: string } | null {
  const own = state.oneRM?.[exercise];
  if (own) return { ...own, source: "manuell" };
  let best: { kg: number; date: string } | null = null;
  for (const s of state.sessions) if (s.done) for (const e of Object.values(s.entries)) {
    if (e.name !== exercise && !e.name.startsWith(`${exercise} `)) continue;
    for (const x of e.sets) if (x.done && x.weight && x.reps && x.reps <= 12) {
      const est = epley(x.weight, x.reps);
      if (!best || est > best.kg) best = { kg: Math.round(est * 2) / 2, date: s.date };
    }
  }
  // Testwoche: 5RM zählt wie ein Satz im Log
  for (const e of testLog(state)) if (e.exercise === exercise) for (const x of e.sets) if (x.weight && x.reps && x.reps <= 12) {
    const est = epley(x.weight, x.reps);
    if (!best || est > best.kg) best = { kg: Math.round(est * 2) / 2, date: e.date };
  }
  return best ? { ...best, source: "geschätzt" } : null;
}

const bandRank = (band: string, p?: EquipmentProfile) => {
  const i = BANDS.levels.indexOf(band.toLowerCase());
  return i >= 0 ? i : p ? p.bands.indexOf(band) : -1;
};

/** Rekord: schwerstes Gewicht bzw. stärkstes Band, mit dem die Bestie im Timecap bezwungen wurde */
export function loadRecord(b: Beast, times: BeastTime[] | undefined): BeastTime | null {
  const cap = capOf(b);
  if (cap == null) return null;
  const ok = (times ?? []).filter((t) => t.seconds <= cap * 60 && (t.kg != null || t.band) && !t.adj);
  if (!ok.length) return null;
  return ok.reduce((a, c) => ((c.kg ?? -1) > (a.kg ?? -1) || (c.band && a.band && bandRank(c.band) > bandRank(a.band)) ? c : a), ok[0]);
}

const EQUIP_OF: Record<Exclude<LoadKind, "band">, "barbell" | "dumbbell" | "kettlebell" | "sandbag"> = { barbell: "barbell", dumbbell: "dumbbell", kettlebell: "kettlebell", sandbag: "sandbag" };

/** Vorschlag fürs Gewicht, immer auf ein am Ort vorhandenes Gewicht gelegt:
    nach dem letzten Lauf eine Stufe höher (Technik gut, im Timecap), eine tiefer (Technik schlecht oder Timecap gerissen), sonst gleich.
    Ohne Lauf: Prozent vom 1RM, dann Startwert der Bestie. null = selbst festlegen. */
export function suggestLoad(state: AppState, b: Beast, p: EquipmentProfile): { kg?: number; band?: string; why: string; /** Wunschgewicht vor dem Anlegen an die vorhandenen Gewichte */ want?: number } | null {
  const kind = loadKind(b);
  if (!kind) return null;
  // Angepasste Läufe (anderes Gewicht, andere Wiederholungen) steuern die Progression nicht
  const last = [...(state.beastTimes[b.id] ?? [])].reverse().find((t) => (t.kg != null || t.band) && !t.adj);
  const cap = capOf(b) ?? 99;
  const dir = !last ? 0 : last.seconds > cap * 60 || last.tech === "schlecht" ? -1 : last.tech === "gut" ? 1 : 0;
  const why = dir > 0 ? "eine Stufe höher: Technik gut, im Timecap" : dir < 0 ? (last!.seconds > cap * 60 ? "eine Stufe leichter: Timecap gerissen" : "eine Stufe leichter: Technik noch nicht sauber") : "wie zuletzt";
  const start = base(b).start;
  if (kind === "band") {
    if (!hasBands(p)) return null;
    if (last?.band) {
      const i = Math.max(0, p.bands.indexOf(last.band));
      return { band: p.bands[Math.min(p.bands.length - 1, Math.max(0, i + dir))], why };
    }
    // Startstufe auf die Bänder im Profil legen (eigene Namen: Reihenfolge leicht → schwer)
    const want = BANDS.levels.indexOf(start?.band ?? "mittel");
    const band = p.bands.find((x) => x.toLowerCase() === start?.band) ?? p.bands[Math.min(p.bands.length - 1, Math.max(0, want))];
    return { band, why: "Startwert" };
  }
  const eq = EQUIP_OF[kind];
  const snap = (kg: number) => snapNearest(p, eq, kg);
  if (last?.kg != null) { const want = dir ? stepLoad(p, eq, snap(last.kg), dir) : last.kg; return { kg: snap(want), why, want }; }
  const pl = pctLift(b);
  if (pl) {
    const rm = oneRM(state, pl.exercise);
    return rm ? { kg: snap(rm.kg * pl.pct), why: `${Math.round(pl.pct * 100)} % von ${rm.kg} kg (1RM ${pl.exercise})`, want: rm.kg * pl.pct } : null;
  }
  return start?.kg != null ? { kg: snap(start.kg), why: "Startwert", want: start.kg } : null;
}

const LOAD_NEEDS = ["sandbag", "barbell", "kb_db"] as const;
/** Mutierte Lastbestie: Liegt das Gewicht am Ort (oder das eingetragene) mehr als 10 % neben dem Wunschgewicht, skaliert
    die App die Wiederholungen der Lastübungen gegenläufig (schwerer Sack → weniger, leichter → mehr), so dass Gewicht ×
    Wiederholungen etwa gleich bleibt; Faktor 0,5 bis 1,5. Faustregel ohne eigene Studienlage. Timecap bleibt; solche
    Läufe zählen nicht als Rekord und steuern die Progression nicht. */
export function loadAdjust(state: AppState, b: Beast, p: EquipmentProfile, kg?: number): { factor: number; work: string; want: number; kg: number } | null {
  const kind = loadKind(b);
  if (!kind || kind === "band") return null;
  const sug = suggestLoad(state, b, p);
  const use = kg ?? sug?.kg;
  const want = sug?.want;
  if (!want || !use || Math.abs(use - want) / want <= 0.1) return null;
  const factor = Math.min(1.5, Math.max(0.5, want / use));
  const work = b.work.split(" · ").map((part) => {
    const n = beastNeeds({ ...b, id: `${b.id}|part`, work: part });
    if (!LOAD_NEEDS.some((x) => n.has(x))) return part;
    const even = /ground-to-shoulder/i.test(part);
    return part.replace(/^((?:Buy-(?:in|out):\s*)?)([\d/]+)(?=\s)/i, (_m, pre: string, nums: string) => pre + nums.split("/").map((x) => {
      const v = Math.max(1, Math.round(parseInt(x) * factor));
      return String(even ? Math.max(2, Math.round(v / 2) * 2) : v);
    }).join("/"));
  }).join(" · ");
  return { factor: Math.round(factor * 100) / 100, work, want, kg: use };
}
