/* Wochenform: vier Tage sind die Basis.
   Drei Tage: Der vierte Tag wird eingearbeitet, nicht gestrichen. Doppelte Bewegungsmuster fallen weg,
   der Rest wandert auf die übrigen Tage; damit es in die Zeit passt, werden Übungen zu Supersets gepaart
   und Pausen um 15 s gekürzt. Schwere Grundübungen bleiben unangetastet.
   Fünf Tage: Der Zusatztag (Rolle außerhalb von week_4, meist „bonus“) kommt zwischen die schweren Tage.
   Harlequin: Orden mit "medley" nehmen jede Woche einen anderen Orden. */
import { KLAMMERN, SWAP_GROUPS } from "../data";
import type { AppState, BeastClass, Block, Focus, PlanBlock, Role, Section, Slot, Weekday, Session } from "../types";
import { WEEKDAYS } from "../types";
import { skipDay } from "./skipweek";
import { doseMode, wavePos } from "./dose";
import { easeShape } from "./ladder";
import { isHeavy, isStrength, planMinutes } from "./slots";
import { applyPairEdits } from "./pairs";
import { endrangeShape } from "./endrange";
import { isoDate, addDays, applyDrillEdits, isAWeek, blockFocus, mondayOf, blockWeeks, CLASS_ORDER, followedByTest, isTestBlock, isTestWeek, parseIso, canServe, dayRoleMap, placeOf, defaultRoles, weekDayCount, weekOverflow, limitKenseiSwordPrep, setWeekFocus } from "./plan";
import { pairToFit, shortDay, shortDeload } from "./shortday";
import { schonendShape } from "./schonend";
import { inReentry } from "./reentry";
import { dayMods, remembered, withDay } from "./dayadj";
import { applySlots, expandKenseiManualWindows } from "./sharpen";
import { deloadShape, isDeloaded } from "./deload";
import { cardioKeepShape, cardioTargets, lightShape } from "./cardiokeep";
import { swordKeepShape } from "./swordkeep";
import { stageShape } from "./lernweg";
import { powerKeepShape } from "./powerkeep";
import { hardKeepShape } from "./hardkeep";
import { skillKeepShape } from "./skillkeep";
import { baseKeepShape } from "./basekeep";
import { condenseShape, weekScore, type DenseDay } from "./condense";

// Ohne den Trapez-Ausklang (1.51.3, 2 Min), der jede Einheit beendet: Er soll keine Übung aus der Drei-Tage-Form verdrängen
const est = (r: Role) => planMinutes(r) - 2;

const groupOf = (name: string) => Object.entries(SWAP_GROUPS).find(([, m]) => m.includes(name))?.[0] ?? name;
const slotsOf = (b: Block): Slot[] => (b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : b.type === "contrast" ? [b.heavy] : []);
const TIER_RANK = { gym: 2, home: 1, reise: 0 } as const;
const MODULE_NAME: Record<string, string> = { run: "Lauf", flow: "Flow", stab: "Stab", sword: "Kurzschwert", longsword: "Langschwert", call: "Ansage" };

/** Drei-Tage-Woche: Rollen aus week_3, angereichert mit dem Wichtigsten aus dem gestrichenen Tag */
function compress(f: Focus): Focus {
  const kept = f.week_3.slice(0, 3);
  const dropped = f.week_4.filter((k) => !kept.includes(k));
  if (!dropped.length) return f;
  return { ...f, roles: mergeRoles(f, dropped, kept, { cap: 60, extra: 15, label: "Drei-Tage-Woche" }), week_3: kept };
}

/** Tage einarbeiten (1.72): Inhalte von `dropped` wandern auf `kept` – Muster, die schon zweimal vorkommen, fallen weg,
    Module wechseln sich mit gleichen Modulen ab, dann Supersets und kürzere Pausen, bis es in die Zeit passt
    (Obergrenze `cap` Minuten, höchstens `extra` Minuten länger als der Tag vorher). Für die feste Drei-Tage-Form und
    für „Diese Woche nur drei Tage“. */
export function mergeRoles(f: Focus, dropped: string[], kept: string[], opt: { cap: number; extra: number; label: string; /** nur Kern- und schwere Übungen (Erhalt, Zwei-Tage-Woche) */ coreOnly?: boolean }): Record<string, Role> {
  const roles: Record<string, Role> = JSON.parse(JSON.stringify(f.roles));
  const covered: Record<string, number> = {};
  for (const k of kept) for (const b of roles[k].blocks) for (const s of slotsOf(b)) covered[groupOf(s.name)] = (covered[groupOf(s.name)] ?? 0) + 1;
  const touched = new Set<string>();
  const added: { role: string; id: string }[] = [];
  const names = new Set(kept.flatMap((k) => roles[k].blocks.flatMap(slotsOf).map((s) => s.name)));
  const hasBeast = () => kept.some((k) => roles[k].blocks.some((b) => b.type === "beast"));
  const lightest = (loc?: Role["location"]) => [...kept]
    .filter((k) => !loc || TIER_RANK[roles[k].location] >= TIER_RANK[loc])
    .sort((a, b) => est(roles[a]) - est(roles[b]))[0] ?? kept[0];

  for (const d of dropped) {
    const src = f.roles[d];
    for (const b of src.blocks) {
      if (b.type === "beast") {
        if (!hasBeast()) {
          const k = lightest();
          const r = roles[k];
          const beast = { ...b };
          r.blocks.push(beast);
          // Lange Bestie passt nicht: eine Klasse kürzer, bis es in die Zeit passt
          const order = ["plage", "bestie", "ungeheuer", "uralte", "verfluchte"] as const;
          let guard = 4;
          while (est(r) > Math.max(r.minutes, 60) + 2 && guard-- && beast.classes?.length) {
            const lo = Math.min(...beast.classes.map((c) => order.indexOf(c)));
            if (lo <= 0) break;
            beast.classes = [order[lo - 1]];
            beast.pool = undefined;
          }
          touched.add(k);
        }
        continue;
      }
      if (b.type === "module") {
        // Module (1.72): Lauf, Flow, Stab, Ansage … gehören oft zum Ziel des Ordens. Gibt es auf einem verbleibenden
        // Tag dasselbe Modul, wechseln sich beide dort ab (A/B nach Einheit); sonst kommt es auf den leichtesten Tag.
        const same = kept.map((k) => ({ k, i: roles[k].blocks.findIndex((x) => x.type === "module" && x.module === b.module && !x.rotation) })).find((x) => x.i >= 0);
        if (same && (roles[same.k].blocks[same.i] as Extract<Block, { type: "module" }>).variant !== b.variant) {
          const r = roles[same.k];
          r.blocks[same.i] = { ...r.blocks[same.i], rotation: "A" } as Block;
          r.blocks.splice(same.i + 1, 0, { ...b, rotation: "B" } as Block);
          r.note = `${r.note ? r.note + " " : ""}${opt.label}: ${MODULE_NAME[b.module] ?? "Modul"} im Wechsel mit dem vom ausfallenden Tag.`;
          continue;
        }
        if (same) continue;
        const k = lightest(src.location);
        roles[k].blocks.push({ ...b });
        touched.add(k);
        continue;
      }
      for (const s of slotsOf(b)) {
        if (!isStrength(s) && s.kind !== "hold" && s.kind !== "interval") continue;
        if (opt.coreOnly && !(s.core || isHeavy(s) || s.kind === "interval")) continue;
        const g = groupOf(s.name);
        if ((covered[g] ?? 0) >= 2 || names.has(s.name)) continue; // Redundanz: Muster schon zweimal oder Übung schon in der Woche
        covered[g] = (covered[g] ?? 0) + 1;
        names.add(s.name);
        const k = lightest(src.location);
        roles[k].blocks.push({ type: "single", slot: { ...s, rest: Math.max(45, (s.rest ?? 90) - 15) } });
        added.push({ role: k, id: s.id });
        touched.add(k);
      }
    }
  }

  for (const k of touched) {
    const r = roles[k];
    // Bis zur Obergrenze (eine Stunde) immer; darüber höchstens `extra` Minuten länger als der Tag vorher
    const budget = Math.min(Math.max(r.minutes, opt.cap) + 2, Math.max(est(f.roles[k]) + opt.extra, opt.cap));
    // Pausen: −15 s bei allem, was nicht schwer ist
    r.blocks = r.blocks.map((b, i) => (b.type === "single" && i > 0 && isStrength(b.slot) && !isHeavy(b.slot) ? { ...b, slot: { ...b.slot, rest: Math.max(45, (b.slot.rest ?? 90) - 15) } } : b));
    // Supersets bilden, bis es in die Zeit passt
    let guard = 20;
    while (est(r) > budget && guard--) {
      const i = r.blocks.findIndex((b, j) => j > 0 && b.type === "single" && isStrength(b.slot) && !isHeavy(b.slot)
        && r.blocks[j + 1]?.type === "single" && isStrength((r.blocks[j + 1] as Extract<Block, { type: "single" }>).slot) && !isHeavy((r.blocks[j + 1] as Extract<Block, { type: "single" }>).slot));
      if (i >= 0) {
        const a = r.blocks[i] as Extract<Block, { type: "single" }>, b = r.blocks[i + 1] as Extract<Block, { type: "single" }>;
        const { rest: _ra, ...sa } = a.slot; const { rest: _rb, ...sb } = b.slot;
        void _ra; void _rb;
        r.blocks.splice(i, 2, { type: "superset", rest: 75, slots: [sa, sb] });
        continue;
      }
      // Passt immer noch nicht: zuletzt Hinzugefügtes wieder heraus
      const has = (id: string) => r.blocks.some((b) => slotsOf(b).some((x) => x.id === id));
      const last = [...added].reverse().find((x) => x.role === k && has(x.id));
      if (!last) break;
      r.blocks = r.blocks.flatMap((b): Block[] => {
        if (b.type === "single") return b.slot.id === last.id ? [] : [b];
        if (b.type === "superset" && b.slots.some((x) => x.id === last.id)) {
          const rest = b.slots.filter((x) => x.id !== last.id);
          return rest.length > 1 ? [{ ...b, slots: rest }] : rest.length ? [{ type: "single", slot: { ...rest[0], rest: 60 } }] : [];
        }
        return [b];
      });
    }
    r.note = `${r.note ? r.note + " " : ""}${opt.label}: Das Wichtigste aus dem ausfallenden Tag ist eingearbeitet, dichter mit Supersets und 15 s kürzeren Pausen.`;
    r.minutes = Math.round(est(r) / 5) * 5;
  }
  return roles;
}

const cache = new WeakMap<Focus, Focus>();
/** Orden in der Form für n Trainingstage (Cache je Datenstand: eingefrorene Phasen haben eigene Objekte) */
export function shapeFocus(f: Focus, nDays: number): Focus {
  if (nDays !== 3 || f.byDays) return f;
  if (!cache.has(f)) cache.set(f, compress(f));
  return cache.get(f)!;
}

/** Orden einer Woche: Harlequin nimmt jede Woche einen anderen, danach die Form für die Zahl der Trainingstage */
/** Leise: Die Bestie des leisen Tages wandert auf einen anderen Tag dieser Woche, wenn dort Zeit ist.
    Fixiert (gemerkt): jeder andere Tag; spontan: nur die Tage danach. Nie auf erledigte, kurze oder leise Tage;
    Tage ohne eigene Bestie zuerst. Passt sie nirgends, entfällt sie. */
function quietMoves(state: AppState, b: PlanBlock, week: number, f: Focus, days: { day: Weekday; role: string }[], shortened: Set<string>): Focus {
  const mods = days.map((d, i) => ({ ...d, i, m: dayMods(state, b, week, d.role, d.day) }));
  // Nur Bestien ohne passende Fassung (etwa ein Pool nur aus Sprungbestien) wandern
  const unfit = (m: { quiet: boolean; tight: boolean }) => (x: Block) => x.type === "beast" && !canServe(x, m);
  const quiet = mods.filter((d) => (d.m.quiet || d.m.tight) && f.roles[d.role]?.blocks.some(unfit(d.m)));
  if (!quiet.length) return f;
  const done = new Set(state.sessions.filter((s) => s.blockId === b.id && s.week === week && s.done).map((s) => s.role));
  const roles = { ...f.roles };
  const limit = (k: string) => Math.max(roles[k].cap ?? Math.max(roles[k].minutes, f.session_min), planMinutes(f.roles[k]));
  for (const q of quiet) {
    if (done.has(q.role)) continue;
    const fixed = (["quiet", "tight"] as const).some((k) => q.m[k] && remembered(state, b, q.role, q.day)[k] && state.dayAdj?.[`${b.id}:${week}:${q.role}`]?.[k] === undefined);
    const loud = unfit(q.m);
    const beasts = roles[q.role].blocks.filter((x): x is Extract<Block, { type: "beast" }> => loud(x));
    roles[q.role] = { ...roles[q.role], blocks: roles[q.role].blocks.filter((x) => !loud(x)) };
    for (const beast of beasts) {
      const cands = mods.filter((d) => d.role !== q.role && (fixed || d.i > q.i) && !d.m.quiet && !d.m.tight && !shortened.has(d.role) && !done.has(d.role) && roles[d.role] && !roles[d.role].own)
        .sort((x, y) => Number(roles[x.role].blocks.some((z) => z.type === "beast")) - Number(roles[y.role].blocks.some((z) => z.type === "beast"))
          || (limit(y.role) - planMinutes(roles[y.role])) - (limit(x.role) - planMinutes(roles[x.role])));
      // Erst in voller Länge, sonst Klasse für Klasse kürzer (bis zur Plage)
      const order = ["plage", "bestie", "ungeheuer", "uralte", "verfluchte"] as const;
      const lo = Math.min(...(beast.classes ?? ["bestie"]).map((x) => order.indexOf(x)));
      const tries = [beast, ...(beast.pool?.length ? [{ ...beast, pool: undefined }] : []), ...order.slice(0, Math.max(0, lo)).reverse().map((x) => ({ ...beast, classes: [x], pool: undefined }))];
      // Je Zieltag: erst ohne Eingriff, dann mit Supersets und höchstens QUIET_EXTRA Minuten mehr
      outer: for (const c of cands) for (const dense of [false, true]) for (const t of tries) {
        const moved: Block = { ...t, note: [beast.note, `Vom ${q.m.quiet ? "leisen" : "engen"} ${DAY_LONG[q.day]} hierher.`].filter(Boolean).join(" ") };
        const next: Role = JSON.parse(JSON.stringify({ ...roles[c.role], blocks: [...roles[c.role].blocks, moved] }));
        if (!dense) { if (planMinutes(next) <= limit(c.role) + 0.5) { roles[c.role] = next; break outer; } continue; }
        const why = `Als Superset gepaart, damit die Bestie vom ${q.m.quiet ? "leisen" : "engen"} ${DAY_LONG[q.day]} Platz hat.`;
        if (pairToFit(next, limit(c.role) + QUIET_EXTRA, (a, b) => { a.why = [...(a.why ?? []), why]; b.why = [...(b.why ?? []), why]; })) { roles[c.role] = next; break outer; }
      }
    }
  }
  return { ...f, roles };
}
/** So viel länger darf ein Tag werden, der die Bestie eines leisen Tages aufnimmt (nach dem Verdichten) */
const QUIET_EXTRA = 5;
const DAY_LONG: Record<Weekday, string> = { Mo: "Montag", Di: "Dienstag", Mi: "Mittwoch", Do: "Donnerstag", Fr: "Freitag", Sa: "Samstag", So: "Sonntag" };

/** Hohe Alltagslast: Ersatzrollen des Ordens (Pilgrim: Intervalle kürzer, jede zweite Woche Grundlage) */
export function highLoadShape(f: Focus, b: PlanBlock, week: number): Focus {
  if (b.load !== "high" || !f.high_load) return f;
  const swap = week % 2 === 1 ? f.high_load.odd : f.high_load.even;
  if (!swap) return f;
  const roles = { ...f.roles };
  for (const [k, r] of Object.entries(swap)) if (roles[k]) roles[k] = r;
  return { ...f, roles };
}

/** Alltagslast formt die Sätze: Bei hoher Last bleiben Satzende-Techniken (Myo-Reps, Drop-Sets) nur an Ergänzungsübungen —
    Nähe zum Muskelversagen kostet Erholung, an kleinen Übungen am wenigsten. Cluster-Sätze mit when "high" gelten nur
    bei hoher Last (weniger Ermüdung bei schweren Grundübungen), sonst laufen die Sätze am Stück. */
export function highLoadFinish(f: Focus, b: PlanBlock): Focus {
  const high = b.load === "high";
  let hit = false;
  const fix = (sl: Slot): Slot => {
    let x = sl;
    if (high && x.core && x.finish) { x = { ...x, finish: undefined }; hit = true; }
    if (!high && x.cluster?.when === "high") { x = { ...x, cluster: undefined }; hit = true; }
    return x;
  };
  const roles: Focus["roles"] = {};
  for (const [k, r] of Object.entries(f.roles)) {
    roles[k] = { ...r, blocks: r.blocks.map((x) => (x.type === "single" ? { ...x, slot: fix(x.slot) } : x.type === "superset" ? { ...x, slots: x.slots.map(fix) } : x)) };
  }
  return hit ? { ...f, roles } : f;
}

/** Fällt aus: Kernübungen und Erhaltung wandern auf die offenen Tage danach (Woche verdichten, skipweek.ts) */
/** Datum eines Wochentags in Woche `week` der Phase */
const dayDate = (b: PlanBlock, week: number, day: Weekday) => addDays(mondayOf(b.start), (week - 1) * 7 + WEEKDAYS.indexOf(day));

/** Wiedereinstieg (1.51.8): Einheiten im Fenster wie in der Entlastungswoche (halbe Sätze, keine Bestien) */
function reentryShape(state: AppState, b: PlanBlock, week: number, f: Focus): Focus {
  if (!state.reentry || state.reentry.off || isDeloaded(state, b, week)) return f;
  const roles = dayRoleMap(state, b, f, week).filter((d) => f.roles[d.role] && inReentry(state, dayDate(b, week, d.day))).map((d) => d.role);
  if (!roles.length) return f;
  const half = deloadShape({ ...f, roles: Object.fromEntries(roles.map((rk) => [rk, f.roles[rk]])) });
  return { ...f, roles: { ...f.roles, ...half.roles } };
}

/** Lief diese Einheit in der Zwei-Tage-Form? */
const ranTwo = (s: { plan?: Role }) => !!s.plan?.note?.startsWith("Diese Woche nur zwei Tage");
/** Ist in Woche `week` „Diese Woche nur zwei Tage“ eingestellt? Liefert die Rolle, an der es hängt. */
export function twoDayBy(state: Pick<AppState, "dayAdj">, b: PlanBlock, week: number): string | null {
  const pre = `${b.id}:${week}:`;
  const hit = Object.entries(state.dayAdj ?? {}).find(([k, a]) => k.startsWith(pre) && a.skip && a.two);
  return hit ? hit[0].slice(pre.length) : null;
}

/** Die zwei Tage der Zwei-Tage-Woche: unter den offenen Tagen (nicht erledigt, nicht abgesagt, nicht freiwillig, nicht im
    Wiedereinstieg) das Paar mit dem größten Abstand, bei Gleichstand das frühere. Vergangene Tage nur, wenn sonst keine
    zwei bleiben. */
export function twoDayPick(state: AppState, b: PlanBlock, week: number, f: Focus, by: string, today = isoDate(new Date())): { role: string; day: Weekday }[] {
  const days = dayRoleMap(state, b, f, week);
  // Der erste der zwei Tage, schon erledigt (1.99), bleibt einer der zwei
  const ran = new Set(state.sessions.filter((x) => x.blockId === b.id && x.week === week && x.done && ranTwo(x)).map((x) => x.role));
  const done = new Set(state.sessions.filter((x) => x.blockId === b.id && x.week === week && x.done && !ranTwo(x)).map((x) => x.role));
  const open = days.filter((d) => d.role !== by && f.roles[d.role] && !f.roles[d.role].optional && !done.has(d.role)
    && !(state.dayAdj?.[`${b.id}:${week}:${d.role}`]?.skip) && !inReentry(state, dayDate(b, week, d.day)));
  const ahead = open.filter((d) => dayDate(b, week, d.day) >= today);
  const pool = ran.size ? open : ahead.length >= 2 ? ahead : open;
  let best: [number, number] | null = null;
  for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) {
    if ([...ran].some((r) => r !== pool[i].role && r !== pool[j].role)) continue;
    const gap = WEEKDAYS.indexOf(pool[j].day) - WEEKDAYS.indexOf(pool[i].day);
    if (!best || gap > WEEKDAYS.indexOf(pool[best[1]].day) - WEEKDAYS.indexOf(pool[best[0]].day)) best = [i, j];
  }
  return best ? [pool[best[0]], pool[best[1]]].map((d) => ({ role: d.role, day: d.day })) : [];
}

/** „Diese Woche nur zwei Tage“ (1.73, Friedrich): Die ganze Woche läuft in der Zwei-Tage-Form des Ordens — zwei Tage,
    nur halten. Kein Tag wird gestrichen und der Rest verteilt: Die Form ist je Orden verdichtet (Ganzkörper A/B oder
    eigene Tagestypen wie Kraft und Lauf). Nur solange in der Woche noch nichts erledigt ist. */
function twoDayWeek(state: AppState, b: PlanBlock, week: number, f: Focus, two: Role[]): Focus | null {
  const by = twoDayBy(state, b, week);
  if (!by || two.length !== 2 || !f.roles[by]) return null;
  if (state.sessions.some((x) => x.blockId === b.id && x.week === week && x.done && !ranTwo(x))) return null;
  const pick = twoDayPick(state, b, week, f, by);
  if (pick.length !== 2) return null;
  const days = dayRoleMap(state, b, f, week);
  const order = days.map((d) => d.role);
  const DAY_LONG: Record<Weekday, string> = { Mo: "Montag", Di: "Dienstag", Mi: "Mittwoch", Do: "Donnerstag", Fr: "Freitag", Sa: "Samstag", So: "Sonntag" };
  const note = `Diese Woche nur zwei Tage: ${DAY_LONG[pick[0].day]} (${two[0].name}) und ${DAY_LONG[pick[1].day]} (${two[1].name}). Nur halten, nicht aufbauen.`;
  const roles = { ...f.roles };
  pick.forEach((p, i) => {
    const ab = rotationLetter(state, b, p.role, week, order);
    const r = two[i];
    roles[p.role] = { ...r, note: note, blocks: r.blocks.filter((x) => !x.rotation || x.rotation === ab).map((x) => { const { rotation: _r, ...rest } = x; return rest as Block; }) };
  });
  const keep = new Set(pick.map((p) => p.role));
  for (const d of days) {
    if (keep.has(d.role) || !roles[d.role]) continue;
    if (state.sessions.some((x) => x.blockId === b.id && x.week === week && x.role === d.role && x.done)) continue;
    roles[d.role] = { ...roles[d.role], blocks: [], skipped: { moved: [], dropped: [], unresolved: [], note, by } };
  }
  return { ...f, roles };
}

function applySkips(state: AppState, b: PlanBlock, week: number, f: Focus, n: number, shorted?: Set<string>): Focus {
  const days = dayRoleMap(state, b, f, week);
  // Wiedereinstieg (1.51.8): Fällt dort eine Einheit aus, wird nichts verschoben; seine Tage nehmen auch nichts auf
  const re = (day: Weekday) => inReentry(state, dayDate(b, week, day));
  const done = new Set(state.sessions.filter((x) => x.blockId === b.id && x.week === week && x.done).map((x) => x.role));
  const skips = days.map((d, i) => ({ ...d, i, mods: dayMods(state, b, week, d.role, d.day) })).filter((d) => d.mods.skip && f.roles[d.role] && !done.has(d.role));
  if (!skips.length) return f;
  const weekRoles = defaultRoles(f, n);
  const dayOf = Object.fromEntries(days.map((d) => [d.role, WEEKDAYS.indexOf(d.day)]));
  const skipped = new Set(skips.map((d) => d.role));
  for (const d of skips) {
    // Eine feste Einheit (2.5) entfällt ganz: Ihre Übungen wandern nirgendwohin
    if (re(d.day) || f.roles[d.role].own) {
      const r = f.roles[d.role];
      const dropped = r.blocks.flatMap((x) => (x.type === "beast" ? ["Bestie"] : slotsOf(x).map((s) => s.name)));
      f = { ...f, roles: { ...f.roles, [d.role]: { ...r, blocks: [], skipped: { moved: [], dropped, unresolved: [] } } } };
      continue;
    }
    // „Diese Woche nur drei Tage“ (1.72): wie die feste Drei-Tage-Form einarbeiten, auf alle offenen Tage der Woche
    if (d.mods.three) {
      const kept = days.filter((x) => x.role !== d.role && !skipped.has(x.role) && !done.has(x.role) && f.roles[x.role] && !f.roles[x.role].optional && !f.roles[x.role].own && !re(x.day)).map((x) => x.role);
      const r = f.roles[d.role];
      const before = new Set(kept.flatMap((k) => f.roles[k].blocks.flatMap((x) => (x.type === "beast" ? ["Bestie"] : x.type === "module" ? [`${x.module}:${x.variant}`] : slotsOf(x).map((s) => s.name)))));
      const roles = kept.length ? mergeRoles(f, [d.role], kept, { cap: 60, extra: 15, label: "Diese Woche drei Tage" }) : f.roles;
      const label = (x: Block) => (x.type === "beast" ? ["Bestie"] : x.type === "module" ? [`${x.module}:${x.variant}`] : slotsOf(x).map((s) => s.name));
      const after = new Set(kept.flatMap((k) => roles[k].blocks.flatMap(label)));
      const own = r.blocks.flatMap(label);
      const nice = (n: string) => (n.includes(":") ? MODULE_NAME[n.split(":")[0]] ?? n : n);
      const moved = own.filter((n) => after.has(n) && !before.has(n)).map(nice);
      const dropped = own.filter((n) => !after.has(n)).map(nice);
      f = { ...f, roles: { ...roles, [d.role]: { ...r, blocks: [], skipped: { moved, dropped, unresolved: [] } } } };
      continue;
    }
    // Freiwillige Tage (etwa Slayer am Samstag) übernehmen nichts: Sie können selbst ausfallen (1.51.5)
    const targets = days.slice(d.i + 1).filter((x) => !skipped.has(x.role) && !done.has(x.role) && f.roles[x.role] && !f.roles[x.role].optional && !f.roles[x.role].own && !re(x.day)).map((x) => ({ role: x.role, day: WEEKDAYS.indexOf(x.day) }));
    const weekCount = days.filter((x) => !skipped.has(x.role) && f.roles[x.role] && !f.roles[x.role].optional).length;
    f = skipDay(f, state.user, { role: d.role, weekRoles, targets, dayOf, grow: d.mods.grow, weekCount, ab: isAWeek(week) ? "A" : "B", shorted });
  }
  return f;
}

import { weekLoad } from "./weekload";
export { weekLoad };
/** Dauerlast (1.19): Mittlere Last am Stück wird zur hohen — aber erst für den Orden, der nach mindestens
    DAUER_START Wochen mittlerer Last beginnt. Der erste Orden eines mittleren Abschnitts läuft normal, der nächste
    wechselt auf geführt (5 + 5 Wochen: der zweite). Ein ruhiger Abschnitt dazwischen setzt zurück. */
export const DAUER_START = 5;
export function dauerlast(sections: Section[] | undefined, b: PlanBlock): boolean {
  if (!sections?.length || b.load === "high") return false;
  const secs = [...sections].sort((a, c) => a.start.localeCompare(c.start));
  let i = secs.findIndex((x) => x.start <= b.start && x.end >= b.start);
  if (i < 0 || secs[i].load !== "medium") return false;
  while (i > 0 && secs[i - 1].load === "medium") i--;
  return (parseIso(b.start).getTime() - parseIso(secs[i].start).getTime()) / (7 * 864e5) >= DAUER_START;
}

/** Wie stark ein Tag auf geführte Übungen wechselt: 0 gar nicht, 1 etwa die Hälfte (hohe Last oder Dauerlast),
    2 eine Übung mehr — ab der Mitte eines Ordens, der mindestens acht Wochen in hoher Last läuft.
    Nie alles: Der erste freie Lift des Tages bleibt frei (guidedKeys). */
export function guidedLevel(sections: Section[] | undefined, b: PlanBlock, week: number): 0 | 1 | 2 {
  if (weekLoad(sections, b, week) === "high") {
    const total = blockWeeks(b);
    let hi = 0;
    for (let w = 1; w <= total; w++) if (weekLoad(sections, b, w) === "high") hi++;
    return hi >= 8 && week > total / 2 ? 2 : 1;
  }
  return dauerlast(sections, b) ? 1 : 0;
}

/** Die Phase, wie sie in dieser Woche belastet ist (für alles, was auf hohe Last reagiert) */
export const blockInWeek = (state: Pick<AppState, "sections">, b: PlanBlock, week: number): PlanBlock => {
  const load = weekLoad(state.sections, b, week);
  return load === b.load ? b : { ...b, load };
};

/** Feste Konditionsslots wachsen mit der Welle (1.22): Intervalle bekommen bis zu zwei Runden mehr, Schritt für Schritt
    über die Welle, nach der Entlastung wieder die kuratierte Zahl. Nur wenn die Kondition steigt (progress oder soft),
    nicht in Entlastungs- oder Hochlastwochen, und nie über das Zeitlimit des Tages. Zeitblöcke (Grundlage) steigen
    schon über ihre eigene Progression (Minuten). */
function growIntervals(state: AppState, b: PlanBlock, week: number, f: Focus): Focus {
  if (doseMode(f, b).cardio === "maintain" || isDeloaded(state, b, week) || weekLoad(state.sections, b, week) === "high") return f;
  const w = wavePos(state.plan, b, week);
  if (w.deload || w.len < 2) return f;
  const extra = Math.round((2 * w.pos) / (w.len - 1));
  if (!extra) return f;
  let changed = false;
  const roles: Record<string, Role> = {};
  for (const [k, r] of Object.entries(f.roles)) {
    if (!r.blocks.some((x) => x.type === "single" && x.slot.kind === "interval" && x.slot.interval)) { roles[k] = r; continue; }
    const limit = Math.max(r.cap ?? Math.max(r.minutes, f.session_min), planMinutes(r));
    let best = r;
    for (let e = extra; e >= 1; e--) {
      const cand: Role = { ...r, blocks: r.blocks.map((x) => (x.type === "single" && x.slot.kind === "interval" && x.slot.interval
        ? { ...x, slot: { ...x.slot, interval: { ...x.slot.interval, rounds: x.slot.interval.rounds + e }, name: x.slot.name.replace(/^(Intervalle )(\d+)( ×)/, (_m, a: string, n: string, c: string) => `${a}${Number(n) + e}${c}`), why: [...(x.slot.why ?? []), `Die Kondition steigt mit der Welle: +${e} ${e === 1 ? "Runde" : "Runden"} diese Woche.`] } }
        : x)) };
      if (planMinutes(cand) <= limit + 0.5) { best = cand; changed = true; break; }
    }
    roles[k] = best;
  }
  return changed ? { ...f, roles } : f;
}

/* ---------- Zuspitzung vor der Testwoche (1.31) ---------- */
/** Sprünge, Würfe und Sprints: bleiben in der Zuspitzung vollständig (wenige, frische Versuche) */
export const POWER = /jump|sprung|sprint|shuttle|throw|wurf|slam|hop|bound|clap|plyo|skater|medball|medizinball|brustpass|chest pass|broad|depth/i;
/** Woche direkt vor einer Testwoche (eigene Testwoche dahinter oder Testwoche im Orden) */
export function isTaperWeek(state: Pick<AppState, "plan">, b: PlanBlock, week: number): boolean {
  const f = blockFocus(b);
  if (!f || isTestBlock(b)) return false;
  return followedByTest(state.plan, b) ? week === blockWeeks(b) : isTestWeek(f, b, week + 1);
}
/** Sätze auf etwa 60 % (aufgerundet, mindestens zwei, nie mehr als vorher); Gewichte und Wiederholungen bleiben */
const taperSets = (n: number | undefined) => (n == null ? n : Math.min(n, Math.max(2, Math.ceil(n * 0.6))));
const taperChoice = (c: Slot["home"]): Slot["home"] => (typeof c === "object" && c ? { ...c, sets: taperSets(c.sets) } : c);
const taperSlot = (s: Slot): Slot => (POWER.test(s.name) || s.kind === "timer" || s.kind === "interval"
  ? s
  : { ...s, sets: taperSets(s.sets), home: taperChoice(s.home), reise: taperChoice(s.reise), finish: undefined });
const shorter = (cs: BeastClass[]) => cs.map((c) => CLASS_ORDER[Math.max(0, CLASS_ORDER.indexOf(c) - 1)]);
/** Zuspitzung (Bosquet et al., 2007): Volumen runter, Intensität halten. Satzende-Techniken aus, Bestien eine Klasse
    kürzer, Sprünge und Sprints unverändert. */
export function taperShape(f: Focus): Focus {
  const roles: Record<string, Role> = {};
  for (const [k, r] of Object.entries(f.roles)) roles[k] = { ...r, blocks: r.blocks.map((b): Block => {
    switch (b.type) {
      case "single": return { ...b, slot: taperSlot(b.slot) };
      case "superset": return { ...b, slots: b.slots.map(taperSlot), ...(b.finisher ? { finisher: { ...b.finisher, classes: shorter(b.finisher.classes ?? ["plage", "bestie"]) } } : {}) };
      case "contrast": return { ...b, heavy: taperSlot(b.heavy) };
      case "beast": return { ...b, classes: shorter(b.classes?.length ? b.classes : ["bestie", "ungeheuer"]) };
      default: return b;
    }
  }) };
  return { ...f, roles };
}

const medMemo = new WeakMap<AppState, Map<string, string[]>>();
/** Harlequin (Orden mit „medley“): Zu Beginn jeder Phase wählt die App so viele Orden, wie die Phase Wochen hat –
    zuerst die, die in früheren Harlequin-Phasen am längsten nicht (oder nie) dran waren, bei Gleichstand die, die zum
    Zeichen der Phase passen (früh/spät in klammern.json), dann die Reihenfolge der Liste. Gespielt wird in der Reihenfolge
    der Liste, damit die gewollte Abwechslung bleibt. So wiederholt sich nichts, auch wenn die Phasen kurz sind. */
export function medleySequence(state: AppState, b: PlanBlock): string[] {
  const base = blockFocus(b);
  const list = base?.medley ?? [];
  if (!list.length) return [];
  let m = medMemo.get(state);
  if (!m) medMemo.set(state, (m = new Map()));
  const key = `${b.id}|${b.start}|${b.end}|${b.klammer ?? ""}`;
  const hit = m.get(key);
  if (hit) return hit;
  // Frühere Phasen desselben Ordens: wann welcher Orden zuletzt dran war (laufender Wochenzähler)
  const prior = state.plan.filter((x) => x.focusId === b.focusId && x.id !== b.id && x.start < b.start).sort((x, y) => x.start.localeCompare(y.start));
  const last = new Map<string, number>();
  let t = 0;
  for (const p of prior) {
    const seq = medleySequence(state, p);
    const n = blockWeeks(p);
    for (let w = 0; w < n; w++) last.set(seq[w % seq.length], t++);
  }
  const k = KLAMMERN.find((x) => x.id === b.klammer);
  const fit = (id: string) => (k && [...(k.early ?? []), ...(k.late ?? [])].includes(id) ? 1 : 0);
  const n = Math.max(1, Math.min(list.length, blockWeeks(b)));
  const chosen = [...list].sort((x, y) => (last.get(x) ?? -1) - (last.get(y) ?? -1) || fit(y) - fit(x) || list.indexOf(x) - list.indexOf(y)).slice(0, n);
  const out = list.filter((id) => chosen.includes(id));
  m.set(key, out);
  return out;
}

/** A oder B für einen Trainingstag (1.71, Friedrich): Es zählt, wie oft dieser Tag in der Phase schon erledigt wurde
    (gerade → A, ungerade → B), nicht die Kalenderwoche. Fällt ein Tag aus, kommt nächste Woche derselbe Buchstabe —
    sonst käme etwa ein Kontrastpaar nach einem ausgefallenen Samstag erst nach vier Wochen wieder. Gekürzte Tage zählen
    als erledigt, „Fällt aus“ nicht. Für kommende Wochen nimmt die App an, dass jeder nicht abgesagte Tag stattfindet. */
export function rotationLetter(state: AppState, b: PlanBlock, role: string, week: number, order: string[] = []): "A" | "B" {
  const done = state.sessions.filter((s) => s.blockId === b.id && s.done);
  const last = done.reduce((m, s) => Math.max(m, s.week), 0);
  const upto = Math.min(week, last);
  let n = done.filter((s) => s.role === role && s.week < upto).length;
  // Zwei-Tage-Woche (1.73): Es zählt nur, was erledigt ist — die übrigen Tage fallen aus
  const skipped = (v: number) => !!state.dayAdj?.[`${b.id}:${v}:${role}`]?.skip || !!twoDayBy(state, b, v);
  for (let v = Math.max(upto, 1); v < week; v++) {
    if (v < last) continue;
    // Laufende Woche (die jüngste mit Einheiten, 1.71.2): Ein offener Tag gilt als ausgefallen, wenn er abgesagt ist
    // oder ein späterer Tag der Woche schon erledigt wurde — sonst kommt er noch (heute nachgeholt, später in der Woche).
    if (v === last && !done.some((s) => s.role === role && s.week === v)) {
      const i = order.indexOf(role);
      const later = i >= 0 && done.some((s) => s.week === v && order.indexOf(s.role) > i);
      if (skipped(v) || later) continue;
    } else if (v > last && skipped(v)) continue;
    n++;
  }
  return n % 2 === 0 ? "A" : "B";
}
/** Blöcke der anderen Rotation entfernen, je Tag nach `rotationLetter`. Danach trägt kein Block mehr eine Rotation,
    alle späteren Filter (`week % 2`) lassen ihn durch. */
function rotationShape(state: AppState, b: PlanBlock, week: number, f: Focus): Focus {
  if (!Object.values(f.roles).some((r) => r.blocks.some((x) => x.rotation))) return f;
  const order = dayRoleMap(state, b, f, week).map((d) => d.role);
  let changed = false;
  const roles = Object.fromEntries(Object.entries(f.roles).map(([rk, r]) => {
    if (!r.blocks.some((x) => x.rotation)) return [rk, r];
    changed = true;
    const ab = rotationLetter(state, b, rk, week, order);
    return [rk, { ...r, blocks: r.blocks.filter((x) => !x.rotation || x.rotation === ab).map((x) => { const { rotation: _r, ...rest } = x; return rest as Block; }) }];
  }));
  return changed ? { ...f, roles } : f;
}

const focusMemo = new WeakMap<AppState, Map<string, Focus | null>>();
/** Wochenform für die Planung im Hintergrund (Bestienwahl, Dosis, Cardio-Erhalt), je Zustand gemerkt (1.96).
    Nur lesend verwenden: Aufrufer, die die Form verändern, nehmen `focusFor`. */
export function focusForCached(state: AppState, b: PlanBlock, week: number): Focus | null {
  let m = focusMemo.get(state);
  if (!m) focusMemo.set(state, (m = new Map()));
  const key = `${week}:${JSON.stringify(b)}`;
  if (m.has(key)) return m.get(key)!;
  const f = focusFor(state, b, week);
  m.set(key, f);
  return f;
}

/** Stand der Wochenrechnung (2.0.1). Erhöhen, sobald sich ändert, was an welchem Tag steht: Erledigte Einheiten aus einem älteren
    Stand gelten dann als fest. Sonst verschwände eine Übung, die die neue Rechnung auf einen schon erledigten Tag legt. */
export const WEEK_RULES = 8;
/** Lief die Einheit nach einem älteren Stand: andere Rechnung oder andere Ordensfassung (vor „Übernehmen“)? */
/** Supersets haben immer gleich viele Sätze je Übung (2.0.4, Friedrich): letzte Stelle vor der Anzeige, der kleinere Partner zieht nach */
function equalSets(f: Focus): Focus {
  let roles: Focus["roles"] | null = null;
  for (const [rk, r] of Object.entries(f.roles)) {
    const odd = (x: Block) => x.type === "superset" && new Set(x.slots.map((s) => s.sets ?? 3)).size > 1;
    if (!r.blocks.some(odd)) continue;
    (roles ??= { ...f.roles })[rk] = { ...r, blocks: r.blocks.map((x) => {
      if (x.type !== "superset" || !odd(x)) return x;
      const n = Math.max(...x.slots.map((s) => s.sets ?? 3));
      return { ...x, slots: x.slots.map((s) => ((s.sets ?? 3) === n ? s : { ...s, sets: n })) };
    }) };
  }
  return roles ? { ...f, roles } : f;
}
const isOlder = (b: PlanBlock, s: Session): boolean => s.plan?.even !== WEEK_RULES || !!b.frozen?.before?.includes(s.id);
const hasFahrtspiel = (r: Role) => r.blocks.some((x) => x.type === "beast" && !!x.cardioKeep);
/** Ein von Hand gewählter Schwerpunkt Ausdauer ruht in Wochen mit Fahrtspiel (2.0.1): Es deckt die Ausdauer allein ab.
    Ein zweiter Schwerpunkt bleibt und rückt auf. */
function dropAerob(b: PlanBlock, f: Focus): PlanBlock {
  if ((b.sharpen !== "aerob" && b.sharpenS2 !== "aerob") || !Object.values(f.roles).some(hasFahrtspiel)) return b;
  return b.sharpen === "aerob" ? { ...b, sharpen: b.sharpenS2 && b.sharpenS2 !== "aerob" ? b.sharpenS2 : "off", sharpenS2: "off" } : { ...b, sharpenS2: "off" };
}
/** Skill am Tag des Fahrtspiels in der Kurzfassung (2.0.1): ein Satz statt zwei. Von Hand Vertieftes bleibt, ebenso Orden mit Hauptziel Skill */
const SKILL_SAVES = 5;
function easeSkill(f: Focus): Focus {
  if (f.goals?.primary === "skill") return f;
  let roles: Focus["roles"] | null = null;
  for (const [rk, r] of Object.entries(f.roles)) {
    const is = (x: Block) => x.type === "module" && x.module === "sharpen" && x.variant === "skill" && !x.deep && !x.short;
    if (!hasFahrtspiel(r) || !r.blocks.some(is)) continue;
    // Die gewonnene Zeit gehört dem Trainierenden, nicht einer längeren Bestie
    (roles ??= { ...f.roles })[rk] = { ...r, cap: (r.cap ?? Math.max(r.minutes, f.session_min)) - SKILL_SAVES * r.blocks.filter(is).length, blocks: r.blocks.map((x) => (is(x) ? { ...x, short: true as const } : x)) };
  }
  return roles ? { ...f, roles } : f;
}

export function focusFor(state: AppState, b: PlanBlock, week: number): Focus | null {
  const base = blockFocus(b);
  if (!base) return null;
  const bw = blockInWeek(state, b, week);
  const med = base.medley?.length ? medleySequence(state, b) : null;
  const raw = med?.length ? blockFocus(b, med[(week - 1) % med.length]) ?? base : base;
  // Zwei-Tage-Form (1.73): läuft durch dieselbe Lastanpassung (hohe Last, Satzende) wie die Woche, steht dann aber
  // außerhalb der Rollen — sonst hielte die Wochenplanung sie für einen Zusatztag
  const twoKeys = (raw.two_day ?? []).map((_r, i) => `__two_${i}`);
  const withTwo = twoKeys.length ? { ...raw, roles: { ...raw.roles, ...Object.fromEntries(twoKeys.map((k, i) => [k, raw.two_day![i]])) } } : raw;
  const lf = highLoadFinish(highLoadShape(stageShape(state, b, week, easeShape(state, b, week, withTwo)), bw, week), bw);
  const twoRoles = twoKeys.map((k) => lf.roles[k]).filter(Boolean);
  const f = twoKeys.length ? { ...lf, roles: Object.fromEntries(Object.entries(lf.roles).filter(([k]) => !twoKeys.includes(k))) } : lf;
  const n = weekDayCount(state, b, week);
  let shaped = shapeFocus(f, n);
  // Zwei Trainingstage (1.88): fest geplant die Zwei-Tage-Form des Ordens (Ganzkörper A/B) auf den zwei Tagen
  if (n === 2 && twoRoles.length === 2) {
    const keys = defaultRoles(shaped, 2);
    shaped = { ...shaped, roles: { ...shaped.roles, ...Object.fromEntries(keys.map((k, i) => [k, { ...twoRoles[i], twoForm: true }])) } };
  }
  // A/B nach Einheit (1.71): jeder Tag wechselt erst, wenn er erledigt ist
  shaped = rotationShape(state, b, week, shaped);
  // Kurz: gekürzte Rolle (die vier Kernübungen, Bestie eine Klasse kürzer, Schwertübungen einen Satz weniger, Ziel 35 Minuten); an jedem Tag möglich.
  // Die übrigen Tage gleichen aus, wenn das Ziel des Ordens leidet.
  // Gemerkter Kurztag: die ganze Woche gleicht aus. Spontan: nur die Tage danach.
  const shortRoles = new Set<string>();
  if (!base.medley?.length) {
    const weekRoles = defaultRoles(shaped, n);
    const days = dayRoleMap(state, b, shaped, week);
    const shorts = days.map((d, i) => ({ ...d, i, mods: dayMods(state, b, week, d.role, d.day) }))
      .filter((d) => d.mods.short && !d.mods.gentle && shaped.roles[d.role] && !shaped.roles[d.role].own)
      .map((d) => ({ ...d, planned: remembered(state, b, d.role, d.day).short && state.dayAdj?.[`${b.id}:${week}:${d.role}`]?.short === undefined }))
      .sort((x, y) => Number(y.planned) - Number(x.planned) || x.i - y.i);
    const shortened = shortRoles;
    // Entlastungswoche: erst halbieren, dann kürzt Kurz nur noch (keine Verdichtung, kein Ausgleich an anderen Tagen)
    const deload = isDeloaded(state, b, week);
    if (deload) shaped = deloadShape(shaped);
    for (const d of shorts) {
      const targets = (d.planned ? weekRoles : days.slice(d.i + 1).map((x) => x.role)).filter((r) => !shortened.has(r) && r !== d.role && !shaped.roles[r]?.own);
      shaped = deload ? shortDeload(shaped, d.role) : shortDay(shaped, d.role, state.user, weekRoles, targets).focus;
      shortened.add(d.role);
    }
    shaped = quietMoves(state, b, week, shaped, days, shortened);
  } else if (isDeloaded(state, b, week)) shaped = deloadShape(shaped);
  if (isTaperWeek(state, b, week) && !isDeloaded(state, b, week)) shaped = taperShape(shaped);
  shaped = growIntervals(state, b, week, shaped);
  shaped = reentryShape(state, b, week, shaped);
  const twoWeek = twoDayWeek(state, b, week, shaped, twoRoles);
  shaped = twoWeek ?? applySkips(state, b, week, shaped, n, shortRoles);
  // Nachgeholter Tag (1.90): Einheiten ohne verbleibenden Tag wandern verdichtet auf die offenen Tage
  const over = twoWeek ? [] : weekOverflow(state, b, shaped, week);
  if (over.length) {
    const doneRoles = new Set(state.sessions.filter((x) => x.blockId === b.id && x.week === week && x.done).map((x) => x.role));
    const open = dayRoleMap(state, b, shaped, week).map((d) => d.role).filter((r) => !doneRoles.has(r) && shaped.roles[r] && !shaped.roles[r].skipped && !shaped.roles[r].own);
    if (open.length) {
      const merged = mergeRoles(shaped, over.filter((r) => !shaped.roles[r].own), open, { cap: 60, extra: 15, label: "Nachgeholt" });
      const note = "Ein Tag wurde nachgeholt: was in dieser Woche keinen Tag mehr hat, ist auf die übrigen Tage verdichtet.";
      for (const r of over) merged[r] = { ...merged[r], blocks: [], skipped: { moved: [], dropped: [], unresolved: [], note } };
      shaped = { ...shaped, roles: merged };
    }
  }
  // Schonend (1.79): leichter Tag ohne Ausgleich — Bestien und Finisher raus, Kraft leicht, Auslauf bei niedrigem Puls.
  // Läuft nach der Verdichtung, damit der Schonend-Tag nichts aufnimmt; Entlastung und Wiedereinstieg laufen vorher.
  for (const d of dayRoleMap(state, b, shaped, week))
    if (dayMods(state, b, week, d.role, d.day).gentle && shaped.roles[d.role]) shaped = schonendShape(shaped, d.role);
  // Tage für Supersets und Ausgleich (1.99); Kurz, Leise, Schonend, Wiedereinstieg und Erledigtes aus älteren Fassungen bleiben fest
  const ranOld = new Set(state.sessions.filter((x) => x.blockId === b.id && x.week === week && x.done && isOlder(b, x)).map((x) => x.role));
  const denseDays = (x: Focus): DenseDay[] => dayRoleMap(state, b, x, week).flatMap((d) => {
    const p0 = state.equipment.find((e) => e.id === placeOf(state, b.id, week, d.role, d.profileId));
    const m = dayMods(state, b, week, d.role, d.day);
    return p0 ? [{ role: d.role, day: d.day, profile: withDay(p0, m), ...(x.roles[d.role]?.own ? { outside: true } : {}), fixed: !!x.roles[d.role]?.own || ranOld.has(d.role) || m.short || m.quiet || m.gentle || m.skip || inReentry(state, dayDate(b, week, d.day)) }] : [];
  });
  const evenWeek = !isDeloaded(state, b, week) && !(week === 1 && b.start !== mondayOf(b.start));
  // Cardio-Erhalt (1.93): ohne 30-Minuten-Ausdauereinheit wird an einem Tag die Bestie zur Fahrtspiel-Bestie.
  // Nicht in Entlastungs- und Zwei-Tage-Wochen; nur offene Tage ohne Kurz, Leise, Schonend oder Ausfall.
  if (!twoWeek && !isDeloaded(state, b, week)) {
    const doneR = new Set(state.sessions.filter((x) => x.blockId === b.id && x.week === week && x.done && isOlder(b, x)).map((x) => x.role));
    // Ein erledigter Tag aus dieser Rechnung zählt, als stünde er noch an (1.99): Die Woche bleibt, wie sie geplant war, und
    // Fahrtspiel, Sprünge oder Grundmuster kommen nicht an einem anderen Tag noch einmal. Ältere Fassungen (anderer `even`-Stand)
    // zählen so, wie sie liefen.
    const older = state.sessions.filter((x) => x.blockId === b.id && x.week === week && x.done && x.plan && isOlder(b, x) && shaped.roles[x.role]);
    if (older.length) shaped = { ...shaped, roles: { ...shaped.roles, ...Object.fromEntries(older.map((x) => [x.role, x.plan!])) } };
    const keepDays = dayRoleMap(state, b, shaped, week).map((d) => {
      const m = dayMods(state, b, week, d.role, d.day);
      const p0 = state.equipment.find((e) => e.id === placeOf(state, b.id, week, d.role, d.profileId));
      return { role: d.role, date: dayDate(b, week, d.day), profile: p0 && withDay(p0, m), ...(shaped.roles[d.role]?.own ? { outside: true } : {}), eligible: !shaped.roles[d.role]?.own && !doneR.has(d.role) && !m.short && !m.quiet && !m.gentle && !m.skip && !inReentry(state, dayDate(b, week, d.day)) };
    });
    const sockel = (x: Focus, target?: string): Focus => {
      let y = cardioKeepShape(x, keepDays, target);
      // Harte Einheit (1.98): mindestens fünf Minuten Kondition auf Zeit
      y = hardKeepShape(y, keepDays);
      // Schnellkraft-Erhalt (1.97): einmal pro Woche frische Sprünge, wenn die Woche keinen Schnellkraft-Reiz hat
      y = powerKeepShape(y, keepDays, week);
      // Skill-Erhalt (1.99): je Stern-Domäne ein Satz, frisch am Anfang; danach die Grundmuster, die sonst fehlen
      y = skillKeepShape(state, b, week, y, keepDays);
      // Schwert-Erhalt (2.2): einmal pro Woche Schwert, wenn der Orden keins hat
      y = swordKeepShape(y, keepDays, state.user.skills);
      return baseKeepShape(y, keepDays);
    };
    shaped = lightShape(shaped, keepDays);
    // Der Tag für das Fahrtspiel entscheidet am stärksten über die Länge der Tage (1.99): die ersten drei Möglichkeiten
    // durchrechnen, mit Supersets und Ausgleich, und die mit dem kürzesten längsten Tag nehmen; die Summe der Woche zählt ein Zehntel (2.0)
    const targets = cardioTargets(shaped, keepDays).slice(0, 3);
    if (targets.length < 2) shaped = sockel(shaped, targets[0]);
    else {
      const dd = denseDays(shaped);
      const tries = targets.map((t) => { const x = sockel(shaped, t); return { x, max: weekScore(state, b, condenseShape(state, b, easeSkill(x), dd, week, { even: evenWeek }), dd, week) }; });
      shaped = tries.reduce((best, t) => (t.max < best.max - 1 ? t : best)).x;
    }
  }
  // Kensei Sword-Prep an beiden verankerten Rollen Drücken und Ziehen, jeweils nur an geeigneten Tagen;
  // Intensiv und Kein Platz bleiben ausdrücklich eligible, der Prep wandert nicht auf andere Rollen.
  const prepDays = dayRoleMap(state, b, shaped, week).map((d) => {
    const m = dayMods(state, b, week, d.role, d.day);
    // Schwert am Ort des Tages (auch bei umgestelltem Ort der Einheit)
    const pid = placeOf(state, b.id, week, d.role, d.profileId);
    const sword = !!state.equipment.find((e) => e.id === pid)?.has.sword;
    return { role: d.role, eligible: !m.short && !m.quiet && !m.gentle && !m.skip, sword };
  });
  shaped = limitKenseiSwordPrep(shaped, prepDays);
  // Entlastungswoche: halbe Sätze, keine Bestien (auch beim Harlequin). Gewichte, Übungen und Tage bleiben.
  // Kurz (1.51.7): auch der Schwerpunkt (z. B. Skill) wird kürzer — einen Satz weniger
  let slotted = endrangeShape(state, b, week, easeSkill(applySlots(shaped, state, dropAerob(b, shaped), week)));
  // Zwei-Tage-Woche: nur halten — der Schwerpunkt (Schwachstelle aufbauen) ruht diese Woche
  if (twoWeek) slotted = { ...slotted, roles: Object.fromEntries(Object.entries(slotted.roles).map(([rk, r]) => [rk, { ...r, blocks: r.blocks.filter((x) => !(x.type === "module" && x.module === "sharpen")) }])) };
  const out = shortRoles.size ? { ...slotted, roles: Object.fromEntries(Object.entries(slotted.roles).map(([rk, r]) => [rk, shortRoles.has(rk) ? { ...r, blocks: r.blocks.map((x) => (x.type === "module" && x.module === "sharpen" ? { ...x, short: true as const } : x)) } : r])) } : slotted;
  // Zeit gewinnen (1.99): Supersets und ausgeglichene Tage; eigene Supersets gehen vor
  const packed = condenseShape(state, b, out, denseDays(out), week, { even: evenWeek && !twoWeek });
  const dense = { ...packed, roles: Object.fromEntries(Object.entries(packed.roles).map(([rk, r]) => [rk, { ...r, even: WEEK_RULES }])) };
  const edited = applyPairEdits(applyDrillEdits(dense, state.drillEdits), state.pairEdits);
  const windowed0 = equalSets(expandKenseiManualWindows(state, b, week, edited));
  // Feste Einheiten des Freelancers (2.5) stehen so da, wie sie eingetragen sind; nur eigene Änderungen gelten
  const ownKeys = Object.keys(raw.roles).filter((rk) => raw.roles[rk].own && !windowed0.roles[rk]?.skipped);
  const ownRoles = ownKeys.length ? applyPairEdits(applyDrillEdits({ ...raw, roles: Object.fromEntries(ownKeys.map((rk) => [rk, { ...raw.roles[rk], even: WEEK_RULES }])) }, state.drillEdits), state.pairEdits).roles : null;
  const windowed = ownRoles ? { ...windowed0, roles: { ...windowed0.roles, ...ownRoles } } : windowed0;
  // Abgeschlossene Einheiten zeigen ihre Fassung vom Abschließen (1.51.12). Vorher fiel etwa der Ausgleich für
  // ausgefallene Tage nach dem Abschließen wieder heraus (erledigte Tage nehmen nichts mehr auf), und Langschwert
  // und Bestie, die ihm Platz gemacht hatten, standen plötzlich offen da.
  const frozen = state.sessions.filter((s) => s.blockId === b.id && s.week === week && s.done && s.plan && windowed.roles[s.role]);
  return frozen.length ? { ...windowed, roles: { ...windowed.roles, ...Object.fromEntries(frozen.map((s) => [s.role, s.plan!])) } } : windowed;
}

setWeekFocus(focusForCached);
