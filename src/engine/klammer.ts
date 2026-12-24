/* Klammern (seit 1.0): Eine kleine Handvoll übergeordneter Ziel-Klammern hält das Leitziel über 8–16 Wochen,
   die Orden darin liefern die Variation. Drei Ebenen: Lebensabschnitte (Zeit und Alltagslast, gehören dem Nutzer) →
   Klammern (Leitziel, Kalorien, Testwoche am Ende) → Orden (1–3 je Klammer nach Länge).
   - Platzierung: Klammern rasten an Abschnittsgrenzen ein, mit ±1–2 Wochen Spielraum; sie dürfen Abschnitte
     überspannen, ein langer Abschnitt trägt zwei.
   - Ordenswahl: Zielbindung (trägt der Orden die Leitachse), Variation (anderer Orden als zuvor), Verlauf
     (Aufbau früh, Umwandlung und Zuspitzung spät — kuratiert in klammern.json).
   - Kalorien je Klammer, Rangfolge: Last (kein Defizit bei hoher Last oder Dauerlast) → Kalender (Winter
     Überschuss, Sommer Defizit) → Reise (Erhaltung, kohlenhydratbetont) → Grundmodus der Klammer.
   - Pins: Was der Nutzer von Hand setzt (Orden, Kalorien, Klammer-Art), bleibt beim Neuplanen stehen.
   Technisch ist eine Klammer eine Gruppe von Phasen mit gemeinsamer `meso`-Id und `klammer`-Art. */
import { ELAN_K, elanScore } from "./elan";
import { FOCI, FOCUS_BY_ID, KLAMMERN, KLAMMER_BY_ID } from "../data";
import type { AppState, AxisId, Focus, Kcal, KlammerDef, KlammerId, Load, PlanBlock, Section } from "../types";
import { DEFAULT_TEST_POLICY } from "../types";
import { goalVector, type AxisId as BalanceAxisId } from "./balance";
import { AXIS_ORDER, orderProfile } from "./axes";
import { primaryAxis } from "./kcal";
import { addDays, fitScore, isTestBlock, mondayOf, parseIso, TEST_BLOCK, trainingDays } from "./plan";
import { loadOfWindow, setTestWeek, testAfter, travelOfWindow } from "./stack";
import { timeBias, type Aim, type DeficitWeights } from "./sequence";

/** Länge einer Klammer in Wochen, Testwoche eingeschlossen */
/** Kalender: Winter (Aufbau, Überschuss) und Sommer (Defizit-Fenster) */
const WINTER = [11, 12, 1], SUMMER = [5, 6, 7, 8];
export const KL_MIN = 8, KL_MAX = 16, KL_TARGET = 13;
/** Dauerlast: So viele Wochen mittlere oder hohe Last am Stück, und mittlere Last zählt als hohe */
export const DAUERLAST_WEEKS = 8;

const byStart = <T extends { start: string }>(x: T[]): T[] => [...x].sort((a, b) => a.start.localeCompare(b.start));
const weeksLeft = (a: string, b: string) => Math.floor(((parseIso(b).getTime() - parseIso(a).getTime()) / 864e5 + 1) / 7);
const monthOf = (iso: string) => parseIso(iso).getMonth() + 1;
/** Anteil der Wochen eines Fensters, die in den genannten Monaten liegen (Saison nach Anteil statt nach Fenstermitte) */
export const monthShare = (a: string, b: string, months: number[]) => {
  let n = 0, hit = 0;
  for (let d = a; d <= b; d = addDays(d, 7)) { n++; if (months.includes(monthOf(d))) hit++; }
  return n ? hit / n : 0;
};
const midOf = (a: string, b: string) => addDays(a, Math.round((parseIso(b).getTime() - parseIso(a).getTime()) / 864e5 / 2));

/** Anzeigename eines Zeichens (1.61.3, Friedrich: keine Tiere mehr, nur der Fokus): „Muskelaufbau“, „Kraft“, „Kondition“ … */
export const klammerName = (id: KlammerId | undefined) => {
  const k = id ? KLAMMER_BY_ID[id] : undefined;
  return k ? k.name : id ?? "";
};

/* ---------- Last je Woche, mit Dauerlast ---------- */

/** Effektive Alltagslast je Woche (Montag → Last): Abschnittslast, mittlere Last wird nach DAUERLAST_WEEKS Wochen
    ohne ruhigen Abschnitt zur hohen. Ohne Abschnitte: leer (dann gilt die Last der Phase). */
export function effectiveLoads(sections: Section[] | undefined): Map<string, Load> {
  const out = new Map<string, Load>();
  // Dauerlast zählt nur zusammenhängende Wochen mittlerer Last: Hohe Last ist ohnehin hoch, niedrige setzt zurück.
  // (Modelljahre 1.3: Mit hoher Last im Zähler wurde jede Semesterpause zur Dauerlast — Defizite waren nie planbar.)
  let run = 0;
  for (const s of byStart(sections ?? [])) {
    for (let d = mondayOf(s.start); d <= s.end; d = addDays(d, 7)) {
      run = s.load === "medium" ? run + 1 : 0;
      out.set(d, s.load === "medium" && run > DAUERLAST_WEEKS ? "high" : s.load);
    }
  }
  return out;
}

/** Ist das Fenster überwiegend (mehr als die Hälfte der Wochen) effektiv hoch belastet? */
export function hasHighLoad(eff: Map<string, Load>, start: string, end: string, fallback: Load): boolean {
  if (!eff.size) return fallback === "high";
  let hi = 0, n = 0;
  for (let d = mondayOf(start); d <= end; d = addDays(d, 7)) { n++; if (eff.get(d) === "high") hi++; }
  return n > 0 && hi * 2 > n;
}

/* ---------- Platzierung ---------- */

/** Längste Hirsch-Atempause in Wochen */
export const HIRSCH_MAX = 6;

export interface Window { start: string; end: string; weeks: number }

/** Klammer-Fenster ab `from` bis `endOf`: Schnitte möglichst auf Abschnittsgrenzen (±2 Wochen Spielraum),
    Längen 8–16 Wochen, Ziel um 13. Kürzer als 8 Wochen: ein einziges Fenster. */
export function placeWindows(sections: Section[], from: string, endOf: string): Window[] {
  const N = weeksLeft(from, endOf);
  if (N <= 0) return [];
  if (N < KL_MIN) return [{ start: from, end: addDays(from, 7 * N - 1), weeks: N }];
  const bounds = [...new Set(byStart(sections).map((s) => Math.round((parseIso(mondayOf(s.start)).getTime() - parseIso(from).getTime()) / (7 * 864e5))).filter((i) => i > 0 && i < N))];
  const cut = (j: number) => {
    if (j === N) return 0;
    const d = bounds.length ? Math.min(...bounds.map((b) => Math.abs(b - j))) : 99;
    // Exakt auf der Grenze ist deutlich besser als daneben: Ein Zeichen soll keinen Abschnitt anschneiden, wo es nicht muss
    return d === 0 ? 0 : d <= 2 ? d * 1.5 : 4;
  };
  const dp: number[] = Array(N + 1).fill(Infinity);
  const back: number[] = Array(N + 1).fill(-1);
  dp[0] = 0;
  for (let j = KL_MIN; j <= N; j++) {
    for (let L = KL_MIN; L <= KL_MAX; L++) {
      const i = j - L;
      if (i < 0 || dp[i] === Infinity) continue;
      const c = dp[i] + cut(j) + Math.abs(L - KL_TARGET) * 0.25;
      if (c < dp[j]) { dp[j] = c; back[j] = i; }
    }
  }
  const out: Window[] = [];
  for (let j = N; j > 0 && back[j] >= 0; j = back[j]) {
    const i = back[j];
    out.unshift({ start: addDays(from, 7 * i), end: addDays(from, 7 * j - 1), weeks: j - i });
  }
  return out;
}

/* ---------- Art der Klammer ---------- */

export interface KindCtx { aim: Aim; deficits: DeficitWeights; steer: DeficitWeights; prev?: KlammerId; used: KlammerId[]; pool?: string[]; aims?: AimPrio[]; /** Form des Jahres (1.68): Abweichung je Achse vom flachen Anteil */ dev?: ShapeDev }

/* ---------- Form des Jahres (1.68): alle sieben Achsen gewichtet ----------
   Die gezeichnete Form (Radius je Achse) wird zu Anteilen (∝ r²); was über 1/7 liegt, zieht, was darunter liegt, schiebt
   leicht weg. Ersetzt die Rangliste aus höchstens drei Zielen beim Planen; Abweichungen bleiben erlaubt (Körnung). */
export type ShapeDev = Partial<Record<AxisId, number>>;
export function shapeDev(shape: Partial<Record<AxisId, number>> | undefined): ShapeDev | undefined {
  if (!shape || !AXIS_ORDER.every((a) => typeof shape[a] === "number")) return undefined;
  const sq = AXIS_ORDER.map((a) => Math.max(0, shape[a]!) ** 2);
  const tot = sq.reduce((x, y) => x + y, 0);
  if (tot <= 0) return undefined;
  const dev = Object.fromEntries(AXIS_ORDER.map((a, i) => [a, sq[i] / tot - 1 / AXIS_ORDER.length])) as ShapeDev;
  return AXIS_ORDER.some((a) => Math.abs(dev[a]!) > 0.01) ? dev : undefined;
}
/** Punkte je Anteil über dem Mittel: ein deutliches Hauptziel (+0,15) zählt etwa wie Priorität 1 (3 Punkte) */
const SHAPE_K = 20;
/** Passung des Ordensprofils zur Form: Σ Abweichung × Anteil im Orden */
const shapeFit = (f: Focus, dev: ShapeDev): number => { const p = orderProfile(f); return AXIS_ORDER.reduce((t, a) => t + (dev[a] ?? 0) * (p[a] / 100), 0); }

/** Punkte für eine Klammer-Art in einem Fenster: Richtung des Jahres, Saison, Last, Reise, rote Uhren, Abwechslung */
export function kindScore(k: KlammerDef, load: Load, travel: boolean, win: { start: string; end: string }, ctx: KindCtx): number {
  let s = 0;
  // Ohne einen Orden, der das Ziel trägt und zur Last passt, bleibt das Zeichen leer (Falke in Hochlast: kein Schnellkraft-Orden)
  const carriers = candidates(ctx.pool).filter((f) => fitScore(f, load).score >= 0 && bindOf(f, k) === "lead").length;
  if (carriers === 0) s -= 10; // praktisch ausgeschlossen: ein Zeichen ohne Träger ist leer, auch wenn es Ziel Nr. 1 ist
  const { aim } = ctx;
  // lead nimmt auch Werte aus der Jahresbalance an (acht Werte); die Klammern tragen nur die sieben Trainingsachsen (1.58)
  const lead = (a: BalanceAxisId) => (k.axes.some((x) => x === a) ? 1 : k.accept.some((x) => x === a) ? 1 / 3 : 0);
  if (ctx.dev) {
    // Form des Jahres (1.68): jede Achse nach ihrem Gewicht, auch die kleinen
    for (const a of AXIS_ORDER) s += SHAPE_K * (ctx.dev[a] ?? 0) * lead(a);
  } else if (ctx.aims?.length) {
    // Mehrere Ziele mit Priorität: 1 zählt dreifach, 2 doppelt, 3 einfach
    for (const a of ctx.aims) s += (4 - a.prio) * lead(a.aim);
  } else if (aim !== "allround" && aim !== "deficits") s += 3 * lead(aim);
  if (aim === "deficits") s += ctx.deficits.reduce((a, d) => a + d.w * (k.axes.some((x) => x === d.axis) ? 2 : k.accept.some((x) => x === d.axis) ? 1 : 0), 0);
  s += 1.2 * monthShare(win.start, win.end, k.months);
  // Kalender: Im Sommer ohne hohe Last ist Zeit für ein Defizit — Zeichen, die eins tragen können, rücken vor
  // Unterwegs isst man, was es gibt: kein Defizit-Fenster auf Reisen
  if (k.deficitOk && load !== "high" && !travel) s += 1.5 * monthShare(win.start, win.end, SUMMER);
  if (load === "high" && k.id === "regeneration") s += 1;
  if (load === "low" && (k.id === "muskel" || k.id === "kraft")) s += 0.5;
  if (travel) s += k.travel ? 1.5 : -2;
  s += 0.8 * ctx.steer.filter((d) => k.axes.some((x) => x === d.axis)).length;
  const top = ctx.aims?.find((a) => a.prio === 1)?.aim ?? (aim !== "allround" && aim !== "deficits" ? aim : undefined);
  if (ctx.prev === k.id) s -= top && k.axes.some((x) => x === top) ? 1 : 2.5;
  // Jahresbogen (1.18): Was aufgebaut ist, wird als Nächstes umgewandelt — Masse → Kraft → Explosivität → Kondition → Masse.
  // Das vorige Zeichen bereitet dieses vor (Phasen-Potenzierung; Issurin, 2010). Ein Bonus, kein Zwang: Ziel, Last und Saison wiegen schwerer.
  if (ctx.prev && KLAMMER_BY_ID[ctx.prev]?.next?.includes(k.id)) s += 1;
  s -= 0.6 * ctx.used.filter((u) => u === k.id).length;
  // Zwei Überschuss-Zeichen im Jahr reichen für Hypertrophie (Grundsatz: zwei Aufbaublöcke); ein drittes rückt deutlich zurück
  if (k.kcal === "surplus" && ctx.used.filter((u) => KLAMMER_BY_ID[u]?.kcal === "surplus").length >= 2) s -= 3;
  return s;
}

/* ---------- Orden in der Klammer ---------- */

/** Ein Jahresziel mit Priorität (1 = wichtigstes) */
export interface AimPrio { aim: AxisId; prio: 1 | 2 | 3 }

export type Bind = "lead" | "accept" | "none";
/** Zielbindung eines Ordens an die Klammer: trägt er die Leitachse (lead), eine Nebenachse (accept) oder keine? */
export function bindOf(f: Focus, k: KlammerDef): Bind {
  const p = primaryAxis(f);
  // Herald-Regel: Zeit-Orden unter 35 Minuten tragen eine Leitachse nicht über einen ganzen Teil
  if (p && k.axes.includes(p)) return f.session_min >= 35 ? "lead" : "accept";
  if (p && k.accept.includes(p)) return "accept";
  const v = goalVector(f);
  return k.axes.some((a) => (v[a] ?? 0) > 0) ? "accept" : "none";
}

/** Jahresziele als Liste: mehrere mit Priorität, sonst das eine Ziel als Priorität 1.
    „ruhe“ zählt seit 1.58 nicht mehr als Ziel (kein Orden trägt es, keine Klammer nimmt es an) — alte Richtungen landen im Modus ohne Ziel. */
export const aimsOf = (aim: Aim, aims?: AimPrio[]): AimPrio[] => aims?.length ? aims : aim !== "allround" && aim !== "deficits" && aim !== "ruhe" ? [{ aim, prio: 1 }] : [];

/** Stelle im Verlauf: erster Teil früh, letzter spät, dazwischen mittig */
export const posOf = (i: number, n: number): "early" | "mid" | "late" | "single" => (n === 1 ? "single" : i === 0 ? "early" : i === n - 1 ? "late" : "mid");

/** Punkte eines Ordens für einen Teil der Klammer */
export function orderScore(f: Focus, k: KlammerDef, b: PlanBlock, pos: ReturnType<typeof posOf>, prev: Focus | undefined, usedInK: string[], usedBefore: string[], steer: DeficitWeights, aims: AimPrio[] = [], gymDays?: number, dev?: ShapeDev, elan = 0): number {
  const bind = bindOf(f, k);
  let s = bind === "lead" ? 3 : bind === "accept" ? 1.2 : 0;
  if ((pos === "early" || pos === "single") && k.early.includes(f.id)) s += 1.5;
  if ((pos === "late" || pos === "single") && k.late.includes(f.id)) s += pos === "single" ? 0.8 : 1.5;
  // Mitte: Der Aufbau läuft mit einem zweiten Aufbau-Orden weiter; die Zuspitzung (late) wartet auf den letzten Teil vor der Testwoche
  if (pos === "mid") s += k.early.includes(f.id) ? 0.9 : k.late.includes(f.id) ? -1.5 : 0;
  if (prev?.id === f.id) s -= 5;
  if (usedInK.includes(f.id)) s -= 4;
  // Abwechslung übers Jahr: jede frühere Verwendung im letzten Jahr kostet (Troubadour war in Modelljahren Lückenfüller)
  s -= 1.2 * usedBefore.filter((x) => x === f.id).length;
  if (prev?.successors?.includes(f.id)) s += 0.5;
  s += 0.5 * timeBias(b, f);
  const v = goalVector(f);
  if (steer.some((d) => (v[d.axis] ?? 0) > 0)) s += 0.4;
  // Mitläufer eines Zeichens (early/late) rücken vor, wenn ihr Hauptziel ein Jahresziel ist (Dancer im Fuchs bei Ziel Beweglichkeit).
  // Nur kuratierte Mitläufer: Fremde Orden verwässern das Zeichen nicht.
  const p = primaryAxis(f);
  const aimHit = aims.find((a) => a.aim === p && !k.axes.includes(a.aim));
  // Ziel Nr. 1 zählt hier nur halb (1.18): Es wählt schon die Zeichen des Jahres. Sonst füllte bei Ziel Muskel ein
  // Aufbau-Orden auch den Stier, und das Zeichen verlöre seinen Sinn. Nebenziele (2, 3) färben mit vollem Gewicht.
  if (dev) {
    // Form des Jahres (1.68): Mitläufer rücken nach dem Gewicht ihrer Hauptachse vor (höchstens wie Priorität 1),
    // und jeder Orden ein Stück nach seiner ganzen Passung zur Form
    const w = p && !k.axes.includes(p) ? Math.max(0, dev[p] ?? 0) : 0;
    if (w > 0 && f.session_min >= 35 && (k.early.includes(f.id) || k.late.includes(f.id))) s += Math.min(3, SHAPE_K * w);
    s += SHAPE_K * 0.5 * shapeFit(f, dev);
  } else if (aimHit && f.session_min >= 35 && (k.early.includes(f.id) || k.late.includes(f.id))) s += aimHit.prio === 1 ? 1.5 : 4 - aimHit.prio;
  // Elan (1.77): Mischung, Neues lernen, Ausdauer — wie ein Nebenziel
  if (elan > 0) s += ELAN_K * elan * elanScore(f);
  // Zeit-Orden (Herald, unter 35 Minuten): wählbar, aber nie Vorschlag — für Wochen mit wenig Zeit wählt man ihn bewusst
  if (f.session_min < 35) s -= 3;
  // Ortsregel (1.13): Studio-Orden (Smith, Knight, Olympian …) brauchen mindestens die Hälfte ihrer Studio-Tage im Studio.
  // Sonst verlieren sie ihren Kern (Back Squat wird Goblet Squat) — die Gegenstücke ohne Studio rücken vor. Reise: kein Studio.
  if (gymDays != null && studioNeed(f) > 0 && (b.travel ? 0 : gymDays) < studioNeed(f)) s -= 4;
  // Umgekehrt (1.18): Wer zwei Studio-Tage hat, baut Masse und Kraft dort — die Gegenstücke ohne Studio (Barbarian, Mercenary)
  // sind für Zeiten ohne Studio gedacht und rücken zurück.
  if (gymDays != null && gymDays >= 2 && !b.travel && studioNeed(f) === 0 && (k.id === "muskel" || k.id === "kraft")) s -= 1.5;
  // Reise: Orden, die für unterwegs gebaut sind (alle Tage ohne Studio), rücken vor
  if (b.travel && studioNeed(f) === 0 && f.week_4.every((r) => f.roles[r]?.location === "reise")) s += 1;
  return s;
}

/** Wie viele Studio-Tage ein Orden braucht: die Hälfte seiner Studio-Rollen (aufgerundet), 0 ohne Studio-Rollen */
export function studioNeed(f: Focus): number {
  const g = f.week_4.filter((r) => f.roles[r]?.location === "gym").length;
  return g ? Math.ceil(g / 2) : 0;
}

/** Studio-Tage der Woche: Trainingstage, deren Ort Langhantel oder Maschinen hat */
export function gymDaysOf(state: AppState): number {
  return trainingDays(state).filter((d) => {
    const p = state.equipment.find((x) => x.id === state.schedule[d]);
    return !!p && (!!p.barbell || !!p.has.machines);
  }).length;
}

/** Darf der Orden diesen Teil tragen? Last muss passen; Orden mit fester Länge über sechs Wochen (Monk) brechen verkürzt. */
export function orderFits(f: Focus, b: PlanBlock, weeks: number): boolean {
  if (f.id === TEST_BLOCK || fitScore(f, b.load).score < 0) return false;
  if (f.weeks.min === f.weeks.max && f.weeks.min > 6 && weeks < f.weeks.min) return false;
  return true;
}

/** Kandidaten für einen Teil, beste zuerst (für Assistent und Phasenblatt) */
export function rankInKlammer(plan: PlanBlock[], id: string, pool?: string[], steer: DeficitWeights = [], aims: AimPrio[] = [], gymDays?: number, dev?: ShapeDev, elan = 0): { f: Focus; score: number; bind: Bind }[] {
  const b = plan.find((x) => x.id === id);
  if (!b?.klammer || !b.meso) return [];
  const k = KLAMMER_BY_ID[b.klammer];
  const parts = byStart(plan.filter((x) => x.meso === b.meso && !isTestBlock(x)));
  const i = parts.findIndex((x) => x.id === id);
  // Vorgänger: der Teil davor, beim ersten Teil der letzte Orden vor der Klammer (dieselbe Bewertung wie planYear)
  const before = byStart(plan).filter((x) => x.end < b.start && !isTestBlock(x));
  const prev = i > 0 ? FOCUS_BY_ID[parts[i - 1].focusId] : FOCUS_BY_ID[before[before.length - 1]?.focusId ?? ""];
  const kStart = parts[0].start;
  const usedBefore = yearBefore(plan, kStart);
  // Nur die Teile davor zählen als „schon gewählt“ — wie beim Planen, das vorne beginnt
  const usedInK = parts.slice(0, i).map((x) => x.focusId);
  const weeks = weeksLeft(b.start, b.end);
  return candidates(pool)
    .filter((f) => orderFits(f, b, weeks) || f.id === b.focusId)
    .map((f) => ({ f, bind: bindOf(f, k), score: orderScore(f, k, b, posOf(i, parts.length), prev, usedInK, usedBefore, steer, aims, gymDays, dev, elan) }))
    // Wie beim Planen: Was das Ziel des Fokus nicht trägt (⦸), steht hinten (2.7; fällt erst bei kleiner Auswahl auf)
    .sort((x, y) => Number(x.bind === "none") - Number(y.bind === "none") || y.score - x.score);
}

/** Orden im Jahr vor einem Datum (ohne Testwochen) — Grundlage für die Abwechslung übers Jahr */
const yearBefore = (plan: PlanBlock[], at: string) => plan.filter((x) => !isTestBlock(x) && x.focusId && x.end < at && x.start >= addDays(at, -365)).map((x) => x.focusId);

// Hausorden, die auf Halde liegen, zählen nicht; bleibt keiner übrig, gelten alle wählbaren
const candidates = (pool?: string[]) => (FOCI.some((f) => pool?.includes(f.id)) ? FOCI.filter((f) => pool!.includes(f.id)) : FOCI).filter((f) => f.id !== TEST_BLOCK && !f.manual);

/* ---------- Kalorien je Klammer ---------- */

/** Kalorien-Modus einer Klammer mit Begründung. Rangfolge: Last → Kalender → Reise → Grundmodus. */
export function kcalOfKlammer(k: KlammerDef, start: string, end: string, eff: Map<string, Load>, load: Load, travel: boolean): { mode: Kcal; why: string } {
  let mode: Kcal = k.kcal, why = `Grundmodus: ${k.name}`;
  if (monthShare(start, end, WINTER) >= 0.5 && (k.id === "muskel" || k.id === "kraft")) { mode = "surplus"; why = "Winter: Aufbau mit Überschuss"; }
  if (monthShare(start, end, SUMMER) >= 0.4 && k.deficitOk) { mode = "deficit"; why = "Sommer: Defizit-Fenster"; }
  if (travel) { mode = mode === "surplus" ? "surplus" : "maintenance"; why = "Reise: Erhaltung, kohlenhydratbetont"; }
  // Last zuerst — aber je Orden: Ein Defizit-Zeichen hält in Teilen mit hoher Last oder Dauerlast nur Erhaltung
  if (mode === "deficit" && hasHighLoad(eff, start, end, load)) { mode = "maintenance"; why = "Hohe Last oder Dauerlast: kein Defizit"; }
  else if (mode === "deficit") why += " — Teile mit hoher Last bleiben auf Erhaltung";
  return { mode, why };
}

/* ---------- Jahr planen ---------- */

export interface PlanYearOpts {
  aim: Aim;
  deficits?: DeficitWeights;
  steer?: DeficitWeights;
  testPolicy?: "each" | "twice" | "none";
  pool?: string[];
  /** Mehrere Jahresziele mit Priorität 1–3 (ersetzt `aim`, wenn gesetzt) */
  aims?: AimPrio[];
  /** Studio-Tage pro Woche (Ortsregel); ohne Angabe gilt die Regel nicht */
  gymDays?: number;
  /** Form des Jahres (1.68): Radius je Achse wie gezeichnet; gesetzt, ersetzt sie `aims` beim Bewerten */
  shape?: Partial<Record<AxisId, number>>;
  /** Elan (1.77): Jahresziel neben den Achsen, 1 = an */
  elan?: number;
  /** Klammer-Art je Fenster (Index), von Hand gewählt im Assistenten */
  kinds?: Partial<Record<number, KlammerId>>;
}

/** Plant alles hinter der laufenden Phase: Fenster → Klammer-Art → Teile → Orden → Kalorien → Testwochen.
    Gepinnte Entscheidungen alter Phasen (Orden, Kalorien, Klammer-Art) werden auf die neuen Phasen übertragen,
    die zeitlich an ihrer Stelle liegen. */
export function planYear(plan: PlanBlock[], sections: Section[], today: string, newId: () => string, opts: PlanYearOpts): PlanBlock[] {
  const { aim, deficits = [], steer = [], testPolicy = DEFAULT_TEST_POLICY, pool } = opts;
  const aimList = aimsOf(aim, opts.aims);
  const sorted = byStart(plan);
  // Eine laufende Klammer bleibt ganz (alle Teile und ihre Testwoche); alles danach wird neu geplant
  const running = new Set(sorted.filter((b) => b.start <= today && b.meso).map((b) => b.meso!));
  const runningTests = new Set(sorted.filter((b) => b.meso && running.has(b.meso)).map((b) => testAfter(sorted, b)?.id).filter(Boolean));
  const keep = (b: PlanBlock) => b.start <= today || (!!b.meso && running.has(b.meso)) || runningTests.has(b.id);
  const future = sorted.filter((b) => !keep(b));
  const kept = sorted.filter(keep);
  const keptEnd = kept.length ? kept.reduce((m, b) => (b.end > m ? b.end : m), kept[0].end) : null;
  const secs = byStart(sections);
  const from = keptEnd ? addDays(keptEnd, 1) : secs[0] && secs[0].start > mondayOf(today) ? mondayOf(secs[0].start) : mondayOf(today);
  const endOf = secs.length ? secs[secs.length - 1].end : addDays(from, 7 * 52 - 1);
  const eff = effectiveLoads(secs);
  const pinsAt = (iso: string) => future.find((b) => b.pin && b.start <= iso && iso <= b.end && !isTestBlock(b));

  const windows = placeWindows(secs, from, endOf);
  let out: PlanBlock[] = [...kept];
  const keptKinds = kept.filter((b) => b.klammer).map((b) => b.klammer!);
  const dev = shapeDev(opts.shape);
  const ctx: KindCtx = { aim, deficits, steer, prev: keptKinds[keptKinds.length - 1], used: [...keptKinds], pool, aims: opts.aims, dev };
  let prevF: Focus | undefined = FOCUS_BY_ID[[...kept].reverse().find((b) => !isTestBlock(b))?.focusId ?? ""];
  let usedBefore: string[] = yearBefore(kept, from);

  /** Ein Zeichen in einem Fenster: Teile, Orden, Kalorien, Testwoche am Ende (wenn erlaubt) */
  const emit = (w: Window, k: KlammerDef, forced: boolean, allowTest: boolean) => {
    const load = loadOfWindow(secs, w.start, w.end);
    const travel = travelOfWindow(secs, w.start, w.end);
    ctx.prev = k.id; ctx.used.push(k.id);
    const test = allowTest && testPolicy !== "none" && w.weeks >= 5;
    const T = w.weeks - (test ? 1 : 0);
    const n = T <= 8 ? 1 : T <= 12 ? 2 : 3;
    const base = Math.floor(T / n), rem = T % n;
    const meso = newId();
    const kc = kcalOfKlammer(k, w.start, w.end, eff, load, travel);
    const usedInK: string[] = [];
    let at = w.start;
    for (let i = 0; i < n; i++) {
      const weeks = base + (i < rem ? 1 : 0);
      const end = addDays(at, 7 * weeks - 1);
      const b: PlanBlock = { id: newId(), focusId: "", label: "", start: at, end, load: loadOfWindow(secs, at, end), travel: travelOfWindow(secs, at, end), meso, klammer: k.id, accent: k.axes[0], kcal: kc.mode };
      if (forced) b.pin = { klammer: true };
      const pinned = pinsAt(midOf(at, end));
      // Von Hand gewählter Orden wandert nur mit, wenn er zum neuen Zeichen passt (1.61.2): sonst landete etwa ein
      // gepinnter Slayer nach dem Verschieben der Fenster immer wieder im Wolf (Kondition), wo er nicht hingehört
      // 1.64: auch wenn der Pin schon im selben Zeichen saß — passt er nicht (⦸), fällt er weg
      if (pinned?.pin?.focus && FOCUS_BY_ID[pinned.focusId] && bindOf(FOCUS_BY_ID[pinned.focusId], k) !== "none") { b.focusId = pinned.focusId; b.pin = { ...b.pin, focus: true }; if (pinned.own) b.own = pinned.own; }
      if (b.kcal === "deficit" && hasHighLoad(eff, b.start, b.end, b.load)) b.kcal = "maintenance";
      if (pinned?.pin?.kcal && pinned.kcal) { b.kcal = pinned.kcal; b.pin = { ...b.pin, kcal: true }; }
      if (!b.focusId) {
        // 1.64: Der Generator wählt nie einen Orden, der das Ziel des Fokus nicht trägt (⦸), solange es passende gibt —
        // sonst zog ein hohes Jahresziel Muskelaufbau den Slayer immer wieder in den Fokus Kondition
        const fits = candidates(pool).filter((f) => orderFits(f, b, weeks));
        const bound = fits.filter((f) => bindOf(f, k) !== "none");
        const best = (bound.length ? bound : fits)
          .map((f) => ({ f, s: orderScore(f, k, b, posOf(i, n), prevF, usedInK, usedBefore, steer, aimList, opts.gymDays, dev, opts.elan ?? 0) }))
          .sort((x, y) => y.s - x.s)[0];
        if (best) b.focusId = best.f.id;
      }
      out.push(b);
      if (b.focusId) { usedInK.push(b.focusId); prevF = FOCUS_BY_ID[b.focusId]; }
      at = addDays(end, 1);
    }
    if (test) out.push({ id: newId(), focusId: TEST_BLOCK, label: "Testwoche", start: at, end: addDays(at, 6), load, travel: false });
    usedBefore = [...usedBefore, ...usedInK];
  };

  windows.forEach((w, wi) => {
    const load = loadOfWindow(secs, w.start, w.end);
    const travel = travelOfWindow(secs, w.start, w.end);
    const mid = midOf(w.start, w.end);
    const pinnedKind = pinsAt(mid)?.pin?.klammer ? pinsAt(mid)!.klammer : undefined;
    const forced = opts.kinds?.[wi] ?? pinnedKind;
    const k = forced ? KLAMMER_BY_ID[forced] : [...KLAMMERN].sort((a, b) => kindScore(b, load, travel, w, ctx) - kindScore(a, load, travel, w, ctx))[0];
    // Hirsch (1.15): eine Atempause von 4–6 Wochen ohne eigene Testwoche, kein Quartal. Er bereitet das nächste
    // Zeichen vor, das den Rest des Fensters bekommt und mit der Testwoche endet.
    // Ist Beweglichkeit oder Erholung selbst das wichtigste Ziel, bleibt der Hirsch ein volles Zeichen.
    const hirschIsGoal = aimList.some((a) => a.prio === 1 && k.axes.includes(a.aim));
    if (k.id === "regeneration" && w.weeks > HIRSCH_MAX && !hirschIsGoal) {
      const hw = w.weeks <= 9 ? 4 : w.weeks <= 12 ? 5 : HIRSCH_MAX;
      const w1: Window = { start: w.start, end: addDays(w.start, 7 * hw - 1), weeks: hw };
      const w2: Window = { start: addDays(w.start, 7 * hw), end: w.end, weeks: w.weeks - hw };
      emit(w1, k, !!forced, false);
      const l2 = loadOfWindow(secs, w2.start, w2.end), t2 = travelOfWindow(secs, w2.start, w2.end);
      const k2 = [...KLAMMERN].filter((x) => x.id !== "regeneration").sort((a, b) => kindScore(b, l2, t2, w2, ctx) - kindScore(a, l2, t2, w2, ctx))[0];
      emit(w2, k2, false, true);
      return;
    }
    emit(w, k, !!forced, true);
  });

  // Zweimal im Jahr: die mittlere und die letzte Testwoche bleiben, die anderen gehen an die Phase davor zurück
  if (testPolicy === "twice") {
    const tests = byStart(out).filter((b) => isTestBlock(b) && b.start >= from);
    if (tests.length > 2) {
      const last = tests[tests.length - 1];
      const target = midOf(tests[0].start, last.end);
      const half = tests.slice(0, -1).sort((a, b) => Math.abs(parseIso(a.end).getTime() - parseIso(target).getTime()) - Math.abs(parseIso(b.end).getTime() - parseIso(target).getTime()))[0];
      for (const t of tests) {
        if (t.id === last.id || t.id === half.id) continue;
        const part = out.find((x) => !isTestBlock(x) && testAfter(out, x)?.id === t.id);
        if (part) out = setTestWeek(out, part.id, false, "");
      }
    }
  }
  return out;
}

/* ---------- Lesen: Klammern im Plan ---------- */

export interface KlammerView { meso: string; kind: KlammerId; start: string; end: string; parts: PlanBlock[]; test?: PlanBlock; kcal?: Kcal }

/** Klammern im Plan, nach Start sortiert (Teile mit gemeinsamer meso-Id und klammer-Art, Testwoche direkt dahinter) */
export function klammernOf(plan: PlanBlock[]): KlammerView[] {
  const groups = new Map<string, PlanBlock[]>();
  for (const b of plan) if (b.meso && b.klammer && !isTestBlock(b)) groups.set(b.meso, [...(groups.get(b.meso) ?? []), b]);
  return [...groups.entries()].map(([meso, ps]) => {
    const parts = byStart(ps);
    const last = parts[parts.length - 1];
    const test = testAfter(plan, last);
    return { meso, kind: parts[0].klammer!, start: parts[0].start, end: test?.end ?? last.end, parts, test, kcal: parts[0].kcal };
  }).sort((a, b) => a.start.localeCompare(b.start));
}

/** Warnzeichen einer Phase als Codes statt Sätzen (das UI zeigt Symbole, der Text steht im Phasenblatt) */
export type Flag = "off-goal" | "kcal-load" | "kcal-goal";
export function flagsOf(b: PlanBlock, sections?: Section[]): Flag[] {
  const f = FOCUS_BY_ID[b.focusId];
  if (!f || isTestBlock(b)) return [];
  const out: Flag[] = [];
  if (b.klammer && bindOf(f, KLAMMER_BY_ID[b.klammer]) === "none") out.push("off-goal");
  if (b.kcal === "deficit" && hasHighLoad(effectiveLoads(sections), b.start, b.end, b.load)) out.push("kcal-load");
  if (b.kcal === "deficit" && (f.nutrition === "surplus" || primaryAxis(f) === "muskel")) out.push("kcal-goal");
  return out;
}

export const FLAG_TEXT: Record<Flag, string> = {
  "off-goal": "Trägt das Ziel des Fokus nicht",
  "kcal-load": "Defizit bei hoher Last oder Dauerlast",
  "kcal-goal": "Defizit gegen das Ziel des Ordens",
};

/** Warum ein Zeichen so geschnitten ist (für den Assistenten): wo es endet und warum es so viele Orden hat */
export function whyCut(k: KlammerView, sections: Section[]): string {
  const next = addDays(k.end, 1);
  const secs = byStart(sections);
  const wk = (a: string, b: string) => Math.round((parseIso(b).getTime() - parseIso(a).getTime()) / (7 * 864e5));
  let end: string;
  const at = secs.find((x) => x.start === next);
  if (at || !secs.some((x) => x.start <= k.end && x.end >= next)) end = at ? `Endet, wo „${at.name}“ beginnt.` : "Endet mit dem geplanten Jahr.";
  else {
    const near = secs.filter((x) => x.start > k.start).map((x) => ({ x, d: wk(x.start, next) })).sort((a, b) => Math.abs(a.d) - Math.abs(b.d))[0];
    const inside = secs.find((x) => x.start < next && next <= x.end)!;
    end = near && Math.abs(near.d) <= 2
      ? `Endet ${Math.abs(near.d)} ${Math.abs(near.d) === 1 ? "Woche" : "Wochen"} ${near.d > 0 ? "nach" : "vor"} dem Beginn von „${near.x.name}“ — so passen die Längen der Fokusse besser (8–16 Wochen, Ziel etwa 13).`
      : `Teilt „${inside.name}“: zu lang für einen Fokus (höchstens 16 Wochen).`;
  }
  const train = k.parts.reduce((n, p) => n + wk(p.start, addDays(p.end, 1)), 0);
  const n = k.parts.length;
  return `${end} ${n} ${n === 1 ? "Orden" : "Orden"}, weil ${train} Trainingswochen (bis 8 einer, bis 12 zwei, darüber drei).`;
}

/* ---------- Fokus für Phasen ohne Fokus (1.71.4) ---------- */
const AXIS_KLAMMER: Record<string, KlammerId> = { muskel: "muskel", kraft: "kraft", schnellkraft: "athletik", skill: "skill", kondition: "gpp", ausdauer: "gpp", beweglichkeit: "regeneration" };
/** Fokus aus der Hauptachse des Ordens (gemessener Inhalt, nicht das Etikett) */
export function leadKlammer(focusId: string): KlammerId | undefined {
  const f = FOCUS_BY_ID[focusId];
  if (!f || f.medley) return undefined;
  const p = orderProfile(f);
  const lead = AXIS_ORDER.reduce((a, b) => (p[b] > p[a] ? b : a), AXIS_ORDER[0]);
  return AXIS_KLAMMER[lead];
}
/** Phasen ohne Fokus (etwa aus der Zeit vor den Fokussen) bekommen ihn aus der Hauptachse ihres Ordens.
    Gibt null zurück, wenn nichts zu tun ist. Testwochen und Harlequin bleiben ohne. */
export function fillKlammern(plan: PlanBlock[]): PlanBlock[] | null {
  let changed = false;
  const next = plan.map((b) => {
    if (b.klammer || isTestBlock(b)) return b;
    const k = leadKlammer(b.focusId);
    if (!k) return b;
    changed = true;
    return { ...b, klammer: k, meso: b.meso ?? `auto-${b.id}` };
  });
  return changed ? next : null;
}
