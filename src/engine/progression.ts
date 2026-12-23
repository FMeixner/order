/* Progression: Vorschlag für die nächste Einheit und Fortschreiben nach der Einheit.
   Regeln :
   - double: im Wiederholungsbereich hocharbeiten. Der schwächste Satz zählt: Er setzt das nächste Ziel (+1),
             und liegt er 2 oder mehr Wiederholungen unter dem unteren Ende, geht es eine Stufe runter. Alle Sätze am oberen Ende oder Feedback »leicht« → eine Laststufe hoch, Wiederholungen wieder unten.
             »sehr leicht« → zwei Stufen. Zweimal »schwer« hintereinander → −5 %.
   - weight: feste Wiederholungen. »OK« und »leicht« je eine Stufe hoch, »sehr leicht« zwei, »schwer« hält, zweimal »schwer« −5 %.
   - topset: Top-Satz wie weight, Back-off-Sätze mit −10 %.
   - reps:   alle Sätze geschafft und nicht »schwer« → +1 Wiederholung.
   - ladder: zweimal hintereinander alle Sätze am oberen Ende → nächste Stufe. Zweimal »schwer« → eine Stufe zurück.
   - hold / minutes: nicht »schwer« → +step bis max.
   »OK« heißt: letzte Runde mit einer Wiederholung Reserve geschafft — und steigert deshalb schon bis zur nächsten Einheit.
   Lückenregel (große Gewichtssprünge, z. B. 10 → 12 kg):
   - double: Ist die nächste vorhandene Last größer, als der Wiederholungsbereich abfängt, wird die Obergrenze angehoben
             (höchstens auf 20), bis man nach dem Sprung wieder etwa unten im Bereich landet. Nach dem Sprung schätzt die App
             die Zielwiederholungen aus der Leistung vorher (Epley), statt stur auf das untere Ende zu setzen.
   - weight/topset: Sprung über 7,5 % → erst +1 bis +2 Wiederholungen, dann die nächste Last.
   Anderes Profil (Studio → Zuhause): Gibt es das Gewicht dort nicht, rechnet die App über die Leistung (Epley)
   auf die Stufen des Profils um. Stand zuletzt »leicht« an, darf es dabei die nächsthöhere Stufe sein. */
import type { AppState, EquipmentProfile, Feedback, Focus, SessionEntry, SlotState } from "../types";
import { EXERCISES, TRANSFER } from "../data";
import { loadScale, pairProfile, snapDown, snapNearest, stepLoad } from "./loads";
import { musclesOf } from "./volume";
import { parseReps, scaleReps, type Resolved } from "./resolve";

export interface Suggestion {
  name: string; // Übung (bei Leitern: aktuelle Stufe)
  stage: number;
  weight: number | null;
  backoff: number | null;
  targetReps: number | null;
  repsLabel: string;
  seconds: number | null;
  minutes: number | null;
  hint: string;
  /** Hinweis der Lückenregel, z. B. „Nächste Hantel 12 kg ist +20 %. Erst 16 Wdh, dann 12 kg.“ */
  gap?: string;
}

/** Doppelte Progression ohne feste Obergrenze (1.50, Friedrich; Mindestzahlen seit 1.52): Die Wiederholungen
    steigen, bis der nächste Gewichtssprung nach Epley auf der Mindestzahl der Übung landet — unabhängig vom
    Zielbereich: Kraft (Bereich ab 6 oder weniger) 4, Hypertrophie 6, kleine Muskeln (Arme, Waden, Rumpf, Nacken,
    Unterarme, Schulter-Isolation) 8. Nie über dem unteren Ende des Bereichs. */
const SMALL = ["Bizeps", "Trizeps", "Waden", "Rumpf", "Unterarme", "Nacken"];
export function landFloor(name: string, lo: number): number {
  const m = Object.entries(musclesOf(name)).sort((a, b) => b[1] - a[1])[0]?.[0];
  const small = !!m && (SMALL.includes(m) || (m === "Schultern" && !/press|push|jerk|handstand|pike/i.test(name)));
  const f = lo <= 6 ? 4 : small ? 8 : 6;
  return Math.max(1, Math.min(lo, f));
}
/** Ortswechsel (1.41, unverändert): leichtere Last am anderen Ort höchstens bis zu dieser Zahl, sonst lieber schwerer
    knapp unter dem Bereich; ohne schwerere Stufe am Ort höchstens MOVE_CAP. Gilt nur für den Wechsel, nicht fürs Steigern. */
const TRANSFER_CAP = 15;
const MOVE_CAP = 30;
/** Ab diesem Sprung gilt die Lückenregel bei festen Wiederholungen */
export const FIXED_GAP = 0.075;
const RIR: Record<Feedback, number> = { zuschwer: 0, schwer: 0, ok: 1, leicht: 3, sehrleicht: 4 };

/** Nächste Last und relativer Sprung dorthin */
export function nextLoad(p: EquipmentProfile, equip: Resolved["equip"], w: number): { next: number; jump: number } | null {
  const next = stepLoad(p, equip, w, 1);
  return next > w + 1e-9 && w > 0 ? { next, jump: next / w - 1 } : null;
}

/** Obergrenze der Wiederholungen bei Last w: so hoch, dass man nach dem Sprung bei lo landet (Epley), gedeckelt. */
export function gapCeiling(p: EquipmentProfile, equip: Resolved["equip"], w: number, lo: number, hi: number, name = ""): number {
  const n = nextLoad(p, equip, w);
  // Schwerer gibt es an diesem Ort nicht: weiter mit Wiederholungen, ohne Obergrenze, nie zurück auf lo
  if (!n) return w > 0 && loadScale(p, equip) ? Number.POSITIVE_INFINITY : hi;
  const land = landFloor(name, lo);
  const need = Math.ceil(30 * ((n.next / w) * (1 + land / 30)) - 30 - 1e-9);
  return Math.max(hi, need);
}

/** Zielwiederholungen nach einem Sprung von w auf next, geschätzt aus der Leistung vorher (gleiche Reserve). */
export function landingReps(w: number, reps: number, fb: Feedback, next: number, lo: number, name = ""): number {
  const eff = reps + RIR[fb];
  const r = Math.floor(30 * ((w / next) * (1 + eff / 30)) - 30 - RIR.ok + 1e-9);
  return Math.min(lo, Math.max(landFloor(name, lo), r));
}

/** Obergrenze bei festen Wiederholungen (weight/topset): +1 bis +2, wenn der Sprung groß ist */
function fixedCeiling(p: EquipmentProfile, equip: Resolved["equip"], w: number, lo: number): number {
  const n = nextLoad(p, equip, w);
  if (!n || n.jump <= FIXED_GAP) return lo;
  const need = Math.ceil(30 * ((n.next / w) * (1 + lo / 30)) - 30 - 1e-9);
  return Math.min(lo + 2, Math.max(lo + 1, need));
}

const fmtKg = (n: number) => String(n).replace(".", ",");

/* ---------- Ohne Gewicht bis zur Grenze, dann Zusatzlast ----------
   Nacken, Schienbein, Waden bis 30 Wiederholungen, Rumpf und Beine bis 25, Oberkörper bis 20.
   Danach dieselbe Übung mit Weste oder Gürtel, unteres Ende eines neuen Bereichs, Steigerung wie bei Hanteln. */
/** Abzug nach Pause an einer Übung (1.51.13): unter 21 Tagen keiner, 21–34 Tage 5 %, ab 35 Tagen 10 % */
export const pauseCut = (days: number) => (days >= 35 ? 0.1 : days >= 21 ? 0.05 : 0);

/** Gerade aufrunden (je Seite gezählte Übungen) */
export const evenUp = (n: number) => Math.ceil(n / 2) * 2;
/** Schritt beim Steigern der Wiederholungen: 2, wenn je Seite gezählt (1.51.10) */
export const repStep = (name: string) => (EXERCISES[name]?.perSide ? 2 : 1);

export function repCap(name: string): number {
  const own = EXERCISES[name]?.repCap;
  if (own) return own;
  const m = Object.entries(musclesOf(name)).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (m === "Nacken" || m === "Waden") return 30;
  if (m && ["Brust", "Rücken", "Schultern", "Bizeps", "Trizeps"].includes(m)) return 20;
  return 25;
}
export function loadedRange(name: string): string {
  if (EXERCISES[name]?.loadedReps) return EXERCISES[name].loadedReps!;
  const c = repCap(name);
  return c >= 30 ? "15-20" : c >= 25 ? "12-15" : "8-12";
}
/** Hat die Übung die Grenze erreicht (Zustand „loaded“), läuft sie mit Zusatzlast wie eine Hantelübung */
export function loadPhase(r: Resolved, st: SlotState | undefined, p: EquipmentProfile): Resolved {
  if (r.steady) return r;
  const name = r.prog === "ladder" && r.ladder ? r.ladder[r.ladder.length - 1] : r.name;
  if (!st?.loaded || r.loadable || !EXERCISES[name]?.weighted || !loadScale(p, "plate")) return r;
  const atTop = r.prog === "ladder" ? !!r.ladder && st.stage >= r.ladder.length - 1 : r.prog === "reps";
  if (!atTop) return r;
  return { ...r, name, equip: "plate", loadable: true, prog: "double", reps: r.prog === "ladder" ? r.reps : loadedRange(name), ladder: undefined };
}
const firstLoad = (p: EquipmentProfile) => stepLoad(p, "plate", 0, 1);
/** Weste aus der Ausrüstungsliste (1.52); ohne Weste die kleinste Zusatzlast */
export const vestKg = (p: EquipmentProfile) => p.vest?.find((v) => v > 0) ?? firstLoad(p);
/** Wiederholungen mit Weste, geschätzt aus denen ohne (Epley; der Anteil des Körpergewichts kürzt sich heraus) */
export const vestLanding = (reps: number, bw: number, kg: number) => Math.floor(30 * (bw * (1 + reps / 30)) / (bw + kg) - 30 + 1e-9);

export const EMPTY_STATE: SlotState = { weight: null, target: null, stage: 0, fb: [], topHits: 0, updated: "" };

/** Eine Wahrheit je Übung (1.70, Friedrich): Es zählt der jüngste Stand dieser Übung, egal an welcher Stelle und an
    welchem Ort. Liegt er in einem anderen Wiederholungsbereich, rechnet die App ihn über das geschätzte 1RM (Epley) um,
    mit dem gelernten Verhältnis der Stelle (`cal`). Frische Stellen starten vorsichtig, Stellen mit eigener Geschichte
    übernehmen die Leistung ohne Abschlag (sonst ginge bei jedem Wechsel zwischen schwerem und leichtem Tag etwas verloren).
    Leitern und Übungen ohne Gewicht bleiben an ihrer Stelle. */
export function sharedState(slots: Record<string, SlotState>, r: Resolved, env: EstimateEnv = {}): SlotState | undefined {
  const own = slots[r.key];
  if (!r.loadable || r.ladder) return own;
  let best = own;
  for (const [k, st] of Object.entries(slots)) {
    if (k === r.key || k.slice(k.indexOf("|") + 1) !== r.name || st.weight == null) continue;
    if (!best || best.weight == null || (st.updated ?? "") > (best.updated ?? "")) best = st;
  }
  if (!best || best.weight == null) return estimateFrom(slots, r, env) ?? best;
  if (best === own) return best;
  // Stufe (Leiter) und Verhältnis gehören zur Stelle, Gewicht und Wiederholungsziel zur Übung
  const borrowed: SlotState = { ...best, stage: own?.stage ?? 0 };
  const to = own?.cal ?? seedCal(own, best);
  if (to != null) borrowed.cal = to; else delete borrowed.cal;
  return rangeShift(r, borrowed, { from: best.cal ?? 1, to: to ?? 1, keep: own?.weight != null });
}
/** Startverhältnis einer Stelle mit eigener Geschichte, aber noch ohne gelerntes Verhältnis (Umstieg 1.70): eigene Leistung
    gegen die der jüngsten Stelle, wenn beide höchstens acht Wochen auseinanderliegen. So übernimmt die Stelle, was sie
    selbst gezeigt hat, und wächst ab jetzt mit der Übung. */
function seedCal(own: SlotState | undefined, best: SlotState): number | undefined {
  if (own?.weight == null || own.target == null || best.weight == null || best.target == null || !own.updated || !best.updated) return undefined;
  const days = (Date.parse(best.updated) - Date.parse(own.updated)) / 864e5;
  if (!(days >= 0 && days <= 56)) return undefined;
  const k = ((own.weight * (1 + own.target / 30)) / (best.weight * (1 + best.target / 30))) * (best.cal ?? 1);
  return Math.round(Math.min(1.2, Math.max(0.8, k)) * 1000) / 1000;
}

/* ---------- Schätzwerte (1.19, lernend seit 1.33) ---------- */

/** Was die Schätzung braucht, aber nicht in den Slots steht: Körpergewicht (für Körpergewichtsübungen als Quelle) und heute */
export interface EstimateEnv { bodyweight?: number | null; today?: string }
/** Körpergewicht: eigener Eintrag, sonst der letzte Wert aus der Testwoche (Balmung-Cup) */
export function bodyweightOf(state: Pick<AppState, "user" | "tests">): number | null {
  const bw = state.user.bodyweight;
  if (bw) return bw;
  const t = state.tests["t-bodyweight"] ?? [];
  return t[t.length - 1]?.value ?? null;
}
export const estimateEnv = (state: Pick<AppState, "user" | "tests">, today?: string): EstimateEnv => ({ bodyweight: bodyweightOf(state), today });

/** Gemessen zählt, was in den letzten 12 Wochen aktualisiert wurde */
const RECENT_DAYS = 84;
const recent = (st: SlotState, today: string) => !!st.updated && st.updated >= addDaysIso(today, -RECENT_DAYS);
const normName = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "").replace(/s$/, "");
const addDaysIso = (iso: string, n: number) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const todayIso = () => new Date().toISOString().slice(0, 10);

/** Leistung eines Stands: Gewicht × (1 + Wdh/30); Körpergewichtsübungen mit Körpergewicht × Anteil plus Zusatzlast */
export function perfOf(name: string, st: SlotState, bw?: number | null): number | null {
  if (st.target == null) return null;
  const share = TRANSFER.bodyweight?.[name];
  if (share != null) return bw ? (bw * share + (st.weight ?? 0)) * (1 + st.target / 30) : null;
  return st.weight != null ? st.weight * (1 + st.target / 30) : null;
}

/** Jüngster eigener Stand je Übungsname (über alle Stellen) */
function latestByName(slots: Record<string, SlotState>): Map<string, SlotState> {
  const out = new Map<string, SlotState>();
  for (const [k, st] of Object.entries(slots)) {
    const name = k.slice(k.indexOf("|") + 1);
    const cur = out.get(name);
    if (st.target == null || (st.weight == null && TRANSFER.bodyweight?.[name] == null)) continue;
    if (!cur || (st.updated ?? "") > (cur.updated ?? "")) out.set(name, st);
  }
  return out;
}

export interface FamilyMeasure { family: string; ref: string; ratios: Record<string, { stored: number; measured: number }> }
/** Eigene Verhältnisse je Familie: Haben mindestens zwei Übungen einer Familie eigene Stände aus den letzten 12 Wochen,
    gilt dein Verhältnis statt des hinterlegten. Bezug ist der Anker der Familie, wenn gemessen, sonst die jüngste
    gemessene Übung (mit ihrem hinterlegten Wert). */
export function ownRatios(slots: Record<string, SlotState>, today = todayIso()): FamilyMeasure[] {
  const latest = latestByName(slots);
  const out: FamilyMeasure[] = [];
  for (const [family, fam] of Object.entries(TRANSFER.families)) {
    const m = Object.keys(fam).filter((n) => { const st = latest.get(n); return !!st && st.weight != null && recent(st, today); })
      .sort((a, b) => (latest.get(b)!.updated ?? "").localeCompare(latest.get(a)!.updated ?? ""));
    if (m.length < 2) continue;
    const anchor = Object.keys(fam).find((n) => fam[n] === 1);
    const ref = anchor && m.includes(anchor) ? anchor : m[0];
    const pRef = perfOf(ref, latest.get(ref)!)!;
    const ratios: FamilyMeasure["ratios"] = {};
    for (const n of m) ratios[n] = { stored: fam[n], measured: Math.round((fam[ref] * perfOf(n, latest.get(n)!)! / pRef) * 100) / 100 };
    out.push({ family, ref, ratios });
  }
  return out;
}

export interface BridgeMeasure { from: string; to: string; stored: number; measured: number }
/** Auch Brücken lernen: Hast du die Quelle und eine Übung der Zielfamilie selbst (12 Wochen), gilt dein Verhältnis.
    In der Schätzung greift die Brücke nur, wenn die Familie selbst nichts liefert. */
export function ownBridges(slots: Record<string, SlotState>, env: EstimateEnv = {}): BridgeMeasure[] {
  const today = env.today ?? todayIso();
  const latest = latestByName(slots);
  const out: BridgeMeasure[] = [];
  for (const b of TRANSFER.bridges ?? []) {
    const src = latest.get(b.from);
    const pSrc = src && recent(src, today) ? perfOf(b.from, src, env.bodyweight) : null;
    if (!pSrc) continue;
    const fam = TRANSFER.families[b.to] ?? {};
    const member = Object.keys(fam).map((n) => ({ n, st: latest.get(n) })).filter((x) => x.st && x.st.weight != null && recent(x.st, today))
      .sort((a, c) => (c.st!.updated ?? "").localeCompare(a.st!.updated ?? ""))[0];
    if (!member) continue;
    const anchorPerf = perfOf(member.n, member.st!)! / fam[member.n];
    out.push({ from: b.from, to: b.to, stored: b.ratio, measured: Math.round((anchorPerf / pSrc) * 100) / 100 });
  }
  return out;
}

/** Startgewicht aus einer verwandten Übung schätzen (1.19, lernend 1.33). Rangfolge: eigener Stand (gar keine Schätzung)
    > gemessenes Verhältnis in der Familie (10 % Abschlag) > hinterlegtes Verhältnis (15 %) > Brücke aus einer anderen
    Familie (25 %). Wiederholungen nach Epley umgerechnet. Der eigene Stand ersetzt die Schätzung nach der ersten Einheit. */
export function estimateFrom(slots: Record<string, SlotState>, r: Resolved, env: EstimateEnv = {}): SlotState | undefined {
  if (!r.loadable || r.ladder || (r.prog !== "double" && r.prog !== "weight" && r.prog !== "topset")) return undefined;
  const entry = Object.entries(TRANSFER.families).find(([, f]) => f[r.name] != null);
  const rp = parseReps(r.reps);
  if (!entry || rp.lo == null || rp.amrap) return undefined;
  const [family, fam] = entry;
  const today = env.today ?? todayIso();
  const hi = rp.hi ?? rp.lo;
  const D = TRANSFER.discounts ?? { measured: 0.9, family: TRANSFER.discount, bridge: 0.75 };
  const make = (cap: number, discount: number, from: string, st: SlotState, how: "measured" | "family" | "bridge"): SlotState => ({
    ...EMPTY_STATE, weight: Math.round((cap / (1 + hi / 30)) * discount * 100) / 100, target: rp.lo,
    estimated: { from, kg: st.weight ?? 0, reps: st.target!, how, ...(TRANSFER.bodyweight?.[from] != null ? { bw: true } : {}) },
  });
  const latest = latestByName(slots);
  latest.delete(r.name);
  // 1. gemessenes Verhältnis: über den gemessenen Bezug der Familie
  const meas = ownRatios(slots, today).find((x) => x.family === family && !x.ratios[r.name]);
  if (meas) {
    const st = latest.get(meas.ref)!;
    return make(perfOf(meas.ref, st)! * (fam[r.name] / fam[meas.ref]), D.measured, meas.ref, st, "measured");
  }
  // 2. hinterlegtes Verhältnis: jüngster Stand der Familie
  const src = Object.keys(fam).filter((n) => latest.get(n)?.weight != null).sort((a, b) => (latest.get(b)!.updated ?? "").localeCompare(latest.get(a)!.updated ?? ""))[0];
  if (src) {
    const st = latest.get(src)!;
    return make(perfOf(src, st)! * (fam[r.name] / fam[src]), D.family, src, st, "family");
  }
  // 3. Brücke aus einer anderen Familie (jüngste Quelle); gelernte Brücke vor hinterlegter
  const learned = new Map(ownBridges(slots, env).map((b) => [`${b.from}>${b.to}`, b.measured]));
  const cands = (TRANSFER.bridges ?? []).filter((b) => b.to === family).map((b) => ({ b, st: latest.get(b.from) }))
    .filter((x) => x.st && perfOf(x.b.from, x.st, env.bodyweight) != null)
    .sort((a, c) => (c.st!.updated ?? "").localeCompare(a.st!.updated ?? ""));
  const best = cands[0];
  if (!best) return undefined;
  const ratio = learned.get(`${best.b.from}>${best.b.to}`) ?? best.b.ratio;
  return make(perfOf(best.b.from, best.st!, env.bodyweight)! * ratio * fam[r.name], D.bridge, best.b.from, best.st!, "bridge");
}

/** Gewicht in einen anderen Wiederholungsbereich umrechnen. Leistung = Gewicht × (1 + Wdh/30) (Epley, 1985).
    Vorsichtig: Das neue Gewicht ist für das obere Ende des neuen Bereichs gerechnet, gestartet wird am unteren —
    die erste Einheit ist machbar, die Rückmeldung holt den Rest in ein, zwei Einheiten auf.
    Greift, wenn das alte Ziel außerhalb liegt (darüber oder mehr als 1 darunter): Ein geborrigtes Ziel über dem
    neuen Bereich stammt aus einem anderen Ordenskontext (etwa einer Lückenleiter) und wird umgerechnet,
    statt den neuen Bereich von oben her zu eröffnen (1.40). */
export function rangeShift(r: Resolved, st: SlotState, c: { from?: number; to?: number; keep?: boolean } = {}): SlotState {
  if (st.weight == null || st.target == null || !r.loadable || (r.prog !== "double" && r.prog !== "weight" && r.prog !== "topset")) return st;
  const rp = parseReps(r.reps);
  if (rp.lo == null || rp.amrap) return st;
  const lo = rp.lo, hi = rp.hi ?? rp.lo;
  if (st.target <= hi && st.target >= lo - 1) return st;
  const e1rm = st.weight * (1 + st.target / 30) / (c.from ?? 1);
  const cap = e1rm * (c.to ?? 1);
  // Stelle mit eigener Geschichte: Leistung voll übernehmen (für das untere Ende gerechnet); frisch: vorsichtig fürs obere Ende
  const weight = Math.round((cap / (1 + (c.keep ? lo : hi) / 30)) * 100) / 100;
  return { ...st, weight, target: lo, fb: [], topHits: 0, shifted: { kg: st.weight, reps: st.target, e1rm } };
}

/** Gelerntes Verhältnis der Stelle (1.70): geschaffte Leistung gegen das umgerechnete 1RM, halb gewichtet, 0,8–1,2 */
export function calibrate(st: SlotState | undefined, entry: SessionEntry): number | undefined {
  const e1rm = st?.shifted?.e1rm;
  if (!e1rm) return st?.cal;
  const done = entry.sets.filter((x) => x.done && x.reps != null && x.weight != null);
  if (!done.length) return st?.cal;
  const fb: Feedback = entry.feedback === "zuschwer" ? "schwer" : entry.feedback ?? "ok";
  const perf = Math.min(...done.map((x) => x.weight! * (1 + (x.reps! + RIR[fb] - RIR.ok) / 30)));
  const k = (st?.cal ?? 1) * 0.5 + (perf / e1rm) * 0.5;
  return Math.round(Math.min(1.2, Math.max(0.8, k)) * 1000) / 1000;
}

/** Stand auf ein Profil übertragen, in dem es das gespeicherte Gewicht nicht gibt.
    Leistung = Gewicht × (1 + Wdh/30). Gewählt wird die schwerste Stufe, deren Wiederholungen im Bereich liegen —
    höchstens bis zur Lücken-Obergrenze (15/20); hat der Ort nichts Schwereres, darf die Zahl darüber liegen (1.41).
    Passt keine Stufe in den Bereich, kommt lieber die nächstschwerere Stufe mit Wiederholungen knapp unter dem
    Bereich, als leichteres Gewicht mit aufgeblähten Zahlen — dieselbe Leistung, höheres Gewicht. War die letzte
    Rückmeldung »leicht« oder das Ziel am oberen Ende, darf man wie bei einem normalen Sprung bis zu 3 Wiederholungen
    unter dem Bereich landen. */
export function transferState(r: Resolved, st: SlotState, p: EquipmentProfile): SlotState {
  const w = st.weight;
  if (w == null || !r.loadable || (r.prog !== "double" && r.prog !== "weight" && r.prog !== "topset")) return st;
  if (Math.abs(snapDown(p, r.equip, w) - w) < 1e-9) return st; // Gewicht gibt es hier
  const rp = parseReps(r.reps);
  if (rp.lo == null || rp.amrap) return { ...st, weight: snapDown(p, r.equip, w) };
  const lo = rp.lo, hi = rp.hi ?? lo;
  const t = st.target ?? lo;
  const perf = w * (1 + t / 30);
  // Obergrenze der Umrechnung: Bereichsoberende, großzügigst TRANSFER_CAP — nie aufgeblähte Zahlen (1.41)
  const repCap = Math.max(hi, TRANSFER_CAP);
  const lastFb = st.fb[st.fb.length - 1];
  const ready = lastFb === "leicht" || lastFb === "sehrleicht" || t >= hi;
  const floor = r.prog === "double" && ready ? landFloor(r.name, lo) : lo;
  const down = snapDown(p, r.equip, w);
  const cands = [stepLoad(p, r.equip, w, 2), stepLoad(p, r.equip, w, 1), down].filter((x, i, a) => a.indexOf(x) === i).sort((a, b) => b - a);
  const need = (c: number) => Math.ceil(30 * (perf / c) - 30 - 1e-9);
  // Erst eine Stufe, deren Wiederholungen im Bereich (bis zur Obergrenze) liegen — schwerste zuerst.
  // Über der Obergrenze nur, wenn der Ort keine schwerere Stufe hat: Dann ist die höhere Zahl die einzige
  // Form desselben Reizes (etwa eine einzelne Kettlebell zuhause) und MOVE_CAP begrenzt sie (1.41).
  // Bei großen Sprüngen lieber schnell aufs höhere Gewicht, die Wiederholungen dafür unter dem Bereich (Friedrich, 1.49):
  // Eine schwerere Stufe zählt, sobald die Leistung dort mindestens lo − 3 trägt, auch ohne „leicht“ zuletzt.
  // Nur, wenn leichter nichts im Bereich bleibt — sonst zählt die leichtere Stufe mit mehr Wiederholungen (Ortswechsel).
  const fitsBelow = cands.some((c) => c <= w && need(c) >= floor && need(c) <= hi);
  const bigJump = (c: number) => !fitsBelow && c > w && r.prog === "double" && c / w - 1 > FIXED_GAP && need(c) >= landFloor(r.name, lo) && lastFb !== "schwer" && lastFb !== "zuschwer";
  for (const c of cands) {
    if (c > w && !ready && !bigJump(c)) continue;
    // Nach einer harten Einheit nie schwerer, auch wenn die Mindestzahl es erlaubte (1.52)
    if (c > w && (lastFb === "schwer" || lastFb === "zuschwer")) continue;
    const n = bigJump(c) ? Math.max(landFloor(r.name, lo), Math.min(need(c), hi)) : need(c);
    if ((n >= floor || bigJump(c)) && (r.prog !== "double" || n <= repCap || nextLoad(p, r.equip, c) == null)) return { ...st, weight: c, target: r.prog === "double" ? n : lo };
  }
  // Dann lieber die nächstschwerere Stufe knapp unter dem Bereich als leichteres Gewicht mit mehr Wiederholungen
  // als der Obergrenze: dieselbe Leistung, höheres Gewicht. Mindestens das halbe untere Bereichsende, und nicht
  // nach einer harten Einheit (Friedrich, 1.41).
  if (r.prog === "double" && lastFb !== "schwer") {
    const under = cands.filter((c) => c > w).find((c) => { const n = need(c); return n >= Math.max(1, Math.round(lo / 2)) && n < floor; });
    if (under != null) return { ...st, weight: under, target: need(under) };
  }
  // Nichts passt: schwerste Stufe unterhalb, Ziel an der Obergrenze — vorsichtig, die Rückmeldung justiert
  return { ...st, weight: down, target: Math.min(t, repCap) };
}

/** Päckchen-Anker (1.42): Ein Leiter-Slot ohne eigenen Stand startet eine Stufe höher, wenn das eigene
    Päckchen über dem Wiederholungsbereich liegt (etwa Ring Row, Päckchen 15, Bereich 8–10).
    Gilt nur frisch — was jemand an der Leiter schon geleistet hat, bleibt, wo es ist. */
export function packetStage(r: Resolved, st: SlotState | undefined, packets?: Record<string, number>): number | null {
  if (r.prog !== "ladder" || !r.ladder || r.ladder.length < 2 || st?.target != null) return null;
  // Päckchen heißen wie in den Bestien („Ring Rows“): Name ohne Plural und Satzzeichen vergleichen
  const n = packets?.[r.name] ?? Object.entries(packets ?? {}).find(([k]) => normName(k) === normName(r.name))?.[1];
  const rp = parseReps(r.reps);
  const hi = rp.hi ?? rp.lo;
  if (!n || hi == null || n <= hi) return null;
  return Math.min((r.ladderStart ?? 0) + 1, r.ladder.length - 1);
}

/** Übertrag auf Leitern (1.44): Zug-Vermögen in Körpergewicht (Epley-1RM) aus Klimmzug-Test, Klimmzügen im Log
    (letzte 26 Wochen) und eigenem Päckchen einer Rudern-Stufe (Päckchen ≈ 60 % des Maximums). null ohne Daten. */
export function pullCapacity(state: Pick<AppState, "tests" | "sessions" | "packets">, today: string): number | null {
  const L = TRANSFER.ladders ?? {};
  const from = addDaysIso(today, -182);
  const caps: number[] = [];
  const t = (state.tests["t-pullups"] ?? []).filter((x) => x.date >= from).sort((a, b) => a.date.localeCompare(b.date)).pop();
  if (t && t.value > 0) caps.push((L["Pull-Up"] ?? 0.95) * (1 + t.value / 30));
  for (const s of state.sessions) {
    if (!s.done || s.date < from) continue;
    for (const e of Object.values(s.entries)) {
      const share = L[e.name];
      if (share == null || e.name.includes("Ring Row")) continue;
      for (const x of e.sets) if (x.done && x.reps && !x.weight) caps.push(share * (1 + x.reps / 30));
    }
  }
  for (const [name, n] of Object.entries(state.packets ?? {})) {
    const k = Object.keys(L).find((x) => normName(x) === normName(name));
    if (k && n > 0) caps.push(L[k] * (1 + n / 0.6 / 30));
  }
  return caps.length ? Math.max(...caps) : null;
}
/** Stufe aus dem Zug-Vermögen: nur nach oben und nur, wenn die aktuelle Stufe klar zu leicht ist (erwartetes Maximum
    mehr als 8 über dem Bereich). Dann die leichteste Stufe, deren Maximum höchstens 5 über dem Bereich liegt, sonst die letzte. */
export function capStage(r: Resolved, st: SlotState | undefined, cap: number | null): { stage: number; reps: number } | null {
  const L = TRANSFER.ladders ?? {};
  if (cap == null || r.prog !== "ladder" || !r.ladder || r.ladder.length < 2 || !r.ladder.every((n) => L[n] != null)) return null;
  const rp = parseReps(r.reps);
  const hi = rp.hi ?? rp.lo;
  if (hi == null) return null;
  const pred = (i: number) => Math.round(30 * (cap / L[r.ladder![i]] - 1));
  const cur = Math.min(Math.max(st?.stage ?? 0, r.ladderStart ?? 0), r.ladder.length - 1);
  if (pred(cur) <= hi + 8) return null;
  let i = cur + 1;
  while (i < r.ladder.length - 1 && pred(i) > hi + 5) i++;
  i = Math.min(i, r.ladder.length - 1);
  // Schon auf der höchsten Stufe: nichts umstellen, der eigene Stand gilt (1.51.4; vorher sprang das Ziel auf den Bereichsanfang)
  if (i <= cur) return null;
  return { stage: i, reps: pred(i) };
}

const pairOnly = (name: string) => !!EXERCISES[name]?.needs?.includes("kbpair");
/** Ersatzstufe ohne Gerät (1.87): Faktor der aktuellen Leiterstufe, 1 = Originalübung */
export function rungScale(r: Resolved, stage: number): number {
  return r.ladderScale?.[stage] ?? 1;
}

export function suggest(r0: Resolved, st0: SlotState | undefined, weekInBlock = 1, p0?: EquipmentProfile): Suggestion {
  const p = p0 && pairProfile(p0, pairOnly(r0.name));
  const s0 = st0 && p ? transferState(r0, st0, p) : st0 ?? EMPTY_STATE;
  const stage = r0.ladder ? Math.min(Math.max(s0.stage, r0.ladderStart ?? 0), r0.ladder.length - 1) : 0;
  // Ersatzstufe: gleiche Stufe, Bereich und Ziel ×Faktor, der gespeicherte Stand bleibt unberührt
  const k = rungScale(r0, stage);
  const r = k !== 1 ? { ...r0, reps: scaleReps(r0.reps, k) } : r0;
  const s = k !== 1 && s0.target != null ? { ...s0, target: Math.round(s0.target * k) } : s0;
  const rp = parseReps(r.reps);
  const name = r.ladder ? r.ladder[stage] : r.name;
  let targetReps: number | null = null;
  let repsLabel = r.reps;
  let hint = "";
  let gap: string | undefined;
  let jumpTo: number | null = null;
  const w0 = r.loadable ? s.weight : null;

  if (r.prog === "double" || r.prog === "ladder") {
    if (rp.lo !== null) {
      const hi = rp.hi ?? rp.lo;
      // Anderer Ort mit leichterer Last (z. B. Studio 24 kg, zuhause nur 20 kg): mehr Wiederholungen statt gleicher Zahl.
      // Der Ort hat keine schwerere Stufe (sonst hätte die Umrechnung sie genommen), darum gilt hier MOVE_CAP (1.41).
      const moved = st0 && s !== st0 && st0.weight != null && w0 != null && w0 < st0.weight && (s.target ?? 0) > hi ? Math.min(s.target!, Math.max(hi, MOVE_CAP)) : 0;
      // Letzte Leiterstufe ohne Zusatzlast: weiter mit Wiederholungen, ohne Obergrenze (1.51.4, wie 1.50 bei Hanteln)
      const lastRung = r.prog === "ladder" && !!r.ladder && stage >= r.ladder.length - 1 && !(EXERCISES[name]?.weighted && p && loadScale(p, "plate"));
      const ceil = lastRung ? Infinity : Math.max(moved, p && w0 != null && r.prog === "double" ? gapCeiling(p, r.equip, w0, rp.lo, hi, name) : hi);
      // Schon über der Obergrenze (etwa 28 Wdh mit 4 kg): gleich aufs nächste Gewicht, Wiederholungen darunter (1.49)
      const up = r.prog === "double" && p && w0 != null && !moved && (s.target ?? 0) > ceil ? nextLoad(p, r.equip, w0) : null;
      if (up) {
        const land = landingReps(w0!, s.target!, s.fb[s.fb.length - 1] ?? "ok", up.next, rp.lo, name);
        jumpTo = up.next;
        targetReps = land;
        repsLabel = `${land}${hi > land ? `–${hi}` : ""}${rp.suffix}`;
        gap = `Großer Sprung: ${fmtKg(up.next)} kg statt ${fmtKg(w0!)} kg, erst ${land} Wdh, dann zurück in den Bereich`;
      } else {
        targetReps = Math.min(ceil, Math.max(landFloor(name, rp.lo), s.target ?? rp.lo));
        const from = Math.min(rp.lo, targetReps);
        repsLabel = `${from}${!Number.isFinite(ceil) ? "+" : ceil > from ? `–${ceil}` : ""}${rp.suffix}`;
        const n = ceil > hi && p && w0 != null ? nextLoad(p, r.equip, w0) : null;
        if (n) gap = `→ bis ${r.sets} × ${ceil}, dann ${fmtKg(n.next)} kg`;
        else if (ceil > hi && p && w0 != null) gap = "Schwerer gibt es hier nicht: weiter mit Wiederholungen";
      }
    }
  } else if ((r.prog === "weight" || r.prog === "topset") && rp.lo !== null && !rp.amrap) {
    const ceil = p && w0 != null ? fixedCeiling(p, r.equip, w0, rp.lo) : rp.lo;
    targetReps = Math.min(ceil, Math.max(rp.lo, s.target ?? rp.lo));
    repsLabel = `${rp.lo}${ceil > rp.lo ? `–${ceil}` : ""}${rp.suffix}`;
    const n = ceil > rp.lo && p && w0 != null ? nextLoad(p, r.equip, w0) : null;
    if (n) gap = `→ bei „OK“ +1 Wdh bis ${r.sets} × ${ceil}, dann ${fmtKg(n.next)} kg`;
  } else if (r.prog === "reps") {
    if (rp.amrap && r.calibrate && s.target) {
      // Eingemessen (1.52): feste Zahl statt AMRAP
      targetReps = s.target;
      repsLabel = `${s.target}`;
    } else if (rp.amrap) {
      repsLabel = s.target ? `AMRAP (zuletzt ${s.target})` : r.calibrate ? "AMRAP zum Einmessen" : rp.minus ? `AMRAP, ${rp.minus} in Reserve` : "AMRAP";
    } else if (rp.lo !== null) {
      targetReps = Math.max(rp.lo, s.target ?? rp.lo);
      repsLabel = `${targetReps}${rp.suffix}`;
    }
  }

  if (targetReps === null && rp.lo !== null && !rp.amrap) targetReps = rp.lo;
  const weight = r.loadable ? jumpTo ?? s.weight : null;
  const backoff: number | null = null; // Back-off-Last rechnet backoffLoad() mit dem Profil
  if (weight == null && r.loadable) hint = "Startgewicht wählen";
  if (s.estimated && weight != null) {
    const e = s.estimated;
    const src = e.bw ? `${e.from} mit Körpergewicht${e.kg ? ` + ${fmtKg(e.kg)} kg` : ""} × ${e.reps}` : `${e.from} (${fmtKg(e.kg)} kg × ${e.reps})`;
    hint = `Schätzung aus ${src}${e.how === "measured" ? ", nach deinem gemessenen Verhältnis" : e.how === "bridge" ? ", entfernt verwandt" : ""}, vorsichtig angesetzt. Passt es nicht, trag dein Gewicht ein.`;
  }
  if (s.shifted && weight != null) hint = `Umgerechnet aus deinem letzten Stand dieser Übung, ${fmtKg(s.shifted.kg)} kg × ${s.shifted.reps}. Die Rückmeldung justiert.`;

  let seconds: number | null = null;
  if (r.kind === "hold") seconds = r.prog === "hold" || r.prog === "ladder" ? Math.max(r.hold ?? 20, s.target ?? r.hold ?? 20) : r.hold ?? 20;
  let minutes: number | null = null;
  if (r.kind === "timer") minutes = r.prog === "minutes" ? Math.min(r.max ?? 999, Math.max(r.minutes ?? 10, s.target ?? r.minutes ?? 10)) : r.minutes ?? 10;
  void weekInBlock;
  // Ohne Steigerung (2.5): genau die eingetragene Vorgabe
  if (r.steady && rp.lo !== null) { targetReps = rp.hi ?? rp.lo; repsLabel = r.reps; gap = undefined; }
  // Je Seite gezählt (Archer-Varianten, 1.51.10): Wiederholungen immer gerade (beide Seiten gleich)
  if (targetReps != null && EXERCISES[name]?.perSide) targetReps = evenUp(targetReps);
  return { name, stage, weight, backoff, targetReps, repsLabel, seconds, minutes, hint, gap };
}

export function backoffLoad(p: EquipmentProfile, r: Resolved, top: number): number {
  return snapDown(p, r.equip, top * 0.9);
}

/** Nach der Einheit: neuen Zustand berechnen */
export function advance(r: Resolved, st: SlotState | undefined, entry: SessionEntry, p0: EquipmentProfile, today: string, bw?: number | null): SlotState {
  const p = pairProfile(p0, pairOnly(r.name));
  const s: SlotState = { ...(st ?? EMPTY_STATE), fb: [...(st?.fb ?? [])] };
  const cal = calibrate(st, entry);
  if (cal != null && cal !== 1) s.cal = cal; else delete s.cal;
  delete s.shifted;
  delete s.estimated;
  if (r.ladder && (r.ladderStart ?? 0) > s.stage) s.stage = r.ladderStart!; // Skillcheck: Leiter startet höher
  if (r.ladder && entry.stage != null && entry.stage > s.stage) s.stage = Math.min(entry.stage, r.ladder.length - 1); // Päckchen-Anker (1.42): die gezeigte Stufe zählt
  // Ersatzstufe ohne Gerät (1.87): Stufe und Ziel bleiben, damit die Originalübung am nächsten Ort dort weitermacht
  if (r.ladder && rungScale(r, Math.min(s.stage, r.ladder.length - 1)) !== 1) {
    s.fb = [...s.fb, entry.feedback ?? "ok"].slice(-5);
    s.updated = today;
    return s;
  }
  const fb0: Feedback = entry.feedback ?? "ok";
  // „Zu schwer“ wirkt wie „Schwer“; die verfehlte Zahl steckt in den Sätzen (letzter Satz nachgefragt)
  const fb: Feedback = fb0 === "zuschwer" ? "schwer" : fb0;
  const prevFb = s.fb[s.fb.length - 1] === "zuschwer" ? "schwer" : s.fb[s.fb.length - 1];
  s.fb = [...s.fb, fb0].slice(-5);
  s.updated = today;
  const done = entry.sets.filter((x) => x.done);
  if (!done.length) return s;
  const rp = parseReps(r.reps);
  const repsDone = done.map((x) => x.reps ?? 0);
  const minReps = Math.min(...repsDone);
  const twiceHard = fb === "schwer" && prevFb === "schwer";
  const usedW = [...done].reverse().find((x) => x.weight != null)?.weight ?? s.weight;
  // Feste Einheit ohne Steigerung (2.5): nur das Gewicht merken
  if (r.steady) { s.weight = usedW; s.target = null; return s; }
  const allDone = done.length >= entry.sets.length;

  // Weste getragen (gemeinsame Weste im Superset): ab jetzt läuft die Übung mit Zusatzlast (1.52)
  if (r.equip === "plate" && EXERCISES[r.name]?.equip === "bodyweight" && (usedW ?? 0) > 0) s.loaded = true;
  switch (r.prog) {
    case "double": {
      if (r.loadable && usedW != null) {
        s.weight = usedW;
        const lo = rp.lo ?? 0;
        const hi = rp.hi ?? lo;
        const ceil = gapCeiling(p, r.equip, usedW, lo, hi, r.name);
        const extended = ceil > hi;
        const allTop = allDone && repsDone.every((x) => x >= ceil);
        const jump = (n: number) => {
          s.weight = stepLoad(p, r.equip, usedW, n);
          // Keine schwerere Stufe: nicht zurück auf lo, sondern oben halten (1.49.1)
          s.target = s.weight > usedW ? landingReps(usedW, minReps, fb, s.weight, lo, r.name) : Math.max(lo, Math.min(ceil, minReps));
        };
        // Satz deutlich verfehlt: 2 oder mehr Wiederholungen unter dem Ziel (bzw. dem unteren Ende) → eine Stufe runter
        // Maßstab ist das Ziel, das wirklich vorgegeben war (nach Ortsumrechnung oder Sprung, 1.52.2) — nicht der
        // gespeicherte Stand: Wer 8 kg × 9 nach einer Umrechnung schafft, hat nicht 3 unter 12 verfehlt.
        const shown = st ? suggest(r, st, 1, p).targetReps : null;
        const aim = Math.min(lo, shown ?? st?.target ?? lo);
        // 1.65 (Friedrich, Lateral Raise 8 kg × 9 bei 12–15): Ist die nächstleichtere Last ein großer Sprung (über 10 %),
        // hat nicht verfehlt, wer noch im Landebereich liegt (ab landFloor: kleine Muskeln 8, sonst 6) — er arbeitet sich
        // mit dem Gewicht in den Bereich hoch, statt auf 5 kg zurück und dann bis 30 Wiederholungen. Bei feinen Stufen wie bisher.
        const bigDrop = stepLoad(p, r.equip, usedW, -1) < usedW * 0.9;
        const missed = rp.lo !== null && minReps <= aim - 2 && (!bigDrop || minReps < landFloor(r.name, lo));
        if (twiceHard) { s.weight = snapDown(p, r.equip, usedW * 0.95); s.target = rp.lo; }
        else if (missed) { s.weight = stepLoad(p, r.equip, usedW, -1); s.target = lo; }
        else if (allTop && fb !== "schwer") jump(fb === "sehrleicht" && !extended ? 2 : 1);
        else if (!extended && fb === "sehrleicht") jump(2);
        else if (!extended && fb === "leicht") jump(1);
        // Wiederholungsphase: „OK“ und „Leicht“ +1, „Sehr leicht“ +2, „Schwer“ gleiches Ziel
        else if (extended && (fb === "leicht" || fb === "sehrleicht")) s.target = Math.min(ceil, Math.max(lo, minReps + (fb === "sehrleicht" ? 2 : 1)));
        else if (rp.lo !== null) s.target = Math.min(ceil, Math.max(landFloor(r.name, lo), minReps + (fb === "schwer" ? 0 : 1)));
      }
      break;
    }
    case "weight":
    case "topset": {
      const w = r.prog === "topset" ? (done[0].weight ?? s.weight) : usedW;
      if (w == null) break;
      s.weight = w;
      const n = r.prog === "topset" ? Math.max(1, r.step) : 1;
      const lo = rp.lo;
      const fc = lo !== null && !rp.amrap ? fixedCeiling(p, r.equip, w, lo) : null;
      const cur = s.target ?? lo ?? 0;
      if (twiceHard) { s.weight = snapDown(p, r.equip, w * 0.95); s.target = lo; }
      else if (fc != null && lo != null && fc > lo && (fb === "ok" || fb === "leicht" || fb === "sehrleicht") && cur < fc) {
        s.weight = snapNearest(p, r.equip, w);
        s.target = Math.min(fc, cur + (fb === "sehrleicht" ? 2 : 1));
      }
      else if (fb === "sehrleicht") { s.weight = stepLoad(p, r.equip, w, fc != null && fc > (lo ?? 0) ? n : 2 * n); s.target = lo; }
      else if (fb === "ok" || fb === "leicht") { s.weight = stepLoad(p, r.equip, w, n); s.target = lo; }
      else s.weight = snapNearest(p, r.equip, w);
      break;
    }
    case "reps": {
      // Einmessen (1.52): das erste AMRAP setzt die feste Zahl auf den schwächsten Satz, danach normal weiter
      if (rp.amrap && r.calibrate && s.target == null) { s.target = minReps; break; }
      if (rp.amrap && !r.calibrate) { s.target = Math.max(...repsDone); break; }
      // Vom tatsächlich Geschafften aus: 2 × 20 bei Ziel 15 → nächstes Ziel 21, nicht 16. „Sehr leicht“ +2, „Schwer“ hält.
      const tgt = s.target ?? rp.lo ?? 0;
      if (allDone && minReps >= tgt) s.target = fb === "schwer" ? minReps : minReps + (r.step || 1) * (fb === "sehrleicht" ? 2 : 1);
      else s.target = tgt;
      // Mit Weste weiter, sobald man mit ihr auf der Mindestzahl landet (1.52; im Superset entscheiden beide gemeinsam,
      // das regelt items.ts). Ohne Körpergewicht wie bisher erst über der Wiederholungsgrenze.
      const vLand = bw && !r.inSuperset ? vestLanding(s.target, bw, vestKg(p)) : -1;
      if (EXERCISES[r.name]?.weighted && loadScale(p, "plate") && bw && !r.inSuperset && vLand >= landFloor(r.name, rp.lo ?? 8)) {
        s.loaded = true;
        s.weight = vestKg(p);
        s.target = vLand;
      } else if (EXERCISES[r.name]?.weighted && s.target > repCap(r.name) && loadScale(p, "plate")) {
        s.loaded = true;
        s.weight = firstLoad(p);
        s.target = parseReps(loadedRange(r.name)).lo;
      }
      break;
    }
    case "ladder": {
      if (!r.ladder) break;
      if (r.kind === "hold") {
        const cur = s.target ?? r.hold ?? 20;
        const cap = r.max ?? (r.hold ?? 20) * 2;
        if (twiceHard) { s.stage = Math.max(0, s.stage - 1); s.target = r.hold ?? 20; s.topHits = 0; }
        else if (allDone && fb !== "schwer") {
          if (cur >= cap && s.stage < r.ladder.length - 1) { s.stage += 1; s.target = r.hold ?? 20; }
          else s.target = Math.min(cap, cur + 5);
        }
        break;
      }
      const top = rp.hi ?? rp.lo ?? 0;
      const allTop = allDone && (r.kind === "timer" || repsDone.every((x) => x >= top));
      if (twiceHard) { s.stage = Math.max(0, s.stage - 1); s.topHits = 0; s.target = rp.lo; }
      else if (allTop && fb !== "schwer") {
        s.topHits += 1;
        if (s.topHits >= 2 && s.stage < r.ladder.length - 1) { s.stage += 1; s.topHits = 0; s.target = rp.lo; }
        else if (s.stage >= r.ladder.length - 1 && EXERCISES[r.ladder[s.stage]]?.weighted && loadScale(p, "plate") && bw && !r.inSuperset
          && vestLanding(minReps, bw, vestKg(p)) >= landFloor(r.ladder[s.stage], rp.lo ?? 8)) {
          // Letzte Stufe: mit Weste weiter, sobald sie auf der Mindestzahl landet (1.52)
          s.loaded = true; s.topHits = 0; s.weight = vestKg(p); s.target = vestLanding(minReps, bw, vestKg(p));
        }
        else if (s.topHits >= 2 && EXERCISES[r.ladder[s.stage]]?.weighted && loadScale(p, "plate")) {
          // Letzte Stufe zweimal oben: dieselbe Übung mit Zusatzlast
          s.loaded = true; s.topHits = 0; s.weight = firstLoad(p); s.target = rp.lo;
        }
        // Letzte Stufe ohne Zusatzlast: vom Geschafften weiter, keine Obergrenze (1.51.4)
        else s.target = s.stage >= r.ladder.length - 1 && !(EXERCISES[r.ladder[s.stage]]?.weighted && loadScale(p, "plate")) ? Math.max(top, minReps + repStep(r.ladder[s.stage]) * (fb === "sehrleicht" ? 2 : 1)) : top;
      } else {
        s.topHits = 0;
        if (rp.lo !== null) s.target = Math.min(top, Math.max(rp.lo, minReps + 1));
      }
      break;
    }
    case "hold": {
      const cur = s.target ?? r.hold ?? 20;
      if (allDone && fb !== "schwer") s.target = Math.min(r.max ?? 999, cur + (r.step || 5));
      else s.target = cur;
      break;
    }
    case "minutes": {
      const cur = s.target ?? r.minutes ?? 10;
      if (fb !== "schwer") s.target = Math.min(r.max ?? 999, cur + (r.step || 5));
      else s.target = cur;
      break;
    }
  }
  return s;
}

/* ---------- Trend (1.28): steigt, hält oder gibt nach ---------- */

/** Bestes Satzprodukt einer Übung: Gewicht × (1 + Wdh/30); ohne Gewicht die Wiederholungen, ohne beides die Sekunden */
export function bestProduct(e: SessionEntry): number | null {
  const done = e.sets.filter((x) => x.done);
  if (!done.length) return null;
  return Math.max(...done.map((x) => (x.weight ? x.weight * (1 + (x.reps ?? 0) / 30) : x.reps ? x.reps : x.seconds ?? 0)));
}

/** Vergleich zweier Einheiten derselben Übung über das beste Satzprodukt */
export function trendOf(prev: SessionEntry, cur: SessionEntry): "up" | "held" | "down" {
  const p = bestProduct(prev) ?? 0, c = bestProduct(cur) ?? 0;
  return c > p + 1e-6 ? "up" : c < p - 1e-6 ? "down" : "held";
}

/** Kernübungen, deren letzte Einheit (ab `since`) gegenüber der davor nachgegeben hat — ein Signal für die Entlastung */
export function coreDowns(state: AppState, focus: Focus, since: string): string[] {
  const core = coreIds(focus);
  const hist = new Map<string, { date: string; e: SessionEntry }[]>();
  for (const s of state.sessions) if (s.done) for (const e of Object.values(s.entries)) {
    if (!core.has(e.slotId) || e.prog === "none" || !e.sets.some((x) => x.done)) continue;
    hist.set(e.name, [...(hist.get(e.name) ?? []), { date: s.date, e }]);
  }
  const out: string[] = [];
  for (const [name, h] of hist) {
    const xs = h.sort((a, b) => a.date.localeCompare(b.date)).slice(-2);
    if (xs.length === 2 && xs[1].date >= since && trendOf(xs[0].e, xs[1].e) === "down") out.push(name);
  }
  return out;
}
const coreIds = (focus: Focus): Set<string> => {
  const core = new Set<string>();
  for (const r of Object.values(focus.roles)) for (const b of r.blocks) {
    const slots = b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : b.type === "contrast" ? [b.heavy, b.explosive] : [];
    for (const sl of slots) if (sl.core) core.add(sl.id);
  }
  return core;
};

/** Kernübungen (Slots mit `core`), die in zwei Einheiten nacheinander nachgegeben haben (Gewicht oder Wiederholungen
    runter). Einzelne schwache Tage bleiben still. `since`: nur Einheiten ab diesem Datum zählen für den letzten Rückgang. */
export function slippingCore(state: AppState, focus: Focus, since?: string): string[] {
  const core = coreIds(focus);
  const out: string[] = [];
  const hist = new Map<string, { date: string; e: SessionEntry }[]>();
  for (const s of state.sessions) if (s.done) for (const e of Object.values(s.entries)) {
    if (!core.has(e.slotId) || e.prog === "none" || !e.sets.some((x) => x.done)) continue;
    hist.set(e.name, [...(hist.get(e.name) ?? []), { date: s.date, e }]);
  }
  for (const [name, h] of hist) {
    const xs = h.sort((a, b) => a.date.localeCompare(b.date)).slice(-3);
    if (xs.length < 3 || (since && xs[2].date < since)) continue;
    if (trendOf(xs[0].e, xs[1].e) === "down" && trendOf(xs[1].e, xs[2].e) === "down") out.push(name);
  }
  return out;
}
