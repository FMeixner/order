/* Zeit gewinnen (1.99, Friedrich 22.12.2026, docs/UMBAU-2027.md I): smarte Supersets und ausgeglichene Tage — ohne einen Satz,
   eine Übung oder eine Wiederholung zu streichen.
   1. Supersets an jedem Tag: zwei Ergänzungen, die sich nicht in die Quere kommen (Gegenspieler zuerst, dann getrennte
      Körperhälften, dann verschiedene Muskeln), oder zwei Kabelübungen an derselben Station.
   2. Ausgleich: Ist ein Tag deutlich länger als ein anderer, wandern Ergänzungen dorthin — nur innerhalb des Splits
      (Drücken zu Drücken, Ziehen zu Ziehen, Beine zu Beinen; Rumpf, Waden und Unterarme passen überall), nur an einen Ort, an
      dem dieselbe Übung geht, und nicht neben einen Tag, der dasselbe schon als Kernübung hat.
   3. Ab 70 Minuten zusätzlich: Kernübungen mit einer kleinen Übung in ihrer Pause (die Pause der Kernübung bleibt gleich lang),
      und eine Übung darf auf ihre Kabelvariante wechseln, damit sie an derselben Station läuft.
   Nie: die erste Kraftübung, zwei Griffübungen, ungleiche Satzzahlen, gleiche Muskeln, zwei verschiedene Geräte.
   Eigene Supersets und selbst getauschte Übungen gehen vor.
   Die Rechnung hängt nur am Wochenplan, nicht daran, was schon erledigt ist: So springt mitten in der Woche nichts um. */
import { SWAP_GROUPS } from "../data";
import { WEEKDAYS, type AppState, type Block, type EquipmentProfile, type Focus, type PlanBlock, type Role, type Slot, type UserProfile, type Weekday } from "../types";
import { blockSeconds, estimateRole, roleSlots } from "./duration";
import { WARM_SEC, warmupKeys } from "./warmup";
import { pairKey } from "./pairs";
import { blockSlots, patternOf, type PatternId } from "./patterns";
import { available, equipOf, resolveSlot, swapKey, type Resolved } from "./resolve";
import { isHeavy, isStrength } from "./slots";
import { musclesOf } from "./volume";

export const DENSE_FROM = 70;
/** Ausgleich nur, wenn der längste Tag über dieser Dauer liegt … */
export const EVEN_FROM = 55;
/** … und so viele Minuten länger ist als der Zieltag */
export const EVEN_GAP = 12;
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
const NEUTRAL: PatternId[] = ["core", "twist", "calves"];
const ANTA: Partial<Record<PatternId, PatternId[]>> = { push_h: ["pull_h", "pull_v"], push_v: ["pull_v", "pull_h"], pull_h: ["push_h", "push_v"], pull_v: ["push_v", "push_h"], squat: ["hinge"], hinge: ["squat"] };
const LOWER: PatternId[] = ["squat", "hinge"];

export interface DenseDay { role: string; day: Weekday; profile: EquipmentProfile; /** Kurz, Leise, Schonend …: gibt nichts ab und nimmt nichts auf */ fixed?: boolean }

const share = (a: string, b: string) => { const x = musclesOf(a), y = musclesOf(b); return Object.keys(x).some((m) => (x[m] ?? 0) >= 0.5 && (y[m] ?? 0) >= 0.5 && x[m] + y[m] > 1); };
const cableVariants = (name: string) => Object.entries(SWAP_GROUPS).filter(([g, m]) => SWAPPABLE.includes(g) && m.includes(name)).flatMap(([, m]) => m).filter((n) => PULLEY[n] && n !== name);
/** Dauer wie `estimateRole`, aber schnell genug für viele Versuche: Warm-up und Cool-down je Rolle einmal, Blöcke gemerkt */
interface Env { user: UserProfile; week: number; swaps: AppState["swaps"]; edited: Set<string>; frame: Map<string, number>; sec: WeakMap<Block, Map<string, { sec: number; slots: Resolved[] }>> }
function total(r: Role, p: EquipmentProfile, e: Env): number {
  const pk = `${p.id}|${e.week}|${p.quiet ? "q" : ""}${p.tight ? "t" : ""}`;
  const fk = `${r.name}|${pk}`;
  if (!e.frame.has(fk)) { const x = estimateRole({ ...r }, p, e.user, e.week); e.frame.set(fk, x.warmup + x.cooldown); }
  const skills = e.user.skills ?? null;
  let s = 0;
  const all: Resolved[] = [];
  for (const b of r.blocks) {
    let m = e.sec.get(b);
    if (!m) e.sec.set(b, (m = new Map()));
    if (!m.has(pk)) m.set(pk, { sec: blockSeconds(b, p, false, false, skills, undefined, e.week), slots: roleSlots([b], p) });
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

interface Cand { i: number; s: Slot; name: string; sets: number; equip?: string; core: boolean; own: boolean }
function candidates(r: Role, p: EquipmentProfile, e: Env, withCore: boolean): Cand[] {
  const first = strengthAt(r.blocks);
  return r.blocks.flatMap((b, i) => {
    if (i <= first || b.type !== "single" || b.keep === "skill" || b.keep === "rft") return [];
    const s = b.slot;
    if (!isStrength(s) || s.finish || s.chain || s.cluster || s.checkpoint || s.gate_week || e.edited.has(s.id)) return [];
    const big = !!s.core || isHeavy(s);
    if (big && !withCore) return [];
    const own = !!e.swaps?.[swapKey(s.id, p.id)];
    const res = resolveSlot(s, p, false, e.swaps?.[swapKey(s.id, p.id)]);
    return res && res.kind === "strength" ? [{ i, s, name: res.name, sets: res.sets, equip: equipOf(res.name), core: big, own }] : [];
  });
}

const WHY = "Als Superset, um Zeit zu sparen. Sätze und Übungen bleiben alle.";
function condenseRole(r0: Role, p: EquipmentProfile, e: Env): Role {
  let r = r0;
  for (let guard = 0; guard < 10; guard++) {
    const long = total(r, p, e) > DENSE_FROM;
    const cands = candidates(r, p, e, long);
    const pairs = cands.flatMap((a, x) => cands.slice(x + 1).filter((b) => b.sets === a.sets && !(a.core && b.core) && !share(a.name, b.name) && !(GRIP.test(a.name) && GRIP.test(b.name))
      // In die Pause einer Kernübung passt nur etwas Kleines, das sie nicht vorermüdet
      && (!(a.core || b.core) || NEUTRAL.includes(patternOf((a.core ? b : a).name)!) || patternOf((a.core ? b : a).name) === "arms" && LOWER.includes(patternOf((a.core ? a : b).name)!))).map((b) => ({ a, b })))
      .sort((x, y) => Number(x.a.core || x.b.core) - Number(y.a.core || y.b.core) || fit(x.a.name, x.b.name) - fit(y.a.name, y.b.name));
    let hit: { a: Cand; b: Cand; to?: { which: "a" | "b"; name: string }; station?: string } | null = null;
    for (const { a, b } of pairs) if (PULLEY[a.name] && PULLEY[a.name] === PULLEY[b.name]) { hit = { a, b, station: PULLEY[a.name] }; break; }
    if (!hit) for (const { a, b } of pairs) if (!(p.has.machines && FIXED.has(a.equip ?? "") && FIXED.has(b.equip ?? "")) && !(a.equip === "cable" && b.equip === "cable")) { hit = { a, b }; break; }
    if (!hit && long) for (const { a, b } of pairs) {
      const via = (c: Cand, partner: Cand) => (c.own ? undefined : cableVariants(c.name).find((n) => PULLEY[n] === PULLEY[partner.name] && available(n, p) && !cands.some((x) => x.name === n) && !share(n, partner.name)));
      const nb = PULLEY[a.name] ? via(b, a) : undefined, na = !nb && PULLEY[b.name] ? via(a, b) : undefined;
      if (nb) { hit = { a, b, to: { which: "b", name: nb }, station: PULLEY[nb] }; break; }
      if (na) { hit = { a, b, to: { which: "a", name: na }, station: PULLEY[na] }; break; }
    }
    if (!hit) break;
    const { a, b, to, station } = hit;
    const part = (c: Cand, which: "a" | "b"): Slot => {
      const { rest: _r, ...s } = c.s; void _r;
      return to?.which === which
        ? { ...s, name: to.name, home: undefined, reise: undefined, why: [...(s.why ?? []), WHY, `${c.name} läuft hier am Kabel, weil es zur Station passt.`] }
        : { ...s, why: [...(s.why ?? []), WHY] };
    };
    // Kernübung: Ihre Pause bleibt gleich lang, die kleine Übung (Satz und Wechsel, gut 50 s) liegt darin. Ergänzungen: kürzer, der Partner ist die Pause
    const core = a.core ? a : b.core ? b : null;
    const rest = core ? Math.max(45, (core.s.rest ?? 120) - 50) : Math.max(45, Math.min(75, Math.round(((a.s.rest ?? 75) + (b.s.rest ?? 75)) / 2 * 0.75)));
    const [x, y] = b.core ? [part(b, "b"), part(a, "a")] : [part(a, "a"), part(b, "b")];
    const at = core ? core.i : a.i, off = core ? (core === a ? b.i : a.i) : b.i;
    const blk: Block = { type: "superset", rest, slots: [x, y], ...(station ? { sameStation: true, label: `eine Station, Rolle ${station}` } : {}) };
    const next = { ...r, blocks: r.blocks.flatMap((q, i) => (i === at ? [blk] : i === off ? [] : [q])) };
    if (total(next, p, e) >= total(r, p, e) - 0.5) break;
    r = next;
  }
  return r;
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

function evenOut(f: Focus, days: DenseDay[], e: Env, dayName: (d: Weekday) => string): Focus {
  const roles = { ...f.roles };
  const open = days.filter((d) => !d.fixed && roles[d.role]?.blocks.length && !roles[d.role].skipped && !roles[d.role].optional && !roles[d.role].twoForm);
  const moves = new Map<string, number>();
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
        if (ss.some((s) => !isStrength(s) || s.core || isHeavy(s) || s.checkpoint || s.gate_week || e.edited.has(s.id))) return [];
        const names = ss.map((s) => resolveSlot(s, src.profile, false, e.swaps?.[swapKey(s.id, src.profile.id)])?.name);
        const rg = names.map((n) => (n ? regionOf(n) : undefined));
        return names.some((n) => !n) || rg.some((x) => x === undefined) ? [] : [{ i, b, names: names as string[], rg: rg as (Region | null)[], min: L - total({ ...r, blocks: r.blocks.filter((_, k) => k !== i) }, src.profile, e) }];
      }).sort((a, b) => b.min - a.min);
      for (const c of cands) {
        const dst = open.filter((d) => {
          if (d.role === src.role || L - len.get(d.role)! < EVEN_GAP || len.get(d.role)! + c.min > L - c.min + 3) return false;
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

/** Längster Tag der Woche in Minuten, zum Vergleich zweier Fassungen */
export const longestDay = (state: AppState, f: Focus, days: DenseDay[], week: number): number =>
  Math.max(0, ...days.map((d) => (f.roles[d.role]?.blocks.length ? estimateRole(f.roles[d.role], d.profile, state.user, week).total : 0)));

const DAY_LONG: Record<Weekday, string> = { Mo: "Montag", Di: "Dienstag", Mi: "Mittwoch", Do: "Donnerstag", Fr: "Freitag", Sa: "Samstag", So: "Sonntag" };

/** Supersets, Ausgleich zwischen den Tagen, danach noch einmal Supersets (die gewanderten Übungen finden neue Partner) */
export function condenseShape(state: AppState, b: PlanBlock, f: Focus, days: DenseDay[], week: number, opts: { even: boolean }): Focus {
  const edited = new Set(Object.entries(state.pairEdits ?? {}).filter(([k]) => days.some((d) => k === pairKey(f.id, d.role))).flatMap(([, l]) => l.flatMap((x) => (x.op === "join" ? [x.a, x.b] : [x.id]))));
  const e: Env = { user: state.user, week, swaps: state.swaps, edited, frame: new Map(), sec: secOf(state) };
  void b;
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
  const even = evenOut(first, days, e, (d) => DAY_LONG[d]);
  return even === first ? first : dense(even);
}
