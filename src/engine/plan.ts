/* Jahresplan, Blockwochen, Rollen auf Trainingstage, Orden-Vorschläge, Bestien-Auswahl, Warm-up-Dosis. */
import { FREELANCER, freelanceFocus, freelanceRoles, sourceName } from "./freelance";
import { fillFor, hasPools, withFill } from "./pools";
import { beastDose, DOSE_GROUPS, doseWeek, groupShare, isAdvancedBeast, type DoseWeek } from "./dose";
import { beastLocSub, hasLocText, mixesStations } from "./cardio";
import { dayMods, withDay } from "./dayadj";
import { allRuns } from "./runs";
import { blockSeconds, boostClass, drillSeconds, estimateRole, roleSlots, weaponSeconds } from "./duration";
import { available } from "./resolve";
import { musclesOf } from "./volume";
import { easyMinutes } from "./easypace";
import { HARD_MIN, HARD_ROOM } from "./hardkeep";
import { BEAST_BY_ID, BEASTS, DM_VARIANTS, DRILL_LISTS, EXERCISES, FLOWS, FOCUS_BY_ID, LS_VARIANTS, RUNS, SB_VARIANTS, SHARPEN, SKILLS, STAB, SWORD, LONGSWORD, type RunFormat } from "../data";
import type { AppState, Beast, BeastClass, Block, Drill, EquipmentProfile, Focus, Goal, Load, PlanBlock, Role, UserProfile, Weekday, WeaponModule } from "../types";
import { hasBands, WEEKDAYS } from "../types";
import { beastOk, beastSkills, hexFor, hexWith } from "./skills";
import { EXPLOSIVE } from "../../scripts/explosive.mjs";
import { TIGHT_HOLD, type Mobility } from "./mobility";

/* ---------- Datum ---------- */
export function isoDate(d: Date): string {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
export function parseIso(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}
export function addDays(s: string, n: number): string {
  const d = parseIso(s);
  d.setDate(d.getDate() + n);
  return isoDate(d);
}
export function mondayOf(s: string): string {
  const d = parseIso(s);
  const wd = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - wd);
  return isoDate(d);
}
export function weekdayOf(s: string): Weekday {
  return WEEKDAYS[(parseIso(s).getDay() + 6) % 7];
}
export function daysBetween(a: string, b: string): number {
  return Math.round((parseIso(b).getTime() - parseIso(a).getTime()) / 86400000);
}
export function fmtDate(s: string): string {
  const d = parseIso(s);
  return `${d.getDate()}.${d.getMonth() + 1}.${String(d.getFullYear()).slice(2)}`;
}

/* ---------- Blöcke ---------- */
/** Anzahl Blockwochen (Wochen beginnen montags; ein Rest von bis zu 3 Tagen zählt nicht als eigene Woche) */
export function blockWeeks(b: PlanBlock): number {
  return Math.max(1, Math.round((daysBetween(mondayOf(b.start), b.end) + 1) / 7));
}
/* ---------- Testwoche als eigener Block ---------- */
export const TEST_BLOCK = "test";
export const isTestBlock = (b: PlanBlock | null | undefined) => b?.focusId === TEST_BLOCK;
/** Orden einer Phase: eingefrorener Stand, sonst die aktuellen Daten */
export const blockFocus = (b: PlanBlock, id: string = b.focusId): Focus | undefined => { const f = b.own && id === FREELANCER ? freelanceFocus(b.own) : b.frozen?.foci?.[id] ?? FOCUS_BY_ID[id]; return f && b.fill ? withFill(f, b.fill) : f; };
/** Gestartete Phasen ohne Stand bekommen den aktuellen Stand der Orden-Daten (mit den Orden eines Medleys) */
export function freezePlan(plan: PlanBlock[], today: string, state?: Pick<AppState, "sessions">): PlanBlock[] | null {
  let changed = false;
  const out = plan.map((b) => {
    const f = FOCUS_BY_ID[b.focusId];
    if (isTestBlock(b) || !f || b.start > today || b.frozen?.foci?.[b.focusId]) return b;
    changed = true;
    const foci: Record<string, Focus> = { [f.id]: f };
    for (const id of f.medley ?? []) if (FOCUS_BY_ID[id]) foci[id] = FOCUS_BY_ID[id];
    const pooled = (b.own && f.id === FREELANCER ? [freelanceFocus(b.own)] : Object.values(foci)).filter(hasPools);
    const { fill: _f, ...rest } = b; void _f;
    return { ...rest, frozen: { at: today, foci: JSON.parse(JSON.stringify(foci)) }, ...(pooled.length ? { fill: Object.assign({}, ...pooled.map((x) => fillFor(x, state ?? { sessions: [] }, b.start))) } : {}) };
  });
  return changed ? out : null;
}
/** Gibt es eine neuere Fassung des Ordens als den eingefrorenen Stand? */
export function newerFocus(b: PlanBlock): boolean {
  if (!b.frozen) return false;
  return Object.entries(b.frozen.foci).some(([id, f]) => FOCUS_BY_ID[id] && JSON.stringify(FOCUS_BY_ID[id]) !== JSON.stringify(f));
}
/** Neue Fassung übernehmen: Stand auf die aktuellen Daten setzen */
export function refreeze(b: PlanBlock, today: string, state?: Pick<AppState, "sessions">): PlanBlock {
  const next: PlanBlock = { ...b, frozen: undefined, fill: undefined, ...(freezePlan([{ ...b, frozen: undefined, fill: undefined }], today, state)?.[0] ?? {}) };
  // Was diese Woche schon erledigt ist, lief nach der alten Fassung und steht fest (2.0.2): Die neue darf nichts dorthin legen
  const before = (state?.sessions ?? []).filter((s) => s.done && s.blockId === b.id && s.date >= addDays(today, -7)).map((s) => s.id);
  return next.frozen && before.length ? { ...next, frozen: { ...next.frozen, before } } : next;
}
/** Ordensnamen: weibliche Fassung (Queen, Huntress …), wenn das Profil „weiblich“ ist und nichts anderes gewählt wurde */
let female = false;
export const setOrderNames = (u: Pick<UserProfile, "sex" | "orderNames">) => { female = u.sex === "w" && (u.orderNames ?? "auto") === "auto"; };
export const focusName = (id: string) => (id === TEST_BLOCK ? "Testwoche" : (female && FOCUS_BY_ID[id]?.name_w) || FOCUS_BY_ID[id]?.name || "Orden fehlt");
/** Name einer Phase: der Plan von außen, wenn er die Woche prägt (2.8), sonst der Orden */
export const blockName = (b: Pick<PlanBlock, "focusId" | "own">): string => (b.focusId === FREELANCER && b.own && sourceName(b.own)) || focusName(b.focusId);
/** Folgt direkt eine eigene Testwoche? Dann entfällt die Testwoche im Orden, die letzte Woche spitzt zu (taperShape). */
export function followedByTest(plan: PlanBlock[], b: PlanBlock): boolean {
  return plan.some((x) => isTestBlock(x) && x.start === addDays(b.end, 1));
}
export function blockAt(plan: PlanBlock[], date: string): PlanBlock | null {
  return plan.find((b) => b.start <= date && date <= b.end) ?? null;
}
export function nextBlock(plan: PlanBlock[], date: string): PlanBlock | null {
  return [...plan].filter((b) => b.start > date).sort((a, b) => a.start.localeCompare(b.start))[0] ?? null;
}
export function weekInBlock(b: PlanBlock, date: string): number {
  return Math.floor(daysBetween(mondayOf(b.start), mondayOf(date)) / 7) + 1;
}
export function isAWeek(week: number): boolean {
  return week % 2 === 1;
}
/** Testwoche im Orden: feste Verlaufstests immer; die letzte Phase-Woche entfällt bei einer Mesozyklus-Hälfte — die Messung kommt ans Ende des Paares */
export function isTestWeek(f: Focus, b: PlanBlock, week: number): boolean {
  // Seit 1.53 keine Testwochen mehr: Nur Wochen, die vor der Umstellung begonnen haben, bleiben Testwochen (Verlauf)
  if (addDays(mondayOf(b.start), 7 * (week - 1)) >= NO_TESTWEEKS_FROM) return false;
  if (f.test_weeks?.includes(week)) return true;
  return !!f.test_week && !b.meso && week === blockWeeks(b) && blockWeeks(b) >= 4;
}
/** Ab dieser Woche gibt es keine Testwochen mehr (1.53): Messpunkte stecken in den Einheiten */
export const NO_TESTWEEKS_FROM = "2026-12-07";
export function isDeloadWeek(f: Focus, week: number): boolean {
  return !!f.deload_weeks?.includes(week);
}

/* ---------- Rollen auf Tage ---------- */
export function scheduleFor(state: AppState, b: PlanBlock | null): Partial<Record<Weekday, string | null>> {
  return b?.schedule && Object.values(b.schedule).some(Boolean) ? b.schedule : state.schedule;
}
export function trainingDays(state: AppState, b: PlanBlock | null = null): Weekday[] {
  const sch = scheduleFor(state, b);
  return WEEKDAYS.filter((d) => !!sch[d]);
}

/** Ort einer Einheit (1.87): erledigt = eingefroren auf den Ort beim Abschließen, sonst Umstellung für diese Einheit,
    sonst der Ort des Tages im Wochenplan. Alle Stellen, die den Ort einer Einheit brauchen, fragen hier. */
export function placeOf(state: AppState, blockId: string, week: number, role: string, planned: string): string {
  const id = `${blockId}:${week}:${role}`;
  return state.sessions.find((x) => x.id === id && x.done)?.profileId ?? state.profileFor?.[id] ?? planned;
}

/** Rollen in der Reihenfolge der Trainingstage */
export function defaultRoles(f: Focus, nDays: number): string[] {
  if (f.byDays) return f.byDays[Math.max(1, Math.min(7, nDays))] ?? [];
  if (nDays <= 3) return f.week_3.slice(0, Math.max(1, nDays));
  const base = [...f.week_4];
  // Fünfter Tag (1.64): der eigene Bonus des Ordens; der Grundlage-Tag als Zusatz entfällt
  const extras = Object.keys(f.roles).filter((r) => !base.includes(r));
  // Ab fünf Tagen: Zusatztage zwischen die schweren Tage, damit nicht vier harte Tage am Stück kommen
  const out = [...base];
  extras.slice(0, Math.max(0, nDays - 4)).forEach((x, i) => out.splice(Math.min(out.length, 2 + i * 3), 0, x));
  return out.slice(0, nDays);
}

export function rolesFor(state: AppState, b: PlanBlock, focus?: Focus): string[] {
  const f = focus ?? blockFocus(b);
  if (!f) return [];
  const n = trainingDays(state, b).length;
  const custom = state.roleOrder[b.id];
  const def = f.byDays && b.own ? freelanceRoles(f, b.own, trainingDays(state, b)) : defaultRoles(f, n);
  // Eigene Verteilung gilt, solange sie zur Zahl der Einheiten passt (bei mehr Tagen als Einheiten bleiben Tage frei)
  if (custom && custom.length === def.length && custom.every((r) => f.roles[r])) return custom;
  return def;
}

/** Gilt die eingefrorene Fassung der Woche? (1.98.1, Friedrich) Nur, solange sich die Tageszahl geändert hat. Andere Tage,
    Orte oder Einheiten bei gleicher Tageszahl gelten sofort für alles, was in der Woche noch offen ist. */
export function weekFrozen(state: AppState, b: PlanBlock, week?: number): NonNullable<AppState["weekFreeze"]>[string] | undefined {
  const fr = week != null ? state.weekFreeze?.[`${b.id}:${week}`] : undefined;
  return fr && fr.n !== trainingDays(state, b).length ? fr : undefined;
}

/** Tageszahl einer Woche (1.88): eingefrorene angebrochene Woche, sonst die Zahl der Trainingstage */
export function weekDayCount(state: AppState, b: PlanBlock, week?: number): number {
  return weekFrozen(state, b, week)?.n ?? trainingDays(state, b).length;
}

/** Eingefrorene Woche anwenden (1.88): Tage, die weiter Trainingstage sind, behalten ihre geplante Einheit (Ort aus dem
    aktuellen Plan); Tage ohne Ort entfallen, ihre offenen Einheiten wandern der Reihe nach auf neu hinzugekommene Tage. */
function frozenWeek(state: AppState, b: PlanBlock, fr: NonNullable<AppState["weekFreeze"]>[string]): { day: Weekday; role: string; profileId: string }[] {
  const sch = scheduleFor(state, b);
  const live = new Set(trainingDays(state, b));
  const kept = fr.days.filter((d) => live.has(d.day)).map((d) => ({ ...d, profileId: (sch[d.day] as string) ?? d.profileId }));
  const keptRoles = new Set(kept.map((d) => d.role));
  const leftover = fr.days.filter((d) => !live.has(d.day) && !keptRoles.has(d.role)).map((d) => d.role);
  const added = WEEKDAYS.filter((d) => live.has(d) && !fr.days.some((x) => x.day === d));
  const extra = added.map((day) => ({ day, role: leftover.shift(), profileId: sch[day] as string })).filter((x): x is { day: Weekday; role: string; profileId: string } => !!x.role);
  return [...kept, ...extra].sort((x, y) => WEEKDAYS.indexOf(x.day) - WEEKDAYS.indexOf(y.day));
}

export function dayRoleMap(state: AppState, b: PlanBlock, focus?: Focus, week?: number): { day: Weekday; role: string; profileId: string }[] {
  const fr = weekFrozen(state, b, week);
  if (fr) return withDone(state, b, week!, frozenWeek(state, b, fr));
  const days = trainingDays(state, b);
  const sch = scheduleFor(state, b);
  const roles = rolesFor(state, b, focus);
  const base = days.map((day, i) => ({ day, role: roles[i], profileId: sch[day] as string })).filter((x) => !!x.role);
  if (week == null) return base;
  // Anlaufwoche (1.38): Tage vor dem Beginn und nach dem Ende gehören nicht zum Orden. Wer mittendrin beginnt,
  // dessen Woche 1 führt nur die Einheiten, die laut Wochenplan noch vor ihm liegen — die Woche zählt trotzdem
  // als volle Woche 1, der Orden endet wie geplant (symmetrisch zum Ende bei früherem Abschluss).
  const wk = addDays(mondayOf(b.start), (week - 1) * 7);
  const all = base.filter((x) => { const d = addDays(wk, WEEKDAYS.indexOf(x.day)); return d >= b.start && d <= b.end; });
  // Einheiten von außen, die man nur abhakt (2.8, 2.9): Sie bleiben an ihrem Tag offen, auch wenn der Haken erst später kommt. Alles andere rückt um sie herum
  const pf = b.own ? focus ?? blockFocus(b) : null, pinned = all.filter((x) => pf?.roles[x.role]?.own?.tick);
  const live = pinned.length ? all.filter((x) => !pinned.includes(x)) : all;
  const join = (xs: typeof all) => withDone(state, b, week, [...pinned, ...xs].sort((x, y) => WEEKDAYS.indexOf(x.day) - WEEKDAYS.indexOf(y.day)));
  if (pinned.length && !live.length) return join([]);
  // Angebrochene Woche: Erledigtes bleibt an seinem Tag, der Rest folgt in geplanter Reihenfolge auf die freien Tage.
  // So landet ein spontaner fünfter Tag am Sonntag nach den vier erledigten, nicht in der Wochenmitte.
  // Erledigtes hat Vorrang auf seinem Tag (1.88), auch wenn seine Rolle in der heutigen Form nicht mehr vorkommt
  const done = state.sessions.filter((x) => x.blockId === b.id && x.week === week && x.done && !pinned.some((d) => d.role === x.role) && (live.some((d) => d.role === x.role) || live.some((d) => d.day === weekdayOf(x.date))));
  if (!done.length) return pinned.length ? join(live) : live;
  const out = new Map<Weekday, string>();
  // Ausgefallene Einheiten bleiben auf ihrem geplanten Tag (1.51.11): sonst rutschte ihr „Fällt aus“ mit
  const doneRoles = new Set(done.map((x) => x.role));
  for (const d of live) if (!doneRoles.has(d.role) && state.dayAdj?.[`${b.id}:${week}:${d.role}`]?.skip) out.set(d.day, d.role);
  for (const x of [...done].sort((p, q) => p.date.localeCompare(q.date))) {
    const wd = weekdayOf(x.date);
    // An einem Trainingstag: dort. An einem freien Tag (etwa Mittwoch): auf ihrem geplanten Tag, nicht auf dem ersten
    // freien der Woche (1.51.11; vorher sprang eine am Mittwoch nachgeholte Donnerstags-Einheit auf Montag).
    const own = live.find((d) => d.role === x.role)?.day;
    const day = live.some((d) => d.day === wd) && !out.has(wd) ? wd
      : own && !out.has(own) ? own
      : live.find((d) => !out.has(d.day))?.day;
    if (day) out.set(day, x.role);
  }
  const used = new Set(out.values());
  const rest = live.map((d) => d.role).filter((r) => !used.has(r));
  // Nachgeholt (1.90): Freie Tage vor der zuletzt erledigten Einheit sind vorbei. Die offenen Einheiten rücken der Reihe
  // nach auf die folgenden Tage; was keinen Tag mehr findet, verdichtet `focusFor` (weekOverflow) auf die übrigen.
  // Feste Einheiten (2.5) bleiben an ihrem Tag, solange er noch kommt
  const own = focus ?? blockFocus(b);
  const last = Math.max(...done.map((x) => WEEKDAYS.indexOf(weekdayOf(x.date))));
  for (const d of live) if (own?.roles[d.role]?.own && rest.includes(d.role) && !out.has(d.day) && WEEKDAYS.indexOf(d.day) > last) { out.set(d.day, d.role); rest.splice(rest.indexOf(d.role), 1); }
  const lastDone = Math.max(...done.map((x) => WEEKDAYS.indexOf(weekdayOf(x.date))));
  for (const d of live) if (!out.has(d.day) && WEEKDAYS.indexOf(d.day) > lastDone && rest.length) out.set(d.day, rest.shift()!);
  return join(live.filter((d) => out.has(d.day)).map((d) => ({ ...d, role: out.get(d.day)! })));
}

/** Einheiten der Woche ohne Tag (1.90): nach einem nachgeholten Tag passen die offenen Einheiten nicht mehr in die
    verbleibenden Tage. Sie werden nach den Regeln der Drei-Tage-Woche auf die offenen Tage verdichtet. */
export function weekOverflow(state: AppState, b: PlanBlock, focus: Focus, week: number): string[] {
  if (weekFrozen(state, b, week)) return [];
  const planned = rolesFor(state, b, focus);
  const placed = new Set(dayRoleMap(state, b, focus, week).map((d) => d.role));
  const done = new Set(state.sessions.filter((x) => x.blockId === b.id && x.week === week && x.done).map((x) => x.role));
  return planned.filter((r) => !placed.has(r) && !done.has(r) && focus.roles[r] && !focus.roles[r].skipped);
}

/** Erledigtes bleibt sichtbar (1.88): Eine abgeschlossene Einheit, deren Rolle im heutigen Wochenplan nicht mehr
    vorkommt (andere Tageszahl), steht weiter an ihrem Tag, mit ihrem Ort. */
function withDone(state: AppState, b: PlanBlock, week: number, days: { day: Weekday; role: string; profileId: string }[]): { day: Weekday; role: string; profileId: string }[] {
  const missing = state.sessions.filter((x) => x.blockId === b.id && x.week === week && x.done && !days.some((d) => d.role === x.role));
  if (!missing.length) return days;
  const out = [...days];
  for (const x of missing) {
    const day = weekdayOf(x.date);
    if (out.some((d) => d.day === day)) continue;
    out.push({ day, role: x.role, profileId: x.profileId });
  }
  return out.sort((x, y) => WEEKDAYS.indexOf(x.day) - WEEKDAYS.indexOf(y.day));
}

/** Woche einfrieren (1.88): vor einer Umstellung von Tagen, Orten oder Einheiten, wenn in der laufenden Woche schon
    etwas erledigt ist. Die Fassung gilt nur, wenn sich dabei die Tageszahl ändert (`weekFrozen`); dann kommt die neue Form ab der nächsten Woche. */
export function freezeStartedWeek(state: AppState, b: PlanBlock | null, today: string): AppState {
  if (!b || today < b.start || today > b.end) return state;
  const week = weekInBlock(b, today);
  const key = `${b.id}:${week}`;
  if (weekFrozen(state, b, week)) return state;
  if (!state.sessions.some((x) => x.blockId === b.id && x.week === week && x.done)) return state;
  const f = weekFocus?.(state, b, week) ?? blockFocus(b);
  const days = dayRoleMap(state, b, f ?? undefined, week).map((d) => ({ day: d.day, role: d.role, profileId: d.profileId }));
  return { ...state, weekFreeze: { ...(state.weekFreeze ?? {}), [key]: { n: trainingDays(state, b).length, days } } };
}

/* ---------- Orden-Vorschlag für einen Block ---------- */
const LOAD_RANK: Record<Load, number> = { low: 0, medium: 1, high: 2 };
export function fitScore(f: Focus, load: Load): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;
  if (LOAD_RANK[f.load_fit] >= LOAD_RANK[load]) { score += 2; reasons.push("passt zur Alltagslast"); }
  else { score -= 3; reasons.push("braucht mehr Kapazität, als die Phase hergibt"); }
  return { score, reasons };
}

/* ---------- Bestien ---------- */
export const CLASS_ORDER: BeastClass[] = ["plage", "bestie", "ungeheuer", "uralte", "verfluchte"];
export const CLASS_LABEL: Record<BeastClass, string> = { plage: "Plage", bestie: "Bestie", ungeheuer: "Ungeheuer", uralte: "Uralte", verfluchte: "Verfluchte" };

export function beastMinutes(b: Beast, times: { seconds: number }[] | undefined): { min: number; measured: boolean } {
  const t = (times ?? []).slice(-5).map((x) => x.seconds).sort((a, c) => a - c);
  if (!t.length) return { min: b.minutes, measured: false };
  const mid = Math.floor(t.length / 2);
  const med = t.length % 2 ? t[mid] : (t[mid - 1] + t[mid]) / 2;
  return { min: med / 60, measured: true };
}
export function beastClass(min: number): BeastClass {
  if (min <= 10.5) return "plage";
  if (min <= 17.5) return "bestie";
  if (min <= 25.5) return "ungeheuer";
  if (min <= 40) return "uralte";
  return "verfluchte";
}
/* ---------- Was eine Bestie wirklich braucht ----------
   Die Tags in beasts.json sind grob (bar_or_rings). Zusätzlich liest die App die Übungen aus dem Text:
   Ring Push-ups brauchen Ringe, Face Pulls ein Band oder Kabel, Kreuzheben eine Langhantel, „21c Row“ ein Rudergerät. */
export type BeastNeed = "rings" | "bar" | "band" | "band_or_cable" | "barbell" | "kb_db" | "sandbag" | "rower" | "bike";
const NEED_RULES: [RegExp, BeastNeed | null][] = [
  [/^plank/i, null],
  [/sandbag/i, "sandbag"],
  [/ring push|rto ring|ring dip|ring row|ring triceps|ring chest fl/i, "rings"],
  [/muscle-?up|pull-?up|chin-?up|c2b|toes-to-bar|\bttb\b|knees-to-elbow|hanging|passive hang|commando|archer row|incline row|windshield wiper/i, "bar"],
  [/face pull|ext(ernal)? rotation/i, "band_or_cable"],
  [/^(oa |sl )?band /i, "band"],
  [/bench press|deadlift|squats \(50%\)|good morning|pull press|barbell curl|skull crusher|power clean|bent-over row|muscle snatch/i, "barbell"],
  [/\bkb\b|kettlebell|swing|db snatch|goblet|halo|biceps curl|bar curl|triceps ext|shrug|thruster|chest fl|reverse fl|db lunge/i, "kb_db"],
  [/\bbike\b/i, "bike"],
];
/** Zahlen am Anfang einer Teilaufgabe weg: „21/15/9c Row“ → „Row“, „Buy-in: 100 Box Back Extension“ → „Box Back Extension“ */
export function beastPartName(part: string): string {
  const toks = part.trim().replace(/^(buy-(in|out):\s*)/i, "").replace(/^amrap[^:]*:\s*/i, "").split(/\s+/);
  while (toks.length && /^([\d/x×.,\-–]*\d[\d/x×.,\-–]*(\/?max)?[a-z]{0,3}|max|in)$/i.test(toks[0])) toks.shift();
  return toks.join(" ");
}
const needCache = new Map<string, Set<BeastNeed>>();
export function beastNeeds(b: Beast): Set<BeastNeed> {
  const key = `${b.id}|${b.work}`;
  const hit = needCache.get(key);
  if (hit) return hit;
  const out = new Set<BeastNeed>();
  for (const part of b.work.split(" · ")) {
    const name = beastPartName(part);
    if (/^row$/i.test(name) || /\d\s*c\s+row/i.test(part)) out.add("rower");
    const rule = NEED_RULES.find(([rx]) => rx.test(name));
    if (rule?.[1]) out.add(rule[1]);
  }
  needCache.set(key, out);
  return out;
}

/** Bestien-Familien: Morgenland (intern "sued") = Bewegung gegen externen Widerstand (Hanteln, Kettlebell, Langhantel, Band),
    Namen aus Mesopotamien, Persien, Arabien. Nord = nur Körpergewicht (Stange, Ringe, Rudergerät sind Ausrüstung,
    aber keine Last), Namen aus nordeuropäischen Volkssagen. Keine griechischen oder römischen Namen. */
export type BeastRegion = "nord" | "sued";
export function beastRegion(b: Beast): BeastRegion {
  const n = beastNeeds(b);
  const loaded = n.has("kb_db") || n.has("barbell") || n.has("band") || n.has("band_or_cable") || n.has("sandbag")
    || /\d+\s?%/.test(b.work);
  return loaded ? "sued" : "nord";
}

/** Laut: Sprünge, Burpees, Split Lunges, Sprints und Läufe, Seilspringen, Klatsch-Varianten, Sprawls,
    Langhantel vom Boden (Deadlift, Sumo Pull, Muscle Snatch). Mountain Climbers und Swings sind leise genug. */
const LOUD = /jump|burpee|split lunge|sprint|\brun\b|obstacle|single under|skater|frogger|jumping jack|sprawl|clapping|combat roll|tuck jump|standup|(?<!band |single-leg |sandbag |romanian )deadlift|sumo pull|muscle snatch/i;
/** Braucht Platz: Strecke statt Stelle (Lunge Walk, Crawls, Weitsprung, Sprints, Läufe, Skaters, Rollen) */
const SPACE = /lunge walk|crawl|broad jump|sprint|\brun\b|obstacle|skater|frogger|combat roll|walk\b/i;
const works = (b: Beast) => [b.work, ...(b.parts?.map((x) => x.work) ?? [])];
export const quietBeast = (b: Beast) => !works(b).some((w) => LOUD.test(w));
export const compactBeast = (b: Beast) => !works(b).some((w) => SPACE.test(w));
/** Passt die Bestie zu Leise und Kein Platz des Tages? */
export const beastForDay = (b: Beast, p: Pick<EquipmentProfile, "quiet" | "tight">) => (!p.quiet || quietBeast(b)) && (!p.tight || compactBeast(b));
/** Gibt es für diesen Bestienblock überhaupt eine passende Bestie? (eigener Pool, sonst alle) */
export const canServe = (b: Extract<Block, { type: "beast" }>, p: Pick<EquipmentProfile, "quiet" | "tight">) =>
  (b.pool?.length ? BEASTS.filter((x) => b.pool!.includes(x.id)) : BEASTS).some((x) => beastForDay(x, p));

export function beastFits(b: Beast, p: EquipmentProfile): boolean {
  const tagsOk = b.equipment.every((t) => {
    switch (t) {
      case "bodyweight_only": case "wall_or_open": return true;
      case "bar_or_rings": return p.has.bar || p.has.rings;
      case "band": return hasBands(p);
      case "kb_db": return p.dumbbells.length > 0 || p.kettlebells.length > 0;
      // Rudergerät und Rad schließen die Bestie nicht aus: Fehlt das Gerät, werden nur die Row-/Bike-Elemente ersetzt (Bestie zählt als mutiert)
      case "rower": case "bike": return true;
      case "box": return p.has.box || true; // eine Bank oder Stufe tut es
      case "sandbag": return p.has.sandbag;
      // Schwert-Bestien (1.64, Outrider): nur mit Schwert oder Stock
      case "sword": return !!p.has.sword;
      default: return true;
    }
  });
  if (!tagsOk) return false;
  // Ortsregel: Stationen weit auseinander (Studio) → keine Bestie, die Cardio mit fester Station oder zweitem Gerät mischt
  if ((p.spread ?? !!p.has.machines) && mixesStations(b)) return false;
  // Gewichte legt man bei Lastbestien selbst fest; es zählt nur, dass das Item da ist
  for (const n of beastNeeds(b)) {
    const ok = n === "rings" ? p.has.rings
      : n === "bar" ? p.has.bar || p.has.rings
      : n === "band" ? hasBands(p)
      : n === "band_or_cable" ? hasBands(p) || p.has.cable
      : n === "barbell" ? !!p.barbell
      : n === "kb_db" ? p.dumbbells.length > 0 || p.kettlebells.length > 0
      : n === "sandbag" ? p.has.sandbag
      // Cardiogeräte (rower, bike) schließen nicht aus: fehlt das Gerät, werden nur diese Elemente am Ort ersetzt
      : n === "rower" || n === "bike" ? true
      : true;
    if (!ok) return false;
  }
  return true;
}

/** Passt eine bereits gezeigte (festgehaltene) Bestie noch an diesen Ort? Wie bei der Wahl: Equipment und Bedarf aus dem
    Übungstext müssen da sein; fehlt nur ein Cardio-Element, muss es am Ort ersetzbar sein. */
export function beastFitsPlace(b: Beast, p: EquipmentProfile): boolean {
  if (!beastFits(b, p)) return false;
  const works = [b.work, ...(b.parts?.map((x) => x.work) ?? [])];
  return !works.some((w) => hasLocText(w, p)) || beastLocSub(b, p) != null;
}

/* ---------- Zusammengesetzte Serien ---------- */
/** Minuten-Spanne je Klasse (wie beastClass) */
export const CLASS_RANGE: Record<BeastClass, [number, number]> = { plage: [0, 10.5], bestie: [10.5, 17.5], ungeheuer: [17.5, 25.5], uralte: [25.5, 40], verfluchte: [40, 60] };
export const COMBO_REST = 120;

/** Doppel oder Triple: k-mal am Stück, ohne Pause. Eigene Id "a×k", eigene Bestzeit. */
export function repeatBeast(b: Beast, k: number): Beast {
  if (k <= 1) return b;
  return { ...b, id: `${b.id}×${k}`, name: `${b.name} ×${k}`, rounds: b.rounds * k, minutes: b.minutes * k, repeat: k };
}

/** Serie aus Teilen bauen: [[Bestie, Anzahl], …]. Ein Teil mit Anzahl > 1 ist ein Doppel/Triple. Id "a+b". */
export function composeBeast(parts: [Beast, number][]): Beast {
  const units = parts.map(([b, k]) => repeatBeast(b, k));
  if (units.length === 1) return units[0];
  return {
    id: units.map((b) => b.id).join("+"), name: units.map((b) => b.name).join(" + "), orig: units.map((b) => b.orig).join(" + "),
    rounds: units.reduce((n, b) => n + b.rounds, 0),
    minutes: units.reduce((m, b) => m + b.minutes, 0) + ((units.length - 1) * COMBO_REST) / 60,
    equipment: [...new Set(units.flatMap((b) => b.equipment))],
    work: units.map((b) => b.work).join(" · "),
    parts: units.map((b) => ({ id: b.id, name: b.name, rounds: b.rounds, work: b.work, times: b.repeat ?? 1 })),
  };
}

/** Bestie oder Serie nach Id, auch "a×2" und "a+b" */
export function beastById(id: string): Beast | null {
  if (BEAST_BY_ID[id]) return BEAST_BY_ID[id];
  const unit = (u0: string): Beast | undefined => {
    // Kurzform „…~r3“: weniger Runden
    const rm = u0.match(/^(.*)~r(\d+)$/);
    const u = rm ? rm[1] : u0;
    const [base, hex] = u.split("~hex");
    const b = BEAST_BY_ID[base];
    // „a~hex“ (alle fehlenden Skills getauscht) oder alt „a~hex:skill,skill“
    // „~hex“ ohne Liste: alle tauschbaren Skills; Skills ohne Ersatz bleiben (sonst fände sich die Bestie nicht wieder)
    const hexable = (x: Beast) => beastSkills(x).filter((id) => hexWith(x, [id]));
    const full = b && hex !== undefined ? hexWith(b, hex.startsWith(":") ? hex.slice(1).split(",") : hexable(b)) ?? b : b;
    return full && rm ? shortBeast(full, parseInt(rm[2])) ?? legacyLong(full, parseInt(rm[2])) ?? undefined : full;
  };
  const parts = id.split("+").map((p) => { const m = p.match(/^(.*)×(\d)$/); return m ? [unit(m[1]), parseInt(m[2])] : [unit(p), 1]; }) as [Beast | undefined, number][];
  if (!parts.length || parts.some(([b]) => !b)) return null;
  return composeBeast(parts as [Beast, number][]);
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h;
}

type BeastOpts = { blockId: string; week: number; profile: EquipmentProfile; state: AppState; reduced: boolean; downgrade: boolean; /** Viel Energie: eine Klasse länger, Tageslimit + BOOST_MIN */ boost?: boolean };
/** Viel Energie: so viele Minuten darf der Tag länger werden */
export const BOOST_MIN = 15;

/** Kurzform: gleiche Bestie mit weniger Runden. Nur bei gleichen Runden (keine Leitern wie 21/15/9, kein AMRAP, kein Buy-in). */
/** Kürzbar: mindestens zwei Runden. Leitern (21/15/9) behalten die ersten Stufen, Buy-in und Buy-out bleiben, gekürzt wird der Innenteil. */
export function canShorten(b: Beast): boolean {
  return b.rounds >= 2 && !b.parts && !b.repeat && !b.noShort && !/amrap/i.test(b.work);
}
const LADDER_RX = /^((?:buy-(?:in|out):\s*)?)(\d+(?:\/\d+)+)/i;
export function shortBeast(b: Beast, k: number): Beast | null {
  if (!canShorten(b) || k < 1 || k >= b.rounds) return null;
  const parts = b.work.split(" · ");
  const lad = parts.map((p) => p.match(LADDER_RX)?.[2]).find(Boolean);
  // Anteil der Arbeit: bei Leitern nach Wiederholungen der ersten Stufen, mit Buy-in/-out bleibt ein fester Teil
  const nums = lad?.split("/").map(Number);
  let ratio = nums && nums.length === b.rounds ? nums.slice(0, k).reduce((a, c) => a + c, 0) / nums.reduce((a, c) => a + c, 0) : k / b.rounds;
  if (/buy-(in|out)/i.test(b.work)) ratio = 0.3 + 0.7 * ratio;
  const work = parts.map((p) => p.replace(LADDER_RX, (_m, pre: string, n: string) => pre + n.split("/").slice(0, k).join("/"))).join(" · ");
  return { ...b, id: `${b.id}~r${k}`, name: `${b.name} (${k}/${b.rounds} Runden)`, rounds: k, minutes: b.minutes * ratio, work };
}

/** Nur lesend für Einträge aus 1.96.0: mehr Runden als im Original. Seit 1.96.1 entstehen solche Fassungen nicht mehr. */
function legacyLong(b: Beast, k: number): Beast | null {
  return k > b.rounds && k <= b.rounds * 2 ? { ...b, id: `${b.id}~r${k}`, name: `${b.name} (${k} Runden)`, rounds: k, minutes: (b.minutes * k) / b.rounds } : null;
}
/** Fassung aus 1.96.0 mit erhöhter Rundenzahl? Ohne Zeit wird sie neu gewählt. */
export const isRaised = (id: string): boolean => id.split("+").some((u) => { const n = u.match(/~r(\d+)$/), b = BEAST_BY_ID[u.split("~")[0]]; return !!n && !!b && Number(n[1]) > b.rounds; });

/** Grund-Bestien einer Id: "a~hex:x" → a, "a×2+b" → a, b */
export const beastFamily = (id: string): string[] => id.split("+").map((u) => u.replace(/×\d+$/, "").split("~")[0]);

/** In dieser Woche wurde mindestens eine Einheit erledigt: Dann zählt für die Varianz nur das Geloggte (1.51.6) */
const loggedWeek = (state: AppState, blockId: string, week: number) => state.sessions.some((s) => s.blockId === blockId && s.week === week && s.done);

/** Bestien der Vorwoche: was dort geloggt wurde (nach Datum, auch aus der vorigen Phase) und was dieser Block dort geplant hatte */
export function lastWeekBeasts(block: Extract<Block, { type: "beast" }>, opts: BeastOpts): Set<string> {
  const out = new Set<string>();
  const add = (id: string) => beastFamily(id).forEach((x) => out.add(x));
  const pb = opts.state.plan.find((p) => p.id === opts.blockId);
  if (pb) {
    const ws = addDays(mondayOf(pb.start), (opts.week - 1) * 7), prev = addDays(ws, -7);
    for (const s of opts.state.sessions) {
      const inPrev = (s.date >= prev && s.date < ws) || (s.blockId === opts.blockId && s.week === opts.week - 1);
      if (!inPrev) continue;
      allRuns(s).forEach((r) => add(r.id));
    }
  }
  // Wer die Vorwoche geloggt hat, zählt nur, was dort lief: ausgefallene Einheiten geben ihre Bestie zurück (1.51.6)
  if (opts.week > 1 && !(pb && loggedWeek(opts.state, pb.id, opts.week - 1))) {
    // Geplante Bestien der Vorwoche an allen Trainingstagen, normal oder entlastet, solange nichts geloggt ist
    const targets = pb ? weekBeastBlocks(opts.state, pb, opts.week - 1) : [];
    if (!targets.some(([b]) => b.id === block.id)) targets.push([block, opts.profile]);
    for (const [b, prof] of targets) for (const reduced of [false, true]) {
      const p = pickBeast(b, { ...opts, boost: false, week: opts.week - 1, profile: prof, reduced });
      if (p) add(p.id);
    }
  }
  return out;
}

/** Orden einer Woche (Harlequin, Drei-Tage-Form, Slot). weekplan.ts trägt focusFor ein; so entsteht kein Import-Kreis. */
let weekFocus: (state: AppState, b: PlanBlock, week: number) => Focus | null = (_s, b) => blockFocus(b) ?? null;
export const setWeekFocus = (fn: typeof weekFocus) => { weekFocus = fn; };

/** Rolle so, wie sie an diesem Tag läuft. Leise (Bestien nur leise): ohne Bestien, Laufen und Intervalle, Finisher bleiben Superset, kurzes Warm-up. */
const dayMemo = new WeakMap<Role, Map<string, Role>>();
export function roleAt(role: Role, p: EquipmentProfile | undefined): Role {
  if (!p?.quiet && !p?.tight) return role;
  const key = `${p.quiet ? "q" : ""}${p.tight ? "t" : ""}`;
  let m = dayMemo.get(role);
  if (!m) dayMemo.set(role, (m = new Map()));
  const hit = m.get(key);
  if (hit) return hit;
  const flags = { quiet: !!p.quiet, tight: !!p.tight };
  // Bestien bleiben, aber passend (siehe pickWith). Leise: kein Laufen, keine Intervalle, Finisher als Superset, kurzes Warm-up.
  const drop = (b: Block) => (b.type === "beast" && !canServe(b, flags)) || (!!p.quiet && b.type === "single" && (!!EXERCISES[b.slot.name]?.run || b.slot.kind === "interval"));
  const r: Role = {
    ...role,
    blocks: role.blocks.filter((b) => !drop(b)).map((b) => (p.quiet && b.type === "superset" && b.finisher ? { ...b, finisher: undefined } : p.quiet && b.type === "module" && b.fallback?.kind === "interval" ? { ...b, fallback: undefined } : b)),
    warmup: p.quiet ? ["short_base", ...(role.warmup ?? []).filter((l) => !/base|run|jump|sword/.test(l))] : (role.warmup ?? []).filter((l) => !/run|jump/.test(l)),
  };
  m.set(key, r);
  return r;
}

/** Finisher: Superset, das in passenden Wochen als Bestie aus einem Pool kommt. null, wenn diese Woche das Superset gilt. */
export function finisherBlock(b: Block, week: number): Extract<Block, { type: "beast" }> | null {
  if (b.type !== "superset" || !b.finisher) return null;
  if (b.finisher.only && b.finisher.only !== (isAWeek(week) ? "A" : "B")) return null;
  return { type: "beast", id: `fin-${b.slots[0].id}`, classes: b.finisher.classes ?? ["plage", "bestie"], pool: b.finisher.pool, strict: true }; // keine Erklärzeile unter der Bestie (1.49)
}
export type BeastTarget = [Extract<Block, { type: "beast" }>, EquipmentProfile];
/** Alle Bestien-Blöcke einer Woche mit dem Ort ihres Tages. Die Einheiten-Ansicht trägt die volle Fassung ein (mit „kein Laufen“). */
let weekBeastBlocks: (state: AppState, pb: PlanBlock, week: number) => BeastTarget[] = (state, pb, week) => {
  const f = weekFocus(state, pb, week);
  if (!f) return [];
  return dayRoleMap(state, pb, f, week).flatMap((d) => {
    const pid = placeOf(state, pb.id, week, d.role, d.profileId);
    const p0 = state.equipment.find((e) => e.id === pid);
    const prof = p0 && withDay(p0, dayMods(state, pb, week, d.role, d.day));
    return prof ? (f.roles[d.role] ? roleAt(f.roles[d.role], prof).blocks : []).map((b) => finisherBlock(b, week) ?? b).filter((b): b is Extract<Block, { type: "beast" }> => b.type === "beast").map((b) => [b, prof] as BeastTarget) : [];
  });
};
export const setWeekBeastBlocks = (fn: typeof weekBeastBlocks) => { weekBeastBlocks = fn; };

const beastMemo = new WeakMap<AppState, Map<string, Beast | null>>();

/** Bestie für einen Block. Nie dieselbe Bestie (auch nicht mutiert oder als Teil einer Serie) in zwei aufeinanderfolgenden Wochen. */
export function pickBeast(block: Extract<Block, { type: "beast" }>, opts: BeastOpts): Beast | null {
  let m = beastMemo.get(opts.state);
  if (!m) beastMemo.set(opts.state, (m = new Map()));
  const key = JSON.stringify([opts.blockId, block, opts.week, opts.profile, opts.reduced, opts.downgrade, !!opts.boost]);
  if (m.has(key)) return m.get(key)!;
  const avoid = lastWeekBeasts(block, opts);
  // Gleiche Bestie nur einmal pro Woche (1.99): Was die Woche davor schon verplant, auch als Fahrtspiel, ist hier nicht frisch
  const pb = opts.state.plan.find((p) => p.id === opts.blockId);
  // Bestien auf Zeit meiden einander schon über die Abwechslung (`age`); hart ausgeschlossen wird nur fürs Fahrtspiel, sein Pool ist klein
  if (pb && block.cardioKeep) {
    const targets = weekBeastBlocks(opts.state, pb, opts.week);
    const own = block.id.replace(/-test$/, "");
    const upto = targets.findIndex(([b]) => b.id === own);
    for (let i = 0; i < upto; i++) {
      const x = pickBeast(targets[i][0], { ...opts, boost: false, profile: targets[i][1], reduced: false });
      if (x) beastFamily(x.id).forEach((f) => avoid.add(f));
    }
  }
  const r = pickWith(block, opts, avoid);
  m.set(key, r);
  return r;
}


/* ---------- Bestienwahl: ein Pool für alle Orden ----------
   Kandidaten: jede Bestie einzeln, jede als Doppel (×2), jedes Paar als Serie (2 Min Pause dazwischen).
   Alle Formen sind gleichrangig. Passen muss die Dauer zum Zeitfenster des Blocks (Klassen).
   Vorrang hat Varianz im Orden: Was in dieser Phase schon dran war, kommt erst wieder, wenn alles andere durch ist.
   Innerhalb davon gewichtet das Ziel des Ordens (Kraft, Kondition, Ausdauer, Beweglichkeit). */
type BeastKind = "single" | "double" | "pair";
const CARDIO_RX = /^(row|run|bike|sprints?|single unders|jumping jacks|mountain climbers|burpee|speed skaters|froggers|sprawls|tuck jumps|high jumps|jumps|lateral jumps|broad jumps|bear crawl|lizard crawl|lunge walk|obstacle run|box jumps|squat jumps|standup jumps)/i;
const CORE_RX = /sit-?ups|crunch|v-ups|tuck-ups|leg raises|toes-to-bar|knees-to-elbow|plank|hollow|l-sit|dragon|wipers|supermen|hang|leg lever/i;
const mixMemo = new Map<string, ReturnType<typeof beastMix>>();
const mixOf = (b: Beast) => { if (!mixMemo.has(b.id)) mixMemo.set(b.id, beastMix(b)); return mixMemo.get(b.id)!; };
/** Anteile Kondition / Rumpf / Kraft einer Bestie aus ihren Übungen */
function beastMix(b: Beast): { cardio: number; core: number; strength: number } {
  const parts = b.work.split(" · ").map(beastPartName).filter((p) => p && !/^rest\b/i.test(p));
  const n = parts.length || 1;
  const cardio = parts.filter((p) => CARDIO_RX.test(p)).length / n;
  const core = parts.filter((p) => !CARDIO_RX.test(p) && CORE_RX.test(p)).length / n;
  return { cardio, core, strength: Math.max(0, 1 - cardio - core) };
}
const GOAL_W: Partial<Record<Goal, { cardio: number; core: number; strength: number }>> = {
  strength: { strength: 1, core: 0.6, cardio: 0.3 }, hypertrophy: { strength: 1, core: 0.6, cardio: 0.3 },
  power: { strength: 0.9, core: 0.5, cardio: 0.5 }, speed: { strength: 0.6, core: 0.5, cardio: 0.9 },
  conditioning: { cardio: 1, strength: 0.7, core: 0.5 }, fatloss: { cardio: 1, strength: 0.7, core: 0.5 },
  endurance: { cardio: 1, strength: 0.3, core: 0.4 },
  mobility: { core: 0.9, strength: 0.6, cardio: 0.5 }, wellbeing: { core: 0.8, strength: 0.6, cardio: 0.7 }, skill: { core: 0.9, strength: 0.7, cardio: 0.5 },
};

/* ---------- Muskelbalance über den Orden ----------
   Was die festen Übungen einer Woche wenig treffen (z. B. Brust und Gesäß im Assassin), soll die Bestie eher abdecken.
   Gerechnet über den ganzen Orden bis zur aktuellen Woche: feste Sätze plus die Bestien, die schon dran waren.
   Nur ein Gewicht bei der Wahl, kein Zwang: Abwechslung bleibt vorrangig. */
const BAL_TARGET: Record<string, number> = { Brust: 1, Rücken: 1, Schultern: 0.8, Quadrizeps: 1, Gesäß: 1, Beinbeuger: 0.7, Bizeps: 0.5, Trizeps: 0.5 };
const BAL_K = 2;
/** Gewicht der Dosis bei der Bestienwahl (nach Zeitfenster, Obergrenze und Varianz) */
const DOSE_K = 2;
type Share = Record<string, number>;
const addTo = (a: Share, b: Share, f = 1) => { for (const [m, v] of Object.entries(b)) a[m] = (a[m] ?? 0) + v * f; };
const weekSetsMemo = new WeakMap<AppState, Map<string, Share>>();
/** Feste Sätze einer Ordenswoche je Muskel (Kraft-Übungen und Haltepositionen aller Trainingstage; das Log zählt Halten ebenso) */
function plannedWeekSets(state: AppState, pb: PlanBlock, week: number): Share {
  let m = weekSetsMemo.get(state);
  if (!m) weekSetsMemo.set(state, (m = new Map()));
  const key = `${pb.id}:${week}`;
  if (m.has(key)) return m.get(key)!;
  const out: Share = {};
  const f = weekFocus(state, pb, week);
  if (f) for (const d of dayRoleMap(state, pb, f, week)) {
    const p0 = state.equipment.find((e) => e.id === d.profileId);
    const prof = p0 && withDay(p0, dayMods(state, pb, week, d.role, d.day));
    const role = f.roles[d.role] && roleAt(f.roles[d.role], prof);
    if (!prof || !role) continue;
    addTo(out, role.own?.sets ?? {});
    const ab = isAWeek(week) ? "A" : "B";
    // Der Sockel (Skill-Satz, Grundmuster, 1.99) steht wie der Cardio-Erhalt außerhalb der Dosis: Er nimmt den Bestien keinen Platz
    for (const r of roleSlots(role.blocks.filter((b) => (!b.rotation || b.rotation === ab) && !("keep" in b && b.keep)), prof)) if (r.kind === "strength" || r.kind === "hold") addTo(out, musclesOf(r.name), r.sets);
  }
  m.set(key, out);
  return out;
}
/** Defizit je Muskel (0 = ausreichend, 1 = gar nicht getroffen), relativ zum Mittel */
function muscleDeficit(have: Share): Share {
  const norm = Object.fromEntries(Object.entries(BAL_TARGET).map(([m, t]) => [m, (have[m] ?? 0) / t]));
  const mean = Object.values(norm).reduce((a, c) => a + c, 0) / Object.keys(norm).length;
  if (!mean) return {};
  return Object.fromEntries(Object.entries(norm).map(([m, v]) => [m, Math.max(0, 1 - v / mean)]));
}
/** Grobe Einheit von außen (2.9): Nur ihr Anteil Ausdauer und Kondition zählt, nicht die ganze Dauer */
function outsideCardio(r: Role, name: string): number | undefined {
  const x = r.own?.axes, b = r.blocks.find((y) => y.type === "single" && y.slot.fixed && y.slot.name === name);
  if (!x || b?.type !== "single") return undefined;
  const tot = Object.values(x).reduce((t, v) => t + (v ?? 0), 0);
  return tot ? ((b.slot.minutes ?? 0) * ((x.kondition ?? 0) + (x.ausdauer ?? 0))) / tot : 0;
}
/** Feste Konditionsminuten einer Ordenswoche: Intervalle ganz, Zeitblöcke (Läufe, Rudern) ganz, „locker“ zur Hälfte */
function plannedCardio(state: AppState, pb: PlanBlock, week: number): number {
  const f = weekFocus(state, pb, week);
  let min = 0;
  if (f) for (const d of dayRoleMap(state, pb, f, week)) {
    const p0 = state.equipment.find((e) => e.id === d.profileId);
    const prof = p0 && withDay(p0, dayMods(state, pb, week, d.role, d.day));
    const role = f.roles[d.role] && roleAt(f.roles[d.role], prof);
    if (!prof || !role) continue;
    const ab = isAWeek(week) ? "A" : "B";
    for (const r of roleSlots(role.blocks.filter((b) => !b.rotation || b.rotation === ab), prof)) {
      if (r.kind === "interval" && r.interval) min += (r.interval.rounds * (r.interval.work + r.interval.rest)) / 60;
      else if (r.kind === "timer") min += outsideCardio(role, r.name) ?? (r.minutes ?? 10) * (/locker|ausfahren|auslaufen|grundlage|gehen/i.test(r.name) ? 0.5 : 1);
    }
  }
  return min;
}
/** Geplante Woche je Rolle (1.25, Volumen Soll-Ist): Sätze je Muskel aus festen Slots (gleiche Zählung wie das Log)
    und Bestien (Päckchen), dazu Konditionsminuten (Intervalle und Zeitblöcke, „locker“ zur Hälfte, Bestien ganz). */
export interface PlannedRole { role: string; sets: Share; cardio: number; beasts: { id: string; min: number }[] }
export function plannedRoles(state: AppState, pb: PlanBlock, week: number): PlannedRole[] {
  const f = weekFocus(state, pb, week);
  if (!f) return [];
  const ab = isAWeek(week) ? "A" : "B";
  return dayRoleMap(state, pb, f, week).flatMap((d) => {
    const pid = placeOf(state, pb.id, week, d.role, d.profileId);
    const p0 = state.equipment.find((e) => e.id === pid);
    const prof = p0 && withDay(p0, dayMods(state, pb, week, d.role, d.day));
    const role = f.roles[d.role] && roleAt(f.roles[d.role], prof);
    if (!prof || !role) return [];
    const sets: Share = { ...(role.own?.sets ?? {}) };
    let cardio = 0;
    const blocks = role.blocks.filter((b) => !b.rotation || b.rotation === ab);
    for (const r of roleSlots(blocks, prof)) {
      if (r.kind === "strength" || r.kind === "hold") addTo(sets, musclesOf(r.name), r.sets);
      else if (r.kind === "interval" && r.interval) cardio += (r.interval.rounds * (r.interval.work + r.interval.rest)) / 60;
      else if (r.kind === "timer") cardio += outsideCardio(role, r.name) ?? (r.minutes ?? 10) * (/locker|ausfahren|auslaufen|grundlage|gehen/i.test(r.name) ? 0.5 : 1);
    }
    const beasts: { id: string; min: number }[] = [];
    for (const b of blocks.map((x) => finisherBlock(x, week) ?? x)) {
      if (b.type !== "beast") continue;
      const beast = pickBeast(b, { blockId: pb.id, week, profile: prof, state, reduced: false, downgrade: false });
      if (!beast) continue;
      addTo(sets, beastDose(beast, state.user, state));
      const min = beastMinutes(beast, state.beastTimes[beast.id]).min;
      beasts.push({ id: beast.id, min });
      if (b.pace !== "easy") cardio += min;
    }
    return [{ role: d.role, sets, cardio, beasts }];
  });
}

/** Dosis dieser Ordenswoche (dose.ts): Ziel je Muskel und Kondition, Obergrenze, Stufe der Welle */
export function doseAt(state: AppState, pb: PlanBlock, week: number): DoseWeek | null {
  return doseWeek(state, pb, week, { fixedSets: plannedWeekSets, fixedCardio: plannedCardio, beastSlots: (st, p, w) => weekBeastBlocks(st, p, w).length });
}
/** Anteil einer Bestie, der auf unterversorgte Muskeln fällt (0…1) */
function balanceScore(b: Beast, deficit: Share, user: UserProfile): number {
  const sh = beastDose(b, user);
  let hit = 0, tot = 0;
  for (const [m, v] of Object.entries(sh)) { if (!(m in BAL_TARGET)) continue; tot += v; hit += v * (deficit[m] ?? 0); }
  return tot ? hit / tot : 0;
}

/** Kürzeste Bestie, die das Budget noch zulässt (Minuten) */
const MIN_BEAST = 6;
/** Tageslimit: eigene Obergrenze der Rolle, sonst ihre Dauer, mindestens der Richtwert des Ordens. Minus alles außer dieser Bestie. */
export function beastBudget(block: Extract<Block, { type: "beast" }>, opts: BeastOpts): number {
  const pb = opts.state.plan.find((p) => p.id === opts.blockId);
  const f = pb ? weekFocus(opts.state, pb, opts.week) : undefined;
  const role = f ? Object.values(f.roles).find((r) => r.blocks.some((b) => b.type === "beast" && b.id === block.id)) : undefined;
  if (!f || !role) return Infinity;
  const boost = !!opts.boost && !opts.reduced;
  const cap = (role.cap ?? Math.max(role.minutes, f.session_min)) + (boost ? BOOST_MIN : 0);
  const at = roleAt(role, opts.profile);
  // Budget immer mit vollen Sätzen rechnen: −1 Satz (Entlastung, vor der Testwoche) soll die Bestie nicht ändern
  const e = estimateRole(at, opts.profile, opts.state.user, opts.week, false, boost);
  // Schwert über Stufe 1 (Basics, längere Stufen): der Tag wird länger, die Bestie bleibt
  const sword = opts.profile.has.sword ? at.blocks.reduce((s, b) => s + (b.type === "module" && isWeaponModule(b.module) ? weaponSeconds(b.module, b.variant, opts.state.user.skills ?? null, boost) - weaponSeconds(b.module, b.variant, undefined, boost) : 0), 0) / 60 : 0;
  return cap + sword - (e.total - blockSeconds(block, opts.profile, false, boost) / 60);
}

/** Liegt der Bestienblock im Falken (Zeichen Athletik) am Tag nach einem Sprint- oder Sprungtag? (Rolle des Vortags
    über `dayRoleMap`; Montag schaut auf den Sonntag derselben Wochenfolge) */
export function afterExplosiveDay(state: AppState, pb: PlanBlock, week: number, blockId: string): boolean {
  if (pb.klammer !== "athletik") return false;
  const f = weekFocus(state, pb, week);
  if (!f) return false;
  const days = dayRoleMap(state, pb, f, week);
  const own = days.find((d) => f.roles[d.role]?.blocks.some((b) => (b.type === "beast" && b.id === blockId) || (b.type === "superset" && `fin-${b.slots[0]?.id}` === blockId)));
  if (!own) return false;
  const prev = WEEKDAYS[(WEEKDAYS.indexOf(own.day) + 6) % 7];
  const role = days.find((d) => d.day === prev);
  const r = role && f.roles[role.role];
  if (!r) return false;
  const slots = r.blocks.flatMap((b) => (b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : b.type === "contrast" ? [b.heavy, b.explosive] : []));
  return slots.some((s) => s.kind !== "interval" && s.kind !== "timer" && EXPLOSIVE.test(s.name));
}

function pickWith(block: Extract<Block, { type: "beast" }>, opts: BeastOpts, avoid: Set<string>): Beast | null {
  const { profile, state } = opts;
  const pb = state.plan.find((p) => p.id === opts.blockId);
  const seed = `${opts.blockId}:${block.id}`;
  const fresh = (b: Beast) => !beastFamily(b.id).some((x) => avoid.has(x));
  let classes = block.classes?.length ? block.classes : (["bestie", "ungeheuer"] as BeastClass[]);
  // Cardio-Erhalt (1.93): Länge ist der Zweck — kein Kürzen über −1 Satz, Kurz oder Energie
  if (opts.downgrade && !block.cardioKeep) classes = classes.map((c) => CLASS_ORDER[Math.max(0, CLASS_ORDER.indexOf(c) - 1)]);
  if (opts.reduced && !block.cardioKeep) classes = ["plage"];
  else if (opts.boost && !block.pool?.length) classes = classes.map(boostClass);
  // Falke (1.32): am Tag nach einem Sprint- oder Sprungtag keine uralte oder verfluchte Bestie
  if (pb && !block.cardioKeep && afterExplosiveDay(state, pb, opts.week, block.id)) classes = [...new Set(classes.map((c) => (c === "uralte" || c === "verfluchte" ? "ungeheuer" : c)))];
  let lo = Math.min(...classes.map((c) => CLASS_RANGE[c][0])), hi = Math.max(...classes.map((c) => CLASS_RANGE[c][1]));
  // Zeitbudget: die Bestie darf die Dauer des Tages nicht reißen (Rest der Einheit geschätzt, inkl. Aufwärmsätzen)
  const budget = beastBudget(block, opts);
  if (budget < hi && !(block.cardioKeep && !block.testShort)) { hi = Math.max(MIN_BEAST, budget); if (hi <= lo) lo = 0; }
  // Harte Einheit (1.98): mindestens fünf Minuten auf Zeit, auch wenn der Tag dafür etwas länger wird
  if (block.hardKeep && !opts.reduced) { hi = Math.max(hi, HARD_ROOM); lo = Math.max(lo, HARD_MIN - 0.05); }
  // Cardio-Erhalt (1.96): mindestens 30 Minuten im Grundtempo
  if (block.cardioKeep && !block.testShort) lo = Math.max(lo, 29.9);
  const inSlot = (m: number) => m > lo && m <= hi;
  const skills = state.user.skills ? new Set(state.user.skills) : null;
  // Fehlt ein Skill, kommt die Bestie mutiert: die betroffenen Übungen durch ihren Ersatz getauscht.
  // Fehlt am Ort, was ein Cardio-Element braucht (Strecke für Läufe und Sprints, Rudergerät, Rad), wird nur dieses Element
  // umgerechnet — ebenfalls mutiert; alle mutierten Varianten teilen sich eine Bestzeit, das Original behält seine eigene.
  // Kann der Ort die Lücke durch kein Gerät füllen, wird die Bestie dort gar nicht gewählt.
  const serve = (b: Beast): Beast | null => {
    const x = beastOk(b, skills) ? b : hexFor(b, skills);
    if (!x) return null;
    const fits = ![x.work, ...(x.parts?.map((q) => q.work) ?? [])].some((w) => hasLocText(w, profile));
    return fits ? x : beastLocSub(x, profile);
  };
  // Leise: nur Bestien ohne Sprünge, Burpees, Sprints und Co.
  // Leise: keine Sprünge, Burpees, Sprints und Co.; Kein Platz: nur Bestien auf der Stelle
  const ok = (b: Beast) => beastFits(b, profile) && serve(b) != null && beastForDay(serve(b)!, profile);
  // Cardio-Erhalt im Grundtempo (1.93.1): auf Zeit gebaute Bestien dauern länger
  const min = (b: Beast) => { const m = beastMinutes(b, state.beastTimes[b.id]).min; return block.cardioKeep ? easyMinutes(b, m) : m; };

  // Zwischenwert (Conqueror): dieselbe Bestie wie in Woche 1
  if (block.benchmark_every && opts.week > 1 && (opts.week - 1) % block.benchmark_every === 0 && !opts.reduced) {
    const w1 = pickBeast(block, { ...opts, boost: false, week: 1, reduced: false });
    if (w1) return w1;
  }

  // Woche vor dem Zwischenwert: dessen Bestie hier nicht nehmen
  if (block.benchmark_every && opts.week % block.benchmark_every === 0 && opts.week > 1) {
    const w1 = pickBeast(block, { ...opts, boost: false, week: 1, reduced: false });
    if (w1) beastFamily(w1.id).forEach((x) => avoid.add(x));
  }
  // Kandidaten (Serien erst zusammensetzen, wenn sie gewählt sind)
  type Cand = { kind: BeastKind; units: Beast[]; fam: string[]; k?: number; split?: number };
  // Eigener Pool (z. B. Arm-Finisher): nur diese Bestien, sie wechseln sich ab. Passt keine zum Ort, der allgemeine Pool.
  let own = block.pool?.length ? BEASTS.filter((b) => block.pool!.includes(b.id) && ok(b)) : [];
  if (block.strict && !own.length) return null;
  // Cardio-Erhalt (1.96): Abwechslung geht vor — ist im Fahrtspiel-Pool am Ort nichts Frisches, eine andere lange Bestie im Grundtempo
  if (block.cardioKeep && own.length && !own.some(fresh)) own = [];
  // Fahrtspiel-Bestien (1.93) nur für den Cardio-Erhalt
  const singles = (own.length ? own : BEASTS.filter((b) => ok(b) && (!b.fahrtspiel || !!block.cardioKeep))).map((b) => serve(b)!);
  const mins = new Map(singles.map((b) => [b.id, min(b)]));
  const fam1 = new Map(singles.map((b) => [b.id, beastFamily(b.id)[0]]));
  const cands: Cand[] = [];
  // Cardio-Erhalt: ganze Bestien im Grundtempo; reichen sie nicht für 30 Minuten, ×2, ×3 oder eine Plage dahinter
  const keep = !!block.cardioKeep && !block.testShort;
  const plagues = keep ? BEASTS.filter((b) => !b.fahrtspiel && ok(b) && beastMinutes(b, state.beastTimes[b.id]).min <= CLASS_RANGE.plage[1]).map((b) => serve(b)!) : [];
  for (const b of singles) {
    const m = mins.get(b.id)!, f = [fam1.get(b.id)!];
    if (inSlot(m)) cands.push({ kind: "single", units: [b], fam: f });
    if (keep) {
      // Rundenzahl des Originals ist fest (Friedrich, 1.96.1): zu kurz → ×2, ×3; wäre das zu viel, eine Plage dahinter
      if (m > lo) continue;
      const k = [2, 3].find((n) => inSlot(m * n));
      if (k) cands.push({ kind: "double", units: [b], fam: f, k });
      else for (const p of plagues) {
        const pf = beastFamily(p.id)[0], pm = min(p);
        if (pf === f[0] || !inSlot(m + pm + COMBO_REST / 60)) continue;
        mins.set(p.id, pm);
        cands.push({ kind: "pair", units: [b, p], fam: [f[0], pf] });
      }
      continue;
    }
    if (inSlot(m * 2)) cands.push({ kind: "double", units: [b], fam: f, k: 2 });
    // Triple (1.22): dreimal am Stück, wenn es ins Fenster passt
    if (inSlot(m * 3)) cands.push({ kind: "double", units: [b], fam: f, k: 3 });
    // Partials (1.22): jede Rundenzahl ab 1, die ins Fenster passt — die Feinheit der Dosis.
    // Zusammen wiegen sie so viel wie eine Form, damit Bestien mit vielen Runden den Pool nicht fluten.
    if (m <= hi && canShorten(b)) {
      const parts: Cand[] = [];
      for (let k = 1; k < b.rounds; k++) {
        const sb = shortBeast(b, k);
        if (!sb) break;
        const mm = sb.minutes * (m / b.minutes);
        if (inSlot(mm)) { mins.set(sb.id, mm); parts.push({ kind: "single", units: [sb], fam: f }); }
      }
      for (const c of parts) cands.push({ ...c, split: parts.length + 1 });
    }
    // Zu lang fürs Fenster: Kurzform mit so vielen Runden, wie hineinpassen (zählt als Einzelbestie)
    if (m > hi && canShorten(b)) {
      // Längste Kurzform, die passt (Leitern: die ersten Stufen, Buy-in und Buy-out bleiben)
      for (let k = b.rounds - 1; k >= 1; k--) {
        const sb = shortBeast(b, k);
        if (!sb) break;
        const mm = sb.minutes * (m / b.minutes);
        if (mm > hi) continue;
        if (inSlot(mm)) { mins.set(sb.id, mm); cands.push({ kind: "single", units: [sb], fam: f }); }
        break;
      }
    }
  }
  const shortest = Math.min(...mins.values());
  const short = keep ? [] : singles.filter((b) => mins.get(b.id)! + shortest + COMBO_REST / 60 <= hi);
  for (let i = 0; i < short.length; i++) for (let j = i + 1; j < short.length; j++) {
    if (!inSlot(mins.get(short[i].id)! + mins.get(short[j].id)! + COMBO_REST / 60)) continue;
    // Reihenfolge fest per Hash, damit jede Bestie mal zuerst kommt
    const pair = hash(seed + short[i].id + short[j].id) % 2 ? [short[i], short[j]] : [short[j], short[i]];
    cands.push({ kind: "pair", units: pair, fam: pair.map((x) => fam1.get(x.id)!) });
  }
  const build = (c: Cand): Beast => (c.kind === "single" ? c.units[0] : c.kind === "double" ? composeBeast([[c.units[0], c.k ?? 2]]) : composeBeast(c.units.map((x) => [x, 1] as [Beast, number])));
  const freshC = (c: Cand) => !c.fam.some((x) => avoid.has(x));
  if (!cands.length) {
    // Nichts passt ins Fenster: die Einzelbestie mit der nächstliegenden Dauer
    const mid = (lo + Math.min(hi, 60)) / 2;
    return singles.filter(fresh).sort((a, c) => Math.abs(min(a) - mid) - Math.abs(min(c) - mid))[0] ?? singles[0] ?? null;
  }

  // Varianz im Orden: wann war welche Bestie zuletzt dran (alle Tage dieser Phase, geplant und geloggt)
  const lastUsed = new Map<string, number>();
  const beastVol: Share = {};
  // Diese Woche schon vergeben (Bestienplätze davor, in Tagesreihenfolge): Restziel der Dosis
  const weekDose: Share = {};
  let weekMin = 0;
  const mark = (id: string, w: number) => beastFamily(id).forEach((f) => lastUsed.set(f, Math.max(lastUsed.get(f) ?? 0, w)));
  if (pb) {
    for (let k = 1; k <= opts.week; k++) {
      const targets = weekBeastBlocks(state, pb, k);
      const upto = k < opts.week ? targets.length : targets.findIndex(([b]) => b.id === block.id);
      // Vorwochen mit Log: Varianz nur aus dem, was lief (unten); Geplantes zählt nur noch für die Dosis (1.51.6)
      const planMarks = k === opts.week || !loggedWeek(state, pb.id, k);
      for (let i = 0; i < Math.max(0, upto); i++) {
        const [b, prof] = targets[i];
        const x = pickBeast(b, { ...opts, boost: false, week: k, profile: prof, reduced: false });
        if (x && planMarks) { mark(x.id, k); const d = beastDose(x, state.user, state); addTo(beastVol, d); if (k === opts.week) { addTo(weekDose, d); weekMin += min(x); } }
      }
      // Block, der nicht im Wochenplan steht (z. B. Test oder Sonderfall): eigene Vorwochen zählen trotzdem
      if (k < opts.week && planMarks && !targets.some(([b]) => b.id === block.id)) {
        const x = pickBeast(block, { ...opts, boost: false, week: k, reduced: false });
        if (x) mark(x.id, k);
      }
    }
    // Geloggt: nur Vorwochen. Die laufende Woche zählt über die Planung, sonst wechselt die Bestie, sobald man eine Zeit speichert.
    for (const se of state.sessions) if (se.blockId === opts.blockId && se.week < opts.week) allRuns(se).forEach((r) => {
      mark(r.id, se.week);
      // Dosis aus Vorwochen mit Log: nur Gelaufenes (1.51.6)
      const bx = loggedWeek(state, pb.id, se.week) ? beastById(r.id) : null;
      if (bx) addTo(beastVol, beastDose(bx, state.user, state));
    });
  }
  const age = (c: Cand) => Math.max(0, ...c.fam.map((f) => lastUsed.get(f) ?? 0)); // 0 = noch nie
  // Dosis (1.22): Rangfolge Zeitfenster > Obergrenze > Varianz > Dosis.
  const dw = pb ? doseAt(state, pb, opts.week) : null;
  const unitDose = (u: Beast) => beastDose(u, state.user, state);
  const candDose = (c: Cand): Share => { const o: Share = {}; for (const u of c.units) addTo(o, unitDose(u), c.kind === "double" ? c.k ?? 2 : 1); return o; };
  const candMin = (c: Cand) => c.units.reduce((s0, u) => s0 + (mins.get(u.id) ?? min(u)), 0) * (c.kind === "double" ? c.k ?? 2 : 1);
  const over = (c: Cand): number => {
    if (!dw) return 0;
    // Gruppenebene: Raum = Summe des Raums ihrer Muskel bis zur Obergrenze
    const d = groupShare(candDose(c));
    let o = 0;
    for (const [g, ms] of Object.entries(DOSE_GROUPS)) {
      const room = ms.reduce((a, mu) => a + Math.max(0, (dw.cap[mu] ?? Infinity) - (dw.fixed[mu] ?? 0) - (weekDose[mu] ?? 0)), 0);
      o += Math.max(0, (d[g] ?? 0) - room);
    }
    return o;
  };
  // Rangfolge: Zeitfenster > Varianz > Obergrenze > Dosis. Varianz im Orden bleibt vorrangig (nie dieselbe Bestie wie
  // letzte Woche, erst alle anderen); unter den gleich frischen Kandidaten schiebt keiner einen Muskel über die
  // Obergrenze, solange einer es nicht tut — sonst gewinnt der kleinste Überhang.
  let pool = cands.filter(freshC);
  if (!pool.length && block.strict) return null; // Finisher: lieber das Superset als dieselbe Bestie wie letzte Woche
  if (!pool.length) pool = cands;
  // Auffüllen (1.50, Slayer-Pilot; seit 1.68 für alle Orden, abschaltbar mit `fill: false`): Bedarf vor Abwechslung.
  // Unter den frischen Kandidaten (nie die Vorwoche) die, die die Lücken der Woche am besten schließt; ein Überhang über
  // die Obergrenze bis zu einem Satz ist erlaubt.
  if (block.fill !== false && dw) {
    const cover = (c: Cand) => {
      const d = groupShare(candDose(c));
      let hit = 0;
      for (const [g, ms] of Object.entries(DOSE_GROUPS)) hit += Math.min(ms.reduce((a0, mu) => a0 + Math.max(0, (dw.muscle[mu] ?? 0) - (dw.fixed[mu] ?? 0) - (weekDose[mu] ?? 0)), 0), d[g] ?? 0);
      return hit;
    };
    // 1.68 (für alle): erst die, die unter der Obergrenze bleiben, dann bis ein Satz Überhang; ohne echte Lücke
    // (keine Bestie deckt etwas) entscheidet wie sonst die Abwechslung
    // Abwechslung bleibt gewahrt: gefüllt wird unter den am längsten nicht gelaufenen (keine Familie doppelt im Orden)
    const oldest = Math.min(...pool.map(age));
    const fresh = pool.filter((c) => age(c) === oldest);
    const under0 = fresh.filter((c) => over(c) <= 0.01 && cover(c) > 0.5);
    const ok = under0.length ? under0 : fresh.filter((c) => over(c) <= 1 && cover(c) > 0.5);
    const k0 = (c: Cand) => c.units.map((x) => x.id).join("+");
    const best = [...ok].sort((a0, c0) => cover(c0) - cover(a0) || hash(seed + k0(a0)) - hash(seed + k0(c0)))[0];
    if (best) return build(best);
  }
  // Varianz zuerst: die am längsten nicht gelaufenen Bestien. Darin bleibt eine unter der Obergrenze, wenn es geht;
  // sonst der kleinste Überhang, solange er höchstens einen Satz beträgt. Erst bei mehr weicht die Wahl auf die nächste
  // Altersklasse aus, die unter der Obergrenze bleibt. Nie die Vorwoche (oben ausgeschlossen).
  const ages = [...new Set(pool.map(age))].sort((a0, c0) => a0 - c0);
  const ov = new Map(dw ? pool.map((c) => [c, over(c)]) : []);
  const under = (c: Cand) => !dw || ov.get(c)! <= 0.01;
  const first = pool.filter((c) => age(c) === ages[0]);
  if (!dw || first.some(under)) pool = first.filter(under);
  else {
    const least = Math.min(...first.map((c) => ov.get(c)!));
    const okAge = least > 1 ? ages.find((a0) => pool.some((c) => age(c) === a0 && under(c))) : undefined;
    pool = okAge != null ? pool.filter((c) => age(c) === okAge && under(c)) : first.filter((c) => ov.get(c)! <= least + 0.01);
  }

  // Form gleichrangig: erst Einzel, Doppel oder Serie (je gleich wahrscheinlich), dann die Bestie nach Ziel gewichtet
  const r = (salt: string) => hash(`${seed}:${opts.week}:${salt}`) / 4294967296;
  const kinds = [...new Set(pool.map((c) => c.kind))].sort();
  const kind = kinds[Math.floor(r("kind") * kinds.length)];
  const key = (c: Cand) => c.units.map((x) => x.id).join("+");
  const list = pool.filter((c) => c.kind === kind).sort((a, c) => hash(seed + key(a)) - hash(seed + key(c)));
  const goal = pb ? weekFocus(state, pb, opts.week)?.goals.primary : undefined;
  const gw = (goal && GOAL_W[goal]) || { cardio: 0.7, core: 0.7, strength: 0.7 };
  // Muskelbalance des Ordens bis hierher: feste Sätze aller bisherigen Wochen plus die Bestien davor
  const have: Share = { ...beastVol };
  if (pb) for (let k = 1; k <= opts.week; k++) addTo(have, plannedWeekSets(state, pb, k));
  const deficit = muscleDeficit(have);
  const base = (c: Cand) => c.units.reduce((sum, u) => { const m = mixOf(u); return sum + (0.2 + m.cardio * gw.cardio + m.core * gw.core + m.strength * gw.strength) * (1 + BAL_K * balanceScore(u, deficit, state.user)); }, 0) / c.units.length;
  // Dosis-Gewicht: Abdeckung des Restziels (Muskel und Kondition), Stufen-Bonus; Partials teilen sich ihr Gewicht
  const doseMult = (c: Cand): number => {
    if (!dw) return 1;
    // Auffüllen je Gruppe: Rest = Summe der Fehlbeträge ihrer Muskeln
    const d = groupShare(candDose(c));
    let need = 0, hit = 0;
    for (const [g, ms] of Object.entries(DOSE_GROUPS)) {
      const rest = ms.reduce((a, mu) => a + Math.max(0, (dw.muscle[mu] ?? 0) - (dw.fixed[mu] ?? 0) - (weekDose[mu] ?? 0)), 0);
      need += rest; hit += Math.min(rest, d[g] ?? 0);
    }
    const cRest = Math.max(0, dw.cardio - dw.fixedCardio - weekMin);
    const mCover = need > 0 ? hit / need : 0, cCover = cRest > 0 ? Math.min(1, candMin(c) / cRest) : 0;
    const wm = dw.modes.muscle === "maintain" ? 0.5 : 1, wc = dw.modes.cardio === "maintain" ? 0.5 : 1;
    let mult = 1 + DOSE_K * (wm * mCover + wc * cCover) / (wm + wc);
    if (dw.stage >= 2 && c.units.some(isAdvancedBeast)) mult *= 1.3;
    if (dw.stage >= 3 && c.units.some((u) => beastRegion(u) === "sued")) mult *= 1.3;
    return mult;
  };
  const weight = (c: Cand) => (base(c) * doseMult(c)) / Math.sqrt(c.split ?? 1);
  const ws = list.map((c) => weight(c) ** 2);
  let u = r("pick") * ws.reduce((x, y) => x + y, 0);
  for (let i = 0; i < list.length; i++) { u -= ws[i]; if (u <= 0) return build(list[i]); }
  return build(list[list.length - 1]);
}

/* ---------- Warm-up, Cool-down, Module ---------- */
export interface DrillView extends Drill {
  groups: { label: string; value: number; sets: number }[];
}

export function expandDrills(listNames: string[] | undefined, _user: UserProfile, week: number): DrillView[] {
  const seen = new Set<string>();
  const out: DrillView[] = [];
  for (const ln of listNames ?? []) {
    for (const d of DRILL_LISTS[ln] ?? []) {
      if (seen.has(d.id)) continue;
      seen.add(d.id);
      out.push(drillView(d, week));
    }
  }
  return out;
}

const DRILL_BY_ID = new Map(Object.values(DRILL_LISTS).flat().map((d) => [d.id, d] as const));

/** Alle Warm-up- bzw. Cool-down-Übungen des Katalogs (Cool-down: Listen „cd_…“), nach Namen */
export function drillPool(kind: "wu" | "cd", p?: EquipmentProfile): Drill[] {
  const out = new Map<string, Drill>();
  for (const [ln, list] of Object.entries(DRILL_LISTS)) {
    if (ln.startsWith("cd_") !== (kind === "cd") || (ln.startsWith("sword") && p && !p.has.sword)) continue;
    for (const d of list) if (!out.has(d.id)) out.set(d.id, d);
  }
  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name, "de"));
}

/** Warm-up oder Cool-down eines Tages: Listen der Rolle, ohne Entferntes, plus eigene Ergänzungen */
/** Ausklang (1.29): Endet der Trainingsteil hart — Bestie, Finisher statt Superset oder Satzende-Technik —, beginnt
    das Cool-down mit zwei Minuten lockerem Gehen. Sinkt die Intensität zum Ende, wird die Einheit angenehmer
    erinnert (Hutchinson et al., 2020). */
export function isHardEnd(role: Role, week: number): boolean {
  const ab = isAWeek(week) ? "A" : "B";
  const last = role.blocks.filter((b) => !b.rotation || b.rotation === ab).pop();
  if (!last) return false;
  if (last.type === "beast") return true;
  if (last.type === "single") return !!last.slot.finish;
  if (last.type === "superset") return !!finisherBlock(last, week) || !!last.slots[last.slots.length - 1]?.finish;
  return false;
}
/** Cool-down einer Einheit, mit Ausklang nach hartem Ende (nicht am Kurztag) */
// Seit 1.51.8 (Friedrich) ohne vorangestelltes Gehen; die Bauchatmung (Bibliothek, wählbar) nimmt ihre Minuten aus dem Profil
export function coolDrills(role: Role, p: EquipmentProfile | undefined, user: UserProfile, week: number, _short = false, mob?: Mobility): DrillView[] {
  return roleDrills(role, "cd", p, user, week, mob);
}

/* Warm-up je Einheit (1.50, „Never train on dysfunction“): Statt fester Listen leitet „auto“ das Warm-up aus den Übungen
   des Tages ab. Erst mobilisieren, dann kurz dehnen, dann aktivieren, zuletzt das Spezifische (Schwert, Sprung, Lauf).
   Jeden Tag Cat-Cow; Oberkörper: Nacken, Türrahmen, Ausschultern, bei Überkopfdrücken Schultervorbereitung;
   Unterkörper: Kneeling Knight, 90/90, bei Kniebeuge oder Kreuzheben Frosch und Beinvorbereitung. Reiner Oberkörpertag
   dehnt nichts am Unterkörper und umgekehrt. Kurze statische Dehnung vor dem Training kostet kaum Leistung, wenn
   dynamische Arbeit folgt (Behm et al., 2016). */
const UPPER = new Set(["Brust", "Rücken", "Schultern", "Bizeps", "Trizeps", "Nacken"]);
const LOWER = new Set(["Quadrizeps", "Beinbeuger", "Gesäß", "Waden", "Adduktoren"]);
const OVERHEAD = /shoulder press|overhead press|military|pike push|handstand|push press|landmine press/i;
const OVERHEAD_RE = OVERHEAD;
const DEEP_LOWER = /squat|deadlift|romanian|rdl|good morning|clean|snatch/i;
export function autoWarmLists(role: Role, week: number): string[] {
  const ab = isAWeek(week) ? "A" : "B";
  const blocks = role.blocks.filter((b) => !b.rotation || b.rotation === ab);
  const slots = blocks.flatMap((b) => (b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : b.type === "contrast" ? [b.heavy, b.explosive] : []));
  // Sprünge, Würfe, Sprints bekommen die Sprungvorbereitung, keine Dehnung der Beine
  const strength = slots.filter((s) => (s.kind ?? "strength") === "strength" && !EXPLOSIVE.test(s.name));
  const ms = new Set(strength.flatMap((s) => Object.keys(musclesOf(s.name))));
  const upper = [...ms].some((m) => UPPER.has(m));
  const lower = [...ms].some((m) => LOWER.has(m)) || strength.some((s) => DEEP_LOWER.test(s.name));
  const explosive = slots.some((s) => s.kind !== "interval" && s.kind !== "timer" && EXPLOSIVE.test(s.name));
  const runs = slots.some((s) => (s.kind === "interval" || s.kind === "timer") && /lauf|run|sprint|jog/i.test(s.name));
  const sword = blocks.some((b) => b.type === "module" && isWeaponModule(b.module));
  const out = ["wu_catcow"];
  if (upper) out.push("wu_neck", "dislocate");
  if (lower) out.push("hip9090");
  if (upper) out.push("wu_doorway");
  if (lower) out.push("wu_knight");
  if (lower && strength.some((s) => DEEP_LOWER.test(s.name))) out.push("wu_frog", "lower_prep");
  // Überkopf (1.51.2, Friedrich): dazu Brustwirbelsäule strecken und Latissimus dehnen — beide begrenzen die Armhebung
  if (upper && strength.some((s) => OVERHEAD.test(s.name))) out.push("shoulder_prep", "thoracic_roller", "lat_box");
  if (sword) out.push("sword_prep");
  if (runs) out.push("run_prep");
  if (explosive) out.push("jump_prep");
  return out;
}
/** Listen des Warm-ups einer Rolle: „auto“ wird zur abgeleiteten Folge, weitere Namen bleiben an ihrer Stelle */
export function warmLists(role: Role, week: number): string[] {
  const raw = role.warmup ?? ["base"];
  return raw.includes("auto") ? [...new Set(raw.flatMap((l) => (l === "auto" ? autoWarmLists(role, week) : [l])))] : raw;
}

/* Tages-Warm-up und -Cool-down (1.60, Friedrich: „never train on dysfunction“, sonst nichts doppelt). Aufwärmsätze vor
   der ersten schweren Übung und die Iso-Übung vor dem großen Lift gibt es schon. Das Warm-up macht in 3–4 Übungen frei,
   was die Übungen des Tages an Beweglichkeit brauchen; das Cool-down hält 2 große Dehnungen der trainierten Teile, dazu
   Trapez und Nacken (1.51.3). Zeigt ein Beweglichkeits-Messpunkt eine engere Seite, ersetzt der passende Drill einen
   allgemeinen; die engere Seite beginnt und hält länger, ohne Extra-Sätze. */
type Demand = "squat" | "hinge" | "overhead" | "press" | "pull" | "arms";
const DEMAND_RE: [Demand, RegExp][] = [
  ["overhead", OVERHEAD_RE],
  ["hinge", /deadlift|rdl|romanian|good morning|hip thrust|swing|hinge|nordic|leg curl|back extension|hyperext|glute|jefferson/i],
  ["squat", /squat|lunge|split|leg press|step-up|pistol|cossack|leg extension|hack|sissy/i],
  ["press", /bench|push-up|dip|fly|chest|press/i],
  ["pull", /row|pull|chin|lat |pulldown|face pull|rear delt|reverse pec|shrug/i],
  ["arms", /curl|tricep|kickback|pushdown|lateral raise|skull/i],
];
const WU_BY: Record<Demand, string[]> = {
  squat: ["wu-ankle", "wu-knight", "wu-frog"], hinge: ["wu-sqtoe", "wu-9090"], overhead: ["wu-thor-stand", "wu-latbox", "wu-wallslide"],
  press: ["wu-doorway", "wu-wallslide"], pull: ["wu-dislocate", "wu-thread"], arms: ["wu-dislocate", "wu-doorway"],
};
const CD_BY: Record<Demand, string[]> = {
  squat: ["cd-couch", "cd-pigeon"], hinge: ["cd-wallhinge", "cd-pigeon"], overhead: ["cd-puppy"], press: ["cd-pec-door"], pull: ["cd-puppy"], arms: ["cd-pec-door"],
};
const UPPER_D: Demand[] = ["overhead", "press", "pull", "arms"], LOWER_D: Demand[] = ["squat", "hinge"];
function hasTraining(role: Role): boolean { return role.blocks.some((b) => b.type === "single" || b.type === "superset" || b.type === "contrast"); }
/** Anforderungen des Tages, gewichtet (erste Übung doppelt) */
export function dayDemands(role: Role, week: number): Map<Demand, number> {
  const ab = isAWeek(week) ? "A" : "B";
  const slots = role.blocks.filter((b) => !b.rotation || b.rotation === ab)
    .flatMap((b) => (b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : b.type === "contrast" ? [b.heavy] : []))
    .filter((s) => (s.kind ?? "strength") === "strength" && !EXPLOSIVE.test(s.name));
  const out = new Map<Demand, number>();
  slots.forEach((s, i) => {
    const d = DEMAND_RE.find(([k, re]) => re.test(s.name) && !(k === "press" && /leg press/i.test(s.name)))?.[0];
    if (d) out.set(d, (out.get(d) ?? 0) + (i === 0 ? 2 : 1));
  });
  return out;
}
const boostSide = (v: DrillView, _side: "links" | "rechts", labels: string[]): DrillView => {
  const i = v.groups.findIndex((g) => labels.some((l) => g.label.toLowerCase().startsWith(l)));
  if (i < 0) return v;
  const g = { ...v.groups[i], value: v.mode === "hold" ? Math.round((v.groups[i].value * TIGHT_HOLD) / 5) * 5 : Math.round(v.groups[i].value * TIGHT_HOLD), label: `${v.groups[i].label} (enger)` };
  return { ...v, groups: [g, ...v.groups.filter((_, j) => j !== i)] };
};
export function dayDrills(role: Role, kind: "wu" | "cd", p: EquipmentProfile | undefined, week: number, mob: Mobility = {}): DrillView[] {
  const dem = dayDemands(role, week);
  const order = [...dem.entries()].sort((a, b) => b[1] - a[1]).map(([d]) => d);
  const upper = order.some((d) => UPPER_D.includes(d)), lower = order.some((d) => LOWER_D.includes(d));
  const view = (id: string) => { const d = DRILL_BY_ID.get(id); return d ? drillView(d, week) : null; };
  const pick = (by: Record<Demand, string[]>, n: number, start: string[] = []) => {
    const out = [...start];
    for (let round = 0; out.length < n && round < 3; round++)
      for (const d of order) { const id = by[d][round]; if (id && !out.includes(id) && out.length < n) out.push(id); }
    return out;
  };
  const replace = (ids: string[], id: string, fixed: number) => (ids.includes(id) ? ids : ids.length > fixed ? [...ids.slice(0, -1), id] : [...ids, id]);
  if (kind === "wu") {
    const ab = isAWeek(week) ? "A" : "B";
    const blocks = role.blocks.filter((b) => !b.rotation || b.rotation === ab);
    const slots = blocks.flatMap((b) => (b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : b.type === "contrast" ? [b.heavy, b.explosive] : []));
    const act: string[] = [];
    if (blocks.some((b) => b.type === "module" && isWeaponModule(b.module)) && p?.has.sword) act.push(DRILL_LISTS.sword_prep[0].id);
    if ((role.warmup ?? []).includes("stab_prep")) act.push(DRILL_LISTS.stab_prep[0].id);
    if (!p?.quiet && slots.some((s) => s.kind !== "interval" && s.kind !== "timer" && EXPLOSIVE.test(s.name))) act.push("wu-askip");
    // Schnelligkeit zum Schluss (Slayer, Montag): Sprint, ohne Strecke High Jumps
    if (!p?.quiet && (role.warmup ?? []).includes("speed_finish")) act.push(DRILL_LISTS.speed_finish[0].id);
    const activity = act.slice(-2);
    let ids = order.length ? pick(WU_BY, 4 - activity.length) : ["wu-catcow", "wu-9090", "wu-dislocate"].slice(0, 4 - activity.length);
    if (mob.shoulder && upper) ids = replace(ids, mob.shoulder.where === "unten" ? "wu-crossbody" : "wu-thor-stand", 1);
    if (mob.hip && lower) ids = replace(ids, "wu-legswing", 1);
    const out = [...ids, ...activity].map(view).filter((v): v is DrillView => !!v);
    return out.map((v) => (mob.shoulder && upper && (v.id === "wu-crossbody" || (v.id === "wu-doorway" && mob.shoulder.where === "unten")) ? boostSide(v, mob.shoulder.side, [mob.shoulder.side])
      : mob.hip && lower && v.id === "wu-legswing" ? boostSide(v, mob.hip.side, [mob.hip.side]) : v));
  }
  let ids = order.length ? pick(CD_BY, 2) : ["cd-puppy", "cd-couch"];
  if ((role.cooldown ?? []).includes("cd_stab")) ids = [ids[0], DRILL_LISTS.cd_stab[0].id].filter(Boolean);
  if (mob.shoulder && upper) ids = replace(ids, mob.shoulder.where === "unten" ? "cd-towel" : "cd-puppy", 1);
  if (mob.hip && lower) ids = replace(ids, "cd-hamstring", 1);
  const out = [...ids].map(view).filter((v): v is DrillView => !!v).map((v) => (mob.shoulder && upper && v.id === "cd-towel" ? boostSide(v, mob.shoulder.side, [mob.shoulder.side === "rechts" ? "rechte" : "linke"])
    : mob.shoulder && upper && mob.shoulder.where === "unten" && v.id === "cd-pec-door" ? boostSide(v, mob.shoulder.side, [mob.shoulder.side])
    : mob.hip && lower && v.id === "cd-hamstring" ? boostSide(v, mob.hip.side, [mob.hip.side]) : v));
  // Trapez und Nacken (1.51.3) seit 1.60.1 nicht mehr fest dabei, im Katalog über den Stift wählbar
  return out;
}

/** UserProfile speichert Skills als Array, die Resolve-Engine erwartet ein Set. */
function availableForUser(name: string, p: EquipmentProfile, user: UserProfile): boolean {
  return available(name, p, user.skills ? new Set(user.skills) : null);
}

export function roleDrills(role: Role, kind: "wu" | "cd", p: EquipmentProfile | undefined, user: UserProfile, week: number, mob?: Mobility): DrillView[] {
  const ed = role.drillEdit?.[kind];
  // Feste Einheit ohne Warm-up der App (2.5): nur, was man selbst dazunimmt
  if (role.own && !role.own.prep && !ed?.add.length) return [];
  // Ausrüstung: fehlt Black Roll oder Ball am Ort (ausdrücklich abgewählt), gilt der Ersatz oder die Übung fällt weg
  const missing = (d: Drill) => (d.needs ?? []).some((n) => p?.has[n] === false)
    || (!!d.exerciseRef && (!p || !availableForUser(d.exerciseRef, p, user)));
  const fit = (v: DrillView): DrillView[] => {
    const d = DRILL_BY_ID.get(v.id);
    if (!d || !missing(d)) return [v];
    return d.instead && !missing(d.instead) ? [drillView(d.instead, week)] : [];
  };
  // Tagbezogen (1.60): Ruhe- und Lauftage behalten ihre eigenen Listen, alle anderen bekommen das schlanke Tages-Warm-up
  const own = kind === "wu" ? (role.warmup ?? []).some((l) => l === "gentle" || l === "run_prep") && !(role.warmup ?? []).includes("auto")
    : (role.cooldown ?? []).some((l) => l === "cd_calm") || (!!role.cooldown && !role.cooldown.length);
  const prep = kind === "wu" && !own && hasTraining(role) ? kenseiPrepDrills(role, p, user, week, mob) : null;
  const base = (prep ?? (own || !hasTraining(role)
    ? expandDrills(kind === "wu" ? warmLists(role, week).filter((l) => !l.startsWith("sword") || !!p?.has.sword) : (role.cooldown ?? ["cd_general"]).filter((l) => l !== "cd_trap"), user, week)
    : dayDrills(role, kind, p, week, mob))).flatMap(fit);
  if (!ed) return base;
  const off = new Set(ed.off);
  const have = new Set(base.map((d) => d.id));
  const pool = new Map(drillPool(kind, p).map((d) => [d.id, d]));
  const extra = ed.add.filter((id) => !have.has(id) && pool.has(id)).map((id) => {
    const d = pool.get(id)!;
    // Bauchatmung (1.51.8): Minuten aus dem Profil, Standard 3
    return drillView(id === "cd-belly" ? { ...d, value: (user.breathMin ?? 3) * 60 } : d, week);
  });
  return [...base, ...extra].filter((d) => !off.has(d.id));
}

/** Kensei-Warm-up-Balance (1.85, Friedrich): Sword-Prep läuft an höchstens zwei Tagen der Woche, bevorzugt Drücken,
    dann Ziehen, dann Ganzkörper, und nur dort, wo der Ort des Tages ein Schwert hat und der Tag nicht Kurz, Leise,
    Schonend oder ausgefallen ist. Kommen so weniger als KENSEI_SWORD_MIN Tage zusammen, entfällt der Sword-Prep
    für die ganze Woche: ein einzelner Termin trägt den Skillerhalt nicht und kostet nur Vorbereitungszeit.
    Rollen ohne Sword-Prep behalten den Gleitschritt als schwertfreie Fußarbeit (kensei_steps). Derselbe Role-Key
    kann keine zwei Warm-ups tragen; doppelt vorkommende Rollen bekommen deshalb keinen Sword-Prep. */
export const KENSEI_SWORD_MIN = 2;
const KENSEI_SWORD_ORDER = ["druecken", "ziehen", "ganzkoerper"];
export function limitKenseiSwordPrep(f: Focus, days: { role: string; eligible: boolean; sword?: boolean }[]): Focus {
  const occurrences = new Map<string, number>();
  for (const d of days) occurrences.set(d.role, (occurrences.get(d.role) ?? 0) + 1);
  const ok = new Set(days.filter((d) => d.eligible && d.sword !== false && (occurrences.get(d.role) ?? 0) === 1
    && f.roles[d.role]?.warmup?.includes("kensei_sword")).map((d) => d.role));
  // Skill-Karte Schwert (2.4): Sie zählt als einer der beiden Termine und ersetzt an ihrem Tag das Schwert-Warm-up
  const star = days.map((d) => d.role).find((rk) => f.roles[rk]?.blocks.some((b) => b.type === "module" && b.variant === "stern"));
  const min = star ? KENSEI_SWORD_MIN - 1 : KENSEI_SWORD_MIN;
  let chosen = KENSEI_SWORD_ORDER.filter((rk) => ok.has(rk) && rk !== star).slice(0, min);
  if (chosen.length < min) chosen = [];
  const roles = { ...f.roles };
  let changed = false;
  for (const [rk, role] of Object.entries(f.roles)) {
    if (!role.warmup?.includes("kensei_sword") || chosen.includes(rk)) continue;
    roles[rk] = rk === star ? { ...role, warmup: role.warmup.filter((l) => l !== "kensei_sword") } : { ...role, warmup: role.warmup.map((l) => (l === "kensei_sword" ? "kensei_steps" : l)) };
    changed = true;
  }
  return changed ? { ...f, roles } : f;
}

/** Eigene Warm-up-/Cool-down-Änderungen in die Rollen eines Ordens legen */
const editMemo = new WeakMap<Focus, [AppState["drillEdits"], Focus]>();
export function applyDrillEdits(f: Focus, edits: AppState["drillEdits"]): Focus {
  if (!edits) return f;
  const hit = editMemo.get(f);
  if (hit && hit[0] === edits) return hit[1];
  let roles: Focus["roles"] | null = null;
  for (const [rk, r] of Object.entries(f.roles)) {
    const ed = edits[`${f.id}:${rk}`];
    if (!ed) continue;
    roles ??= { ...f.roles };
    roles[rk] = { ...r, drillEdit: ed };
  }
  const out = roles ? { ...f, roles } : f;
  editMemo.set(f, [edits, out]);
  return out;
}

/* ---------- Waffen-Lernwege (Messer, Langschwert, Stab) ---------- */

/** Aufbau jedes Waffen-Moduls: Stufen mit Skill-Gate und verdichteten Echos, Varianten, leveled-Varianten */
interface Lernweg { levels: { name: string; variant: string; skill?: string; echo?: Drill[] }[]; leveled: string[]; variants: Record<string, Drill[]> }
const PATHS: Record<WeaponModule, Lernweg> = {
  sword: { levels: SWORD.levels, leveled: SWORD.leveled, variants: DM_VARIANTS },
  longsword: { levels: LONGSWORD.levels, leveled: LONGSWORD.leveled, variants: LS_VARIANTS },
  stab: { levels: STAB.levels, leveled: STAB.leveled, variants: SB_VARIANTS },
};
export { PATHS };
/** Anzeigename der Waffen-Module (Titel der Karte, Ordens-Listen) */
export const MODULE_LABEL: Record<WeaponModule, string> = { sword: "Kurzschwert", longsword: "Langschwert", stab: "Stab" };
/** Die drei Waffen-Module laufen wie das Schwert: mit Equipment (Stock reicht), sonst greift der Ersatz der Rolle */
export const isWeaponModule = (m: string): m is WeaponModule => m === "sword" || m === "longsword" || m === "stab";
/** Erstes Waffen-Modul einer Rolle für kompakte Anzeigen („· Stab"); null, wenn keins dabei ist */
export function weaponTag(blocks: Block[]): string | null {
  const b = blocks.find((x): x is Extract<Block, { type: "module" }> & { module: WeaponModule } => x.type === "module" && isWeaponModule(x.module));
  return b ? MODULE_LABEL[b.module] : null;
}
/** Nach isWeaponModule(b.module): den Block als Waffenblock getippt (TS trägt Property-Guards nicht auf den Blocktyp) */
export function asWeaponBlock(b: Extract<Block, { type: "module" }>): Extract<Block, { type: "module" }> & { module: WeaponModule } {
  return b as Extract<Block, { type: "module" }> & { module: WeaponModule };
}

/** Stufe im Lernweg (0 = erste): so weit, wie die Skills der Reihe nach abgehakt sind */
export function pathLevel(m: WeaponModule, skills: string[] | null | undefined): number {
  const { levels } = PATHS[m];
  let i = 0;
  while (i + 1 < levels.length && skills?.includes(levels[i + 1].skill ?? "")) i++;
  return i;
}
/** Nächster Schritt im Lernweg: Skill mit Test, der die nächste Stufe öffnet */
export function pathNext(m: WeaponModule, skills: string[] | null | undefined): { level: string; test: string; skill: string } | null {
  const next = PATHS[m].levels[pathLevel(m, skills) + 1];
  const sk = next && SKILLS.skills.find((s) => s.id === next.skill);
  return sk ? { level: next.name, test: sk.test, skill: sk.id } : null;
}
/** Übungen einer Waffen-Variante: Varianten des Lernwegs zeigen den Inhalt deiner Stufe, davor die verdichteten Echos aller Stufen davor (kurz, zum Einnorden) */
/** Skill-Karte Schwert (2.4): Inhalt der aktuellen Stufe in Päckchen von etwa fünf bis sechs Minuten, jede Woche das nächste */
export const STERN_CAP = 390;
/** Alles, was für die nächste Stufe sitzen muss (ohne die langen Bahnen und die Zornhau-Leiter) */
export const sternContent = (skills: string[] | null | undefined): Drill[] => (PATHS.sword.variants[PATHS.sword.levels[pathLevel("sword", skills)].variant] ?? []).filter((d) => !/bahn$/.test(d.id)).map(({ rotation: _r, weekly_step: _w, max: _m, ...d }) => d).filter((d) => { const v = drillView(d, 1); return drillSeconds(v, v.groups) <= STERN_CAP; });
function sternDrills(skills: string[] | null | undefined, week: number): Drill[] {
  const packs: Drill[][] = []; let sec = Infinity;
  for (const d of sternContent(skills)) {
    const v = drillView(d, 1), s = drillSeconds(v, v.groups);
    if (sec + s > STERN_CAP) { packs.push([]); sec = 0; }
    packs[packs.length - 1].push(d); sec += s;
  }
  return packs.length ? packs[(week - 1) % packs.length] : [];
}
export function pathList(m: WeaponModule, variant: string, skills: string[] | null | undefined, week = 1): Drill[] {
  const p = PATHS[m];
  if (m === "sword" && variant === "stern") return sternDrills(skills, week);
  if (!p.leveled.includes(variant)) return p.variants[variant] ?? [];
  const own = p.levels.some((l) => l.variant === variant) ? [] : p.variants[variant] ?? [];
  const lv = pathLevel(m, skills);
  // 1.75.1 (Friedrich): Einnorden als eine Zeile statt einer Karte je Basic, und die langen Bahnen (4–5 Min frei am Stück)
  // nur im Lernweg — als Klammer oder halber Tag war der Block sonst zu lang
  const echo = einnorden(m, p.levels.slice(0, lv));
  const content = (p.variants[p.levels[lv].variant] ?? []).filter((d) => variant === "lernweg" || !/bahn$/.test(d.id));
  const base = [...echo, ...content];
  // atem (1.75, ehemals Stab): dein Lernweg in Zeitlupe, mit dem Atem getaktet — ein Satz, etwa halb so viele Wiederholungen
  if (m === "sword" && variant === "atem") return [...base.map(slowDrill), ...own];
  return [...base, ...own];
}

/** Einnorden (1.75.1): die Basics aller Stufen vor deiner als eine kurze Übung — je 3 pro Seite, eine Minute plus eine halbe je Stufe, höchstens 4 */
function einnorden(m: WeaponModule, levels: { name: string; echo?: Drill[] }[]): Drill[] {
  const list = levels.flatMap((l) => l.echo ?? []);
  if (!list.length) return [];
  const names = [...new Set(list.map((d) => d.name.replace(/^Basics: /, "")))];
  return [{ id: `${m}-einnorden`, name: "Einnorden", mode: "activity", value: Math.min(240, 60 + 30 * levels.length), note: "je 3 pro Seite · ruhig, sauber",
    desc: `Kurz und sauber, je drei pro Seite, ohne zu zählen: ${names.join(", ")}. Nur einnorden, dann kommt deine Stufe.` }];
}
/** Zeitlupen-Fassung einer Waffenübung (Variante atem): ein Satz, halbe Wiederholungen oder Zeit, Atem gibt das Tempo */
function slowDrill(d: Drill): Drill {
  const half = (v: number) => Math.max(d.mode === "reps" ? 3 : 20, Math.round(v / 2));
  const { weekly_step: _w, max: _m, sets: _s, ...rest } = d;
  return { ...rest, value: d.mode === "hold" ? d.value : half(d.value), note: ["Zeitlupe · Atem gibt das Tempo", d.note].filter(Boolean).join(" · ") };
}
/** Prep-Fassung einer aktuellen Stufenübung: Originaldosis, aber nur ein Satz und keine Wochenprogression. */
function prepOneSet(d: Drill): Drill {
  const { weekly_step: _w, max: _m, sets: _s, ...rest } = d;
  void _w; void _m; void _s;
  return rest;
}

export const KENSEI_SWORD_CAP = 420;

/** Kensei-Prep in der vorhandenen Warm-up-Auswahl. Leise und eigene Listen bleiben unangetastet. */
function kenseiPrepDrills(role: Role, p: EquipmentProfile | undefined, user: UserProfile, week: number, mob?: Mobility): DrillView[] | null {
  const lists = role.warmup ?? [];
  const classic = lists.includes("kensei_prep"), sword = lists.includes("kensei_sword"), steps = lists.includes("kensei_steps");
  const wrist = lists.includes("kensei_wrist");
  if ((!classic && !sword && !wrist) || p?.quiet) return null;
  // Beintag mit Stütz (L-Sit): Handgelenk vorn, sonst das normale Tages-Warm-up.
  if (!classic && !sword) {
    const w = DRILL_BY_ID.get("dm-wrist");
    const rest = dayDrills(role, "wu", p, week, mob).filter((d) => d.id !== "dm-wrist");
    return [...(w ? [drillView(w, week)] : []), ...rest];
  }

  if (sword && p?.has.sword) {
    // Datenreihenfolge: zwei Schritt-Drills, dann Ausschultern und Wrist Prep als fester Abschluss.
    // 1.85: ein Schritt-Drill je Tag (A-Woche Gleitschritt, B-Woche Stillschritt), dann die Skill-Mitte,
    // zum Schluss Schulter (Ausschultern), Handgelenk und Ellbogen für die Ringe.
    const frame = DRILL_LISTS.kensei_sword ?? [];
    const steps = frame.filter((d) => d.id === "dm-glide" || d.id === "dm-still");
    const step = steps[isAWeek(week) ? 0 : 1] ?? steps[0];
    const opening = step ? [drillView(step, week)] : [];
    const closing = frame.filter((d) => !steps.includes(d)).map((d) => drillView(d, week));
    const level = pathLevel("sword", user.skills);
    const echo = einnorden("sword", PATHS.sword.levels.slice(0, level)).map(slowDrill);
    const ab = isAWeek(week) ? "A" : "B";
    const content = (PATHS.sword.variants[PATHS.sword.levels[level].variant] ?? [])
      .filter((d) => !/bahn$/.test(d.id) && (!d.rotation || d.rotation === ab));
    const middle = [...echo, ...content.map((d) => level === 0 ? slowDrill(d) : prepOneSet(d))];
    let total = [...opening, ...closing].reduce((sum, d) => sum + drillSeconds(d, d.groups), 0);
    const chosen: DrillView[] = [];
    for (const d of middle) {
      const view = drillView(d, week);
      const seconds = drillSeconds(view, view.groups);
      if (total + seconds > KENSEI_SWORD_CAP) break;
      total += seconds;
      chosen.push(view);
    }
    return [...opening, ...chosen, ...closing];
  }

  if (!classic) return null;
  const core = (DRILL_LISTS.kensei_prep ?? []).map((d) => drillView(d, week)).filter((v) => {
    const raw = DRILL_BY_ID.get(v.id) ?? v;
    return !raw.exerciseRef || (!!p && availableForUser(raw.exerciseRef, p, user));
  });
  const out = core.slice(0, 4);
  const used = new Set(out.map((d) => d.id));
  for (const d of dayDrills(role, "wu", p, week, mob)) {
    if (out.length >= 4) break;
    if (!used.has(d.id)) { out.push(d); used.add(d.id); }
  }
  // Ohne Sword-Prep (kein Schwert am Ort oder zu selten in der Woche) bleibt der klassische Kern und bekommt genau
  // einen Gleitschritt als schwertfreie Fußarbeit dazu.
  if ((sword && !p?.has.sword) || steps) {
    const glide = DRILL_BY_ID.get("dm-glide");
    if (glide) out.push(drillView(glide, week));
  }
  return out;
}

/** Stufe im Schwert-Lernweg (0 = erste): so weit, wie die Skills der Reihe nach abgehakt sind */
export const swordLevel = (skills: string[] | null | undefined): number => pathLevel("sword", skills);
/** Nächster Schritt im Schwert-Lernweg: Skill mit Test, der die nächste Stufe öffnet */
export const swordNext = (skills: string[] | null | undefined): { level: string; test: string } | null => pathNext("sword", skills);
/** Schwertübungen einer Variante: Varianten des Lernwegs zeigen den Inhalt deiner Stufe, davor die verdichteten Echos aller Stufen davor (kurz, zum Einnorden) */
export function swordList(variant: string, skills: string[] | null | undefined): Drill[] {
  return pathList("sword", variant, skills);
}

/** Lauf-Format der Woche (1.64): reihum aus dem Pool, Woche 1 = erstes Format */
export function runFormat(pool: string, week: number): { id: string; f: RunFormat } | null {
  const ids = RUNS.pools[pool] ?? (RUNS.formats[pool] ? [pool] : []);
  if (!ids.length) return null;
  const id = ids[(Math.max(1, week) - 1) % ids.length];
  return RUNS.formats[id] ? { id, f: RUNS.formats[id] } : null;
}
export function moduleDrills(variant: string, user: UserProfile, week: number, module: WeaponModule | "flow" | "sharpen" | "run" = "sword"): DrillView[] {
  if (module === "run") return (runFormat(variant, week)?.f.steps ?? []).map((d) => drillView(d, week));
  const list = module === "flow" ? FLOWS[variant]?.drills ?? [] : module === "sharpen" ? SHARPEN[variant]?.drills ?? [] : pathList(module, variant, user.skills, week);
  return list.filter((d) => !d.rotation || d.rotation === (isAWeek(week) ? "A" : "B")).map((d) => drillView(d, week));
}

/** Kurzfassung eines geführten Flows (Kurztag, Ersatz-Flow ohne Schwert): die erste Hälfte, mindestens eine Übung */
export function shortDrills<T>(list: T[]): T[] {
  return list.length > 1 ? list.slice(0, Math.ceil(list.length / 2)) : list;
}

/** Kurzfassung des Schwerttrainings (Kurztag): jede Übung bleibt, ein Satz weniger, mindestens einer je Übung */
export function shortSwordDrills<T extends { sets?: number; groups?: { sets: number }[] }>(list: T[]): T[] {
  return list.map((d) => ({ ...d, sets: Math.max(1, (d.sets ?? 1) - 1), groups: d.groups?.map((g) => ({ ...g, sets: Math.max(1, g.sets - 1) })) }));
}

function drillView(d: Drill, week: number): DrillView {
  const ref = d.exerciseRef ? EXERCISES[d.exerciseRef] : undefined;
  const source: Drill = d.exerciseRef ? { ...d, name: d.exerciseRef, desc: ref?.desc ?? d.desc } : d;
  let value = source.value;
  if (source.weekly_step) value = Math.min(source.max ?? 9999, value + source.weekly_step * (week - 1));
  const sets = source.sets ?? 1;
  if (source.sides === true) return { ...source, value, groups: [{ label: "Links", value, sets }, { label: "Rechts", value, sets }] };
  if (Array.isArray(source.sides)) return { ...source, value, groups: source.sides.map((label) => ({ label, value, sets })) };
  return { ...source, value, groups: [{ label: "", value, sets }] };
}

/* ---------- Affektregel (King) ---------- */
export function affectDowngrade(state: AppState): boolean {
  const last = state.feeling.slice(-2);
  return last.length === 2 && last.every((x) => x.value <= -1);
}
