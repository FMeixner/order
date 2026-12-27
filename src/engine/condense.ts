/* Zeit gewinnen (1.99, Friedrich 22.12.2026, docs/UMBAU-2027.md I): smarte Supersets und ausgeglichene Tage — ohne einen Satz,
   eine Übung oder eine Wiederholung zu streichen.
   1. Supersets an jedem Tag: zwei Ergänzungen, die sich nicht in die Quere kommen (Gegenspieler zuerst, dann getrennte
      Körperhälften, dann verschiedene Muskeln), oder zwei Kabelübungen an derselben Station.
   2. Ausgleich: Ist ein Tag deutlich länger als ein anderer, wandern Ergänzungen dorthin — nur innerhalb des Splits
      (Drücken zu Drücken, Ziehen zu Ziehen, Beine zu Beinen; Rumpf, Waden und Unterarme passen überall), nur an einen Ort, an
      dem dieselbe Übung geht, und nicht neben einen Tag, der dasselbe schon als Kernübung hat.
   3. Ab 60 Minuten zusätzlich (2.0, vorher 70): Kernübungen mit einer kleinen Übung in ihrer Pause; Drücken und Ziehen als
      Kernübungen im Wechsel, schwere Grundübungen (bis 6 Wiederholungen oder ab 150 s Pause) nie; eine Übung darf auf ihre Kabelvariante wechseln, damit sie an derselben Station läuft; Supersets
      des Ordens bekommen nur noch die Pause, die ihre Übungen brauchen.
   Die eigene Pause jeder Übung bleibt immer erhalten, der Satz des Partners liegt darin (`roundRest`). Gegenspieler im Wechsel
   kosten keine Wiederholungen und bringen gleich viel Kraft und Muskel (Zhang et al., 2025).
   Nie: die erste Kraftübung, zwei Griffübungen, gleiche Muskeln, zwei verschiedene Geräte, zwei Langhanteln, ungleiche Satzzahlen (Friedrich, 23.12.2026: immer gleich viele Sätze).
   Eigene Supersets und selbst getauschte Übungen gehen vor.
   Die Rechnung hängt nur am Wochenplan, nicht daran, was schon erledigt ist: So springt mitten in der Woche nichts um. */
import { lightRole } from "./cardiokeep";
import { FOCUS_BY_ID, SWAP_GROUPS } from "../data";
import { WEEKDAYS, type AppState, type Block, type EquipmentProfile, type Focus, type PlanBlock, type Role, type Slot, type UserProfile, type Weekday } from "../types";
import { blockSeconds, estimateRole, rftSeconds, roleSlots, timedBeast, workOf } from "./duration";
import { WARM_SEC, warmupKeys } from "./warmup";
import { type Pace, paceBefore } from "./pace";
import { pairKey } from "./pairs";
import { blockSlots, patternOf, type PatternId } from "./patterns";
import { addDays, mondayOf } from "./plan";
import { available, equipOf, resolveSlot, swapKey, type Resolved } from "./resolve";
import { isHeavy, isStrength } from "./slots";
import { musclesOf } from "./volume";

export const DENSE_FROM = 60;
/** Ausgleich nur, wenn der längste Tag über dieser Dauer liegt … */
export const EVEN_FROM = 55;
/** … und so viele Minuten länger ist als der Zieltag */
export const EVEN_GAP = 8;
const MAX_MOVES = 2;

/** Rollenhöhe der Kabelübungen: gleiche Höhe = eine Station ohne Umbau */
const PULLEY: Record<string, "unten" | "oben"> = {
  "Cable Lateral Raise": "unten", "Cable Upright Row": "unten", "Cable Curl": "unten", "Cable Hammer Curl (Rope)": "unten", "Cable Bayesian Curl": "unten",
  "Cable Overhead Triceps Extension": "unten", "Cable Pull-Through": "unten", "Cable Fly (Low to High)": "unten",
  "Cable Pushdown (Rope)": "oben", "Cable Face Pull": "oben", "Cable Crunch": "oben", "Cable Woodchopper": "oben", "Cable Rear Delt Fly": "oben",
};
/** Nur Einzelgelenk- und Rumpfgruppen dürfen auf die Kabelvariante wechseln */
const SWAPPABLE = ["Bizeps", "Trizeps", "Seitheben", "Hintere Schulter", "Bauch"];
const FIXED = new Set(["machine", "cable"]);
const GRIP = /hanging|pull-up|chin-up|\brow\b|carry|deadlift|hammer|wrist|swing|hang\b/i;
/** Handgelenk nach dem Rudern (Friedrich, 23.12.2026): Beides braucht die Unterarme, aber Ruder-Sätze scheitern selten am Griff.
    An Klimmzug, Hängen, Kreuzheben und Tragen gilt die Griffregel weiter. */
const WRIST = /wrist curl|reverse curl/i;
const gripClash = (a: string, b: string) => GRIP.test(a) && GRIP.test(b) && !((WRIST.test(a) && patternOf(b) === "pull_h") || (WRIST.test(b) && patternOf(a) === "pull_h"));
const NEUTRAL: PatternId[] = ["core", "twist", "calves"];
const ANTA: Partial<Record<PatternId, PatternId[]>> = { push_h: ["pull_h", "pull_v"], push_v: ["pull_v", "pull_h"], pull_h: ["push_h", "push_v"], pull_v: ["push_v", "push_h"], squat: ["hinge"], hinge: ["squat"] };
const LOWER: PatternId[] = ["squat", "hinge"];

export interface DenseDay { role: string; day: Weekday; profile: EquipmentProfile; /** Kurz, Leise, Schonend …: gibt nichts ab und nimmt nichts auf */ fixed?: boolean; /** Einheit von außen (Freelancer, 2.9) */ outside?: boolean }

const share = (a: string, b: string) => { const x = musclesOf(a), y = musclesOf(b); return Object.keys(x).some((m) => (x[m] ?? 0) >= 0.5 && (y[m] ?? 0) >= 0.5 && x[m] + y[m] > 1); };
const cableVariants = (name: string) => Object.entries(SWAP_GROUPS).filter(([g, m]) => SWAPPABLE.includes(g) && m.includes(name)).flatMap(([, m]) => m).filter((n) => PULLEY[n] && n !== name);
/** Dauer wie `estimateRole`, aber schnell genug für viele Versuche: Warm-up und Cool-down je Rolle einmal, Blöcke gemerkt */
interface Env { user: UserProfile; week: number; /** Dein Tempo zu Wochenbeginn (2.0.1) */ pace: Pace; paceKey: string; swaps: AppState["swaps"]; edited: Set<string>; joined: Set<string>; frame: Map<string, number>; sec: WeakMap<Block, Map<string, { sec: number; slots: Resolved[] }>> }
function total(r: Role, p: EquipmentProfile, e: Env): number {
  const pk = `${e.paceKey}|${p.id}|${e.week}|${p.quiet ? "q" : ""}${p.tight ? "t" : ""}`;
  const fk = `${r.name}|${pk}`;
  if (!e.frame.has(fk)) { const x = estimateRole({ ...r }, p, e.user, e.week); e.frame.set(fk, x.warmup + x.cooldown + (r.rft && !timedBeast(r) ? rftSeconds(r.rft) / 60 : 0)); }
  const skills = e.user.skills ?? null;
  let s = 0;
  const all: Resolved[] = [];
  for (const b of r.blocks) {
    let m = e.sec.get(b);
    if (!m) e.sec.set(b, (m = new Map()));
    if (!m.has(pk)) m.set(pk, { sec: blockSeconds(b, p, false, false, skills, e.pace, e.week), slots: roleSlots([b], p) });
    const x = m.get(pk)!;
    s += x.sec;
    all.push(...x.slots);
  }
  const warm = [...warmupKeys(all).values()].reduce((a, c) => a + c, 0);
  return e.frame.get(fk)! + (s + warm * WARM_SEC) / 60;
}
/** Wie gut passt ein Paar? Gegenspieler 0, getrennte Körperhälften 1, sonst 2 */
function fit(a: string, b: string): number {
  const x = patternOf(a), y = patternOf(b);
  if (!x || !y) return 2;
  if (ANTA[x]?.includes(y)) return 0;
  const mx = Object.keys(musclesOf(a)), my = Object.keys(musclesOf(b));
  if ((mx.includes("Bizeps") && my.includes("Trizeps")) || (mx.includes("Trizeps") && my.includes("Bizeps"))) return 0;
  return LOWER.includes(x) !== LOWER.includes(y) ? 1 : 2;
}

const strengthAt = (blocks: Block[]) => blocks.findIndex((b) => (b.type === "single" && isStrength(b.slot)) || (b.type === "superset" && b.keep !== "skill") || b.type === "contrast");

interface Cand { i: number; s: Slot; name: string; sets: number; rest: number; work: number; equip?: string; core: boolean; own: boolean }
function candidates(r: Role, p: EquipmentProfile, e: Env, withCore: boolean): Cand[] {
  const first = strengthAt(r.blocks);
  return r.blocks.flatMap((b, i) => {
    if (i <= first || b.type !== "single" || b.keep === "skill" || b.keep === "rft") return [];
    const s = b.slot;
    if (!["strength", "hold"].includes(s.kind ?? "strength") || s.finish || s.chain || s.cluster || s.checkpoint || s.gate_week || e.edited.has(s.id)) return [];
    const big = !!s.core || isHeavy(s);
    if (big && !withCore) return [];
    const own = !!e.swaps?.[swapKey(s.id, p.id)];
    const res = resolveSlot(s, p, false, e.swaps?.[swapKey(s.id, p.id)]);
    return res && (res.kind === "strength" || res.kind === "hold") ? [{ i, s, name: res.name, sets: res.sets, rest: res.rest, work: workOf(s, p), equip: equipOf(res.name), core: big, own }] : [];
  });
}

/** Pause nach der Runde (2.0): so lang, dass jede Übung mindestens ihre eigene Pause bekommt. Der Satz des Partners samt Wechsel
    (15 s) zählt mit, die beiden stören sich ja nicht. Nie unter 30 s, neben einer Kernübung 45, zwischen zwei Kernübungen 60. */
const SWITCH = 15;
export const roundRest = (a: Pick<Cand, "rest" | "work">, b: Pick<Cand, "rest" | "work">, floor: number, sw = SWITCH) => Math.max(floor, Math.ceil(Math.max(a.rest - b.work - sw, b.rest - a.work - sw) / 5) * 5);
/** Zwei Grundübungen im Wechsel (2.1, Friedrich 23.12.2026): mindestens 30 s dazwischen, und eine von beiden belastet weniger */
export const BETWEEN = 30;
const RACK = new Set(["barbell", "smith"]);
/** Hängt an der Klimmzugstange */
const onBar = (n: string) => /pull-up|chin-up|hanging|muscle-up|toes-to-bar/i.test(n) && !/^band /i.test(n);
const taxing = (c: Pick<Cand, "name" | "equip">) => RACK.has(c.equip ?? "") || c.equip === "machine" || onBar(c.name) || /^(ring )?dip\b/i.test(c.name);
/** Im Gym liegen Rack und Klimmzugstange weit auseinander */
export const farApart = (a: { name: string; equip?: string }, b: { name: string; equip?: string }, p: EquipmentProfile) => !!p.has.machines && ((RACK.has(a.equip ?? "") && onBar(b.name)) || (RACK.has(b.equip ?? "") && onBar(a.name)));
/** Zwei Kernübungen im Wechsel nur als Gegenspieler am Oberkörper (Drücken und Ziehen), nie schwere Grundübungen (Regel seit 1.51) */
const antaCore = (a: string, b: string) => { const x = patternOf(a), y = patternOf(b); return !!x && !!y && !LOWER.includes(x) && !!ANTA[x]?.includes(y); };

const WHY = "Als Superset, um Zeit zu sparen. Sätze und Übungen bleiben alle.";
type Hit = { a: Cand; b: Cand; to?: { which: "a" | "b"; name: string }; station?: string };
function pairUp(r: Role, { a, b, to, station }: Hit): Role {
  const part = (c: Cand): Slot => {
    const { rest: _r, ...s } = c.s; void _r;
    return to && c === (to.which === "a" ? a : b)
      ? { ...s, name: to.name, home: undefined, reise: undefined, pool: undefined, ranked: undefined, why: [...(s.why ?? []), WHY, `${c.name} läuft hier am Kabel, weil es zur Station passt.`] }
      : { ...s, why: [...(s.why ?? []), WHY] };
  };
  // Die Kernübung zuletzt, dann folgt ihr die Pause
  const [x, y] = b.core || !a.core ? [a, b] : [b, a];
  const core = a.core ? a : b.core ? b : a, off = core === a ? b : a;
  const two = a.core && b.core;
  const blk: Block = { type: "superset", rest: roundRest(a, b, two ? 60 : a.core || b.core ? 45 : 30, two ? BETWEEN : SWITCH), ...(two ? { between: BETWEEN } : {}), slots: [part(x), part(y)], ...(station ? { sameStation: true, label: `eine Station, Rolle ${station}` } : {}) };
  return { ...r, blocks: r.blocks.flatMap((q, i) => (i === core.i ? [blk] : i === off.i ? [] : [q])) };
}
function condenseRole(r0: Role, p: EquipmentProfile, e: Env): Role {
  let r = r0;
  for (let guard = 0; guard < 10; guard++) {
    const now = total(r, p, e), long = now > DENSE_FROM;
    const cands = candidates(r, p, e, long);
    const pairs = cands.flatMap((a, x) => cands.slice(x + 1).filter((b) => b.sets === a.sets && !farApart(a, b, p) && !share(a.name, b.name) && !gripClash(a.name, b.name)
      // Zwei Kernübungen nur als Gegenspieler und nie zwei Langhanteln; sonst passt in die Pause einer Kernübung nur etwas Kleines, das sie nicht vorermüdet
      && (a.core && b.core ? antaCore(a.name, b.name) && !(taxing(a) && taxing(b)) && !isHeavy(a.s) && !isHeavy(b.s) && !(a.equip === "barbell" && b.equip === "barbell")
        : !(a.core || b.core) || NEUTRAL.includes(patternOf((a.core ? b : a).name)!) || patternOf((a.core ? b : a).name) === "arms" && LOWER.includes(patternOf((a.core ? a : b).name)!))).map((b) => ({ a, b })))
      .sort((x, y) => Number(x.a.core || x.b.core) - Number(y.a.core || y.b.core) || fit(x.a.name, x.b.name) - fit(y.a.name, y.b.name));
    // Alle Möglichkeiten der Reihe nach, die erste, die Zeit bringt, gewinnt (bis 1.99 war nach der ersten Schluss)
    const hits: Hit[] = [
      ...pairs.filter(({ a, b }) => PULLEY[a.name] && PULLEY[a.name] === PULLEY[b.name]).map((x) => ({ ...x, station: PULLEY[x.a.name] })),
      ...pairs.filter(({ a, b }) => !(p.has.machines && FIXED.has(a.equip ?? "") && FIXED.has(b.equip ?? "")) && !(a.equip === "cable" && b.equip === "cable")),
      ...(long ? pairs.flatMap(({ a, b }): Hit[] => {
        const via = (c: Cand, partner: Cand) => (c.own ? undefined : cableVariants(c.name).find((n) => PULLEY[n] === PULLEY[partner.name] && available(n, p) && !cands.some((x) => x.name === n) && !share(n, partner.name)));
        const nb = PULLEY[a.name] ? via(b, a) : undefined, na = !nb && PULLEY[b.name] ? via(a, b) : undefined;
        return nb ? [{ a, b, to: { which: "b", name: nb }, station: PULLEY[nb] }] : na ? [{ a, b, to: { which: "a", name: na }, station: PULLEY[na] }] : [];
      }) : []),
    ];
    const next = hits.map((h) => pairUp(r, h)).find((x) => total(x, p, e) < now - 0.5);
    if (!next) break;
    r = next;
  }
  return tighten(r, p, e);
}
/** Supersets des Ordens an langen Tagen (2.0): Pause nach der Runde nur so lang, wie die Übungen sie brauchen. Kernübungen, Finisher und Eigenes bleiben */
const OWN_REST = 75;
function tighten(r: Role, p: EquipmentProfile, e: Env): Role {
  if (total(r, p, e) <= DENSE_FROM) return r;
  let any = false;
  const blocks = r.blocks.map((b): Block => {
    if (b.type !== "superset" || b.finisher || b.own || b.keep || b.slots.length !== 2 || b.slots.some((s) => s.core || isHeavy(s) || !isStrength(s) || e.edited.has(s.id))) return b;
    const [x, y] = b.slots, n = b.slots.map((s) => resolveSlot(s, p, false, e.swaps?.[swapKey(s.id, p.id)])?.name);
    if (!n[0] || !n[1] || share(n[0], n[1])) return b;
    const need = Math.max(OWN_REST, b.rest ?? 60);
    const rest = roundRest({ rest: x.rest ?? need, work: workOf(x, p) }, { rest: y.rest ?? need, work: workOf(y, p) }, 30);
    if (rest >= (b.rest ?? 60)) return b;
    any = true;
    return { ...b, rest };
  });
  return any ? { ...r, blocks } : r;
}

/** Bereich einer Übung im Split; null = passt überall (Rumpf, Waden, Unterarme) */
type Region = "push" | "pull" | "legs" | "upper";
const regionOf = (name: string): Region | null | undefined => {
  const q = patternOf(name);
  if (!q) return undefined;
  if (NEUTRAL.includes(q)) return null;
  return q === "push_h" || q === "push_v" || q === "fly" ? "push" : q === "pull_h" || q === "pull_v" ? "pull" : LOWER.includes(q) ? "legs" : "upper";
};
const regions = (r: Role, coreOnly = false) => new Set(r.blocks.flatMap((b) => ("keep" in b && b.keep ? [] : blockSlots(b))).filter((s) => isStrength(s) && (!coreOnly || s.core || isHeavy(s))).map((s) => regionOf(s.name)).filter((x): x is Region => !!x));

/** Der leichte Tag nimmt beim Ausgleich nur bis zu dieser Länge etwas auf (2.2) */
const LIGHT_MAX = 50;
function evenOut(f: Focus, days: DenseDay[], e: Env, dayName: (d: Weekday) => string): Focus {
  const roles = { ...f.roles };
  const open = days.filter((d) => !d.fixed && roles[d.role]?.blocks.length && !roles[d.role].skipped && !roles[d.role].optional && !roles[d.role].twoForm);
  const moves = new Map<string, number>();
  const light = lightRole(days);
  for (let guard = 0; guard < 8 && open.length > 1; guard++) {
    const len = new Map(open.map((d) => [d.role, total(roles[d.role], d.profile, e)]));
    let done = false;
    // Vom längsten Tag aus; gibt er nichts mehr her, der nächste
    for (const src of [...open].sort((a, b) => len.get(b.role)! - len.get(a.role)!)) {
      const L = len.get(src.role)!;
      if (L <= EVEN_FROM || done) break;
      if ((moves.get(src.role) ?? 0) >= MAX_MOVES) continue;
      const r = roles[src.role], first = strengthAt(r.blocks);
      const left = r.blocks.filter((b) => (b.type === "single" && isStrength(b.slot)) || b.type === "superset" || b.type === "contrast").length;
      const cands = r.blocks.flatMap((b, i) => {
        if (i <= first || left <= 2 || (b.type !== "single" && b.type !== "superset") || b.keep || (b.type === "superset" && (b.finisher || b.own))) return [];
        const ss = blockSlots(b);
        if (ss.some((s) => !isStrength(s) || s.pin || s.core || isHeavy(s) || s.checkpoint || s.gate_week || e.joined.has(s.id))) return [];
        const names = ss.map((s) => resolveSlot(s, src.profile, false, e.swaps?.[swapKey(s.id, src.profile.id)])?.name);
        const rg = names.map((n) => (n ? regionOf(n) : undefined));
        return names.some((n) => !n) || rg.some((x) => x === undefined) ? [] : [{ i, b, names: names as string[], rg: rg as (Region | null)[], min: L - total({ ...r, blocks: r.blocks.filter((_, k) => k !== i) }, src.profile, e) }];
      }).sort((a, b) => b.min - a.min);
      for (const c of cands) {
        const dst = open.filter((d) => {
          if (d.role === src.role || L - len.get(d.role)! < EVEN_GAP || (d.role === light && len.get(d.role)! + c.min > LIGHT_MAX) || len.get(d.role)! + c.min > L - c.min + 3) return false;
          const t = roles[d.role], has = regions(t);
          if (!c.rg.every((g) => g === null || has.has(g) || (g === "upper" && (has.has("push") || has.has("pull"))))) return false;
          if (blockSlots(c.b).some((s, k) => { const x = resolveSlot(s, d.profile); return !x || x.missingEquipment || x.name !== c.names[k]; })) return false;
          if (t.blocks.some((x) => blockSlots(x).some((s) => c.names.includes(s.name)))) return false;
          // Nicht direkt neben einen Tag, der denselben Bereich als Kernübung hat
          const di = WEEKDAYS.indexOf(d.day);
          return !days.some((o) => o.role !== d.role && o.role !== src.role && Math.abs(WEEKDAYS.indexOf(o.day) - di) === 1 && roles[o.role] && [...regions(roles[o.role], true)].some((g) => c.rg.includes(g)));
        }).sort((a, b) => len.get(a.role)! - len.get(b.role)!)[0];
        if (!dst) continue;
        const t = roles[dst.role];
        const note = `Vom ${dayName(src.day)} hierher, damit die Tage ähnlich lang sind.`;
        const tag = (s: Slot): Slot => ({ ...s, why: [...(s.why ?? []), note] });
        const moved: Block = c.b.type === "single" ? { ...c.b, slot: tag(c.b.slot) } : { ...(c.b as Extract<Block, { type: "superset" }>), slots: blockSlots(c.b).map(tag) };
        let at = t.blocks.length;
        while (at > 0 && (t.blocks[at - 1].type === "beast" || t.blocks[at - 1].type === "module" || (t.blocks[at - 1].type === "single" && ["timer", "interval", "hold"].includes((t.blocks[at - 1] as Extract<Block, { type: "single" }>).slot.kind ?? "strength")))) at--;
        const cap = (x: Role) => x.cap ?? Math.max(x.minutes, f.session_min);
        roles[src.role] = { ...r, cap: Math.round(cap(r) - c.min), blocks: r.blocks.filter((_, k) => k !== c.i) };
        roles[dst.role] = { ...t, cap: Math.round(cap(t) + c.min), blocks: [...t.blocks.slice(0, at), moved, ...t.blocks.slice(at)] };
        moves.set(src.role, (moves.get(src.role) ?? 0) + 1);
        done = true;
        break;
      }
    }
    if (!done) break;
  }
  return moves.size ? { ...f, roles } : f;
}

const secMemo = new WeakMap<AppState, Env["sec"]>();
const secOf = (state: AppState): Env["sec"] => { let m = secMemo.get(state); if (!m) secMemo.set(state, (m = new WeakMap())); return m; };

const weekPace = (state: AppState, b: PlanBlock, week: number, f: Focus): Pace => paceBefore(state, addDays(mondayOf(b.start), 7 * (week - 1)), (f.class ?? FOCUS_BY_ID[f.id]?.class)?.primary);
/** Bewertung einer Woche, zum Vergleich zweier Fassungen: längster Tag in Minuten, dazu ein Zehntel der Wochensumme */
export function weekScore(state: AppState, b: PlanBlock, f: Focus, days: DenseDay[], week: number): number {
  const pace = weekPace(state, b, week, f);
  const t = days.map((d) => (f.roles[d.role]?.blocks.length ? estimateRole(f.roles[d.role], d.profile, state.user, week, false, false, pace).total : 0));
  return Math.max(0, ...t) + t.reduce((n, v) => n + v, 0) / 10;
}

const DAY_LONG: Record<Weekday, string> = { Mo: "Montag", Di: "Dienstag", Mi: "Mittwoch", Do: "Donnerstag", Fr: "Freitag", Sa: "Samstag", So: "Sonntag" };

/** Supersets, Ausgleich zwischen den Tagen, danach noch einmal Supersets (die gewanderten Übungen finden neue Partner) */
/** Stationslogik (2.1): Beinheben an der Stange neben einer Langhantel am Rack wird im Gym zum Dead Bug daneben. Zuhause bleibt es,
    eigene Supersets und getauschte Übungen auch. */
function stationShape(f: Focus, days: DenseDay[], e: Env): Focus {
  let roles: Focus["roles"] | null = null;
  for (const d of days) {
    const r = f.roles[d.role], p = d.profile;
    if (!p.has.machines || !r || r.skipped || d.fixed) continue;
    let hit = false;
    const blocks = r.blocks.map((b): Block => {
      if (b.type !== "superset" || b.own || b.slots.some((s) => e.edited.has(s.id) || e.swaps?.[swapKey(s.id, p.id)])) return b;
      const n = b.slots.map((s) => resolveSlot(s, p)?.name ?? ""), eq = n.map((x) => ({ name: x, equip: equipOf(x) }));
      const i = eq.findIndex((x) => patternOf(x.name) === "core" && eq.some((y) => y !== x && farApart(x, y, p)));
      if (i < 0) return b;
      hit = true;
      const s = b.slots[i];
      const bug: Slot = { id: s.id, name: "Dead Bug", sets: s.sets, reps: "8/Seite", prog: "reps", ...(s.pin ? { pin: true } : {}), why: [...(s.why ?? []), `Statt ${n[i]}: Im Gym liegt die Stange zu weit vom Rack.`] } as Slot;
      return { ...b, slots: b.slots.map((x, k) => (k === i ? bug : x)) };
    });
    if (hit) (roles ??= { ...f.roles })[d.role] = { ...r, blocks };
  }
  return roles ? { ...f, roles } : f;
}
export function condenseShape(state: AppState, b: PlanBlock, f: Focus, days: DenseDay[], week: number, opts: { even: boolean }): Focus {
  // Gelöstes darf weiter wandern (2.3): Sonst spränge eine Übung, die schon verlegt war, beim Lösen auf ihren alten Tag zurück
  const joined = new Set(Object.entries(state.pairEdits ?? {}).filter(([k]) => days.some((d) => k === pairKey(f.id, d.role))).flatMap(([, l]) => l.flatMap((x) => (x.op === "join" ? [x.a, x.b] : []))));
  const edited = new Set(Object.entries(state.pairEdits ?? {}).filter(([k]) => days.some((d) => k === pairKey(f.id, d.role))).flatMap(([, l]) => l.flatMap((x) => (x.op === "join" ? [x.a, x.b] : [x.id]))));
  const e: Env = { user: state.user, week, pace: weekPace(state, b, week, f), paceKey: `${b.id}|${b.start}|${f.id}`, swaps: state.swaps, edited, joined, frame: new Map(), sec: secOf(state) };
  f = stationShape(f, days, e);
  const dense = (x: Focus): Focus => {
    let roles: Focus["roles"] | null = null;
    for (const d of days) {
      const r = x.roles[d.role];
      if (!r || r.skipped || !r.blocks.length || d.fixed) continue;
      const n = condenseRole(r, d.profile, e);
      if (n === r) continue;
      // Die gewonnene Zeit gehört dem Trainierenden, nicht einer längeren Bestie: Das Zeitfenster sinkt mit
      const cap = r.cap ?? Math.max(r.minutes, x.session_min);
      (roles ??= { ...x.roles })[d.role] = { ...n, ...(r.blocks.some((q) => q.type === "beast") ? { cap: Math.round(cap - (total(r, d.profile, e) - total(n, d.profile, e))) } : {}) };
    }
    return roles ? { ...x, roles } : x;
  };
  const first = dense(f);
  if (!opts.even) return first;
  // Zwei Wege (2.0): erst Supersets, dann verteilen — oder erst verteilen. Gepaartes wandert schwerer; der bessere Weg gewinnt
  const name = (d: Weekday) => DAY_LONG[d];
  const even = evenOut(first, days, e, name), raw = evenOut(f, days, e, name);
  const a = even === first ? first : dense(even);
  if (raw === f) return a;
  const c = dense(raw);
  const score = (x: Focus) => { const t = days.map((d) => (x.roles[d.role]?.blocks.length ? total(x.roles[d.role], d.profile, e) : 0)); return Math.max(0, ...t) + t.reduce((n, v) => n + v, 0) / 10; };
  return score(c) < score(a) - 0.5 ? c : a;
}
