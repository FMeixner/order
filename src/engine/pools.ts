/* Pool-Slots (2.0.0, Friedrich; docs/POOL-SLOTS.md). Eine Stelle im Orden nennt ihre Übung und dazu den Pool, aus dem sie stammt.
   - Die Übung des Ordens führt den Pool an. Geht sie am Ort nicht, kommt das nächste Mitglied, das dort geht.
   - Beim Start einer Phase wird je Stelle eine Rangliste gebildet und für die Phase gespeichert (`PlanBlock.fill`):
     Grundrang + Gerätecharakter des Ordens − Belastungskonto. Lief eine Übung lange, rückt eine andere vor und sie kommt später wieder.
   - Übungen mit zwei Aufgaben (`also`): Orden für Muskel oder Kraft nehmen sie im Nebenpool nur als Ersatz, alle anderen bevorzugen sie.
   - Übungen mit Voraussetzung (`need`) wählt die App erst, wenn sie geloggt ist. Selbst tauschen geht immer.
   Alle Gewichte sind Setzungen, keine belegten Werte. */
import poolsJson from "../../data/modules/pools.json";
import type { AppState, Block, Focus, Slot, SlotKind, Prog } from "../types";

export interface PoolMember {
  name: string; stretch: number; bilateral: boolean; group: string;
  also?: string[]; ladder?: string[]; need?: { name: string; reps: number };
  form?: { reps?: string; prog?: Prog; kind?: SlotKind; hold?: number };
}
const P = poolsJson as unknown as { pools: Record<string, { name: string; members: PoolMember[] }>; styles: Record<string, Record<string, number>> };
export const POOLS = P.pools;
export const POOL_STYLES = P.styles;

/** Hauptpool einer Übung (auch ihrer Leiterstufen) und die Nebenpools */
const HOME = new Map<string, { pool: string; m: PoolMember }>();
for (const [pool, x] of Object.entries(POOLS)) for (const m of x.members) if (!HOME.has(m.name)) HOME.set(m.name, { pool, m });
for (const [pool, x] of Object.entries(POOLS)) for (const m of x.members) for (const n of m.ladder ?? []) if (!HOME.has(n)) HOME.set(n, { pool, m });
export const poolOf = (name: string): string | undefined => HOME.get(name)?.pool;
/** Nebenpools zählen nur für die Übung selbst, nicht für ihre Leiterstufen */
export const alsoOf = (name: string): string[] => { const h = HOME.get(name); return h && h.m.name === name ? h.m.also ?? [] : []; };
export const memberOf = (pool: string, name: string): PoolMember | undefined => POOLS[pool]?.members.find((m) => m.name === name) ?? (HOME.get(name)?.m.name === name ? HOME.get(name)!.m : undefined);

/* ---------- Belastungskonto ---------- */
export const HALF = 10, HALF_CORE = 26, K = 0.5;
type Log = Pick<AppState, "sessions">;
const mondayMs = (iso: string) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.getTime(); };
const WEEK = 7 * 864e5;
/** Wochen, in denen eine Übung vor `before` mindestens einen erledigten Satz hatte, ältere zählen weniger. */
export function exposure(state: Log, before: string, half = HALF): Map<string, number> {
  const weeks = new Map<string, Set<number>>();
  const ref = mondayMs(before);
  for (const s of state.sessions) {
    if (!s.done || s.date >= before) continue;
    const w = Math.max(1, Math.round((ref - mondayMs(s.date)) / WEEK));
    for (const e of Object.values(s.entries)) if (e.sets.some((x) => x.done)) (weeks.get(e.name) ?? weeks.set(e.name, new Set()).get(e.name)!).add(w);
  }
  return new Map([...weeks].map(([n, ws]) => [n, [...ws].reduce((t, w) => t + 0.5 ** ((w - 1) / half), 0)]));
}
/** Hat jemand die Voraussetzung einer Übung geloggt (oder die Übung selbst schon sauber gemacht)? */
export function needMet(m: PoolMember, best: Map<string, number>): boolean {
  if (!m.need) return true;
  return (best.get(m.need.name) ?? 0) >= m.need.reps || (best.get(m.name) ?? 0) >= 3;
}
/** Meiste Wiederholungen am Stück je Übung aus dem Log */
export function bestReps(state: Log): Map<string, number> {
  const out = new Map<string, number>();
  for (const s of state.sessions) for (const e of Object.values(s.entries)) for (const x of e.sets) if (x.done && (x.reps ?? 0) > (out.get(e.name) ?? 0)) out.set(e.name, x.reps!);
  return out;
}

/* ---------- Rangliste ---------- */
export interface RankCtx {
  style?: Record<string, number>;
  /** Hauptziel des Ordens: Muskel und Kraft bauen konzentriert auf, alle anderen sind funktional */
  goal?: string;
  worn?: Map<string, number>;
  wornCore?: Map<string, number>;
  best?: Map<string, number>;
  /** Übungen, die an diesem Tag schon stehen */
  taken?: Set<string>;
  /** Im Superset hat der Partner schon Maschine oder Kabel */
  noStation?: boolean;
}
export const isFocused = (goal?: string) => goal === "hypertrophy" || goal === "strength";
const styleOf = (style: Record<string, number> | undefined, group: string) => style?.[group === "bodyweight" || group === "sling" ? "calisthenics" : group] ?? 0;

/** Übungsnamen einer Stelle in der Reihenfolge, in der sie dran sind. Die Übung des Ordens (`slot.name`) führt den Pool an. */
export function rankPool(slot: Slot, ctx: RankCtx = {}): string[] {
  const pool = POOLS[slot.pool ?? ""];
  if (!pool) return [slot.name];
  const mine = new Set([slot.name, ...(slot.ladder ?? []), ...(slot.chain ?? [])]);
  const own = memberOf(slot.pool!, slot.name) ?? HOME.get(slot.name)?.m;
  const func = !!ctx.goal && !isFocused(ctx.goal);
  const others = pool.members.filter((m) => !mine.has(m.name) && !(m.ladder ?? []).some((n) => mine.has(n)));
  // Nebenpool: Übungen, die diese Aufgabe mit erledigen
  const side = Object.entries(POOLS).flatMap(([id, x]) => (id === slot.pool ? [] : x.members.filter((m) => m.also?.includes(slot.pool!) && !mine.has(m.name))));
  const n = others.length + 1;
  const worn = (name: string) => (slot.core && ctx.goal === "strength" ? 0.25 * K * (ctx.wornCore?.get(name) ?? 0) : K * (ctx.worn?.get(name) ?? 0));
  const wornM = (m: PoolMember) => Math.max(worn(m.name), ...(m.ladder ?? []).map(worn));
  const char = (group: string) => styleOf(ctx.style, group) * (slot.core ? 1 : 0.5);
  const rows = [
    { name: slot.name, score: n + (slot.core ? 1 : 0.5) + (own ? char(own.group) : 0) - Math.max(...[...mine].map(worn)) },
    ...others.filter((m) => needMet(m, ctx.best ?? new Map())).map((m) => ({ m, name: m.name, score: n - 1 - others.indexOf(m) + char(m.group) + (func && m.also?.length ? 2 : 0) - wornM(m) })),
    ...side.filter((m) => needMet(m, ctx.best ?? new Map())).map((m) => ({ m, name: m.name, score: (func ? n - 1 + 2 + char(m.group) : -100) - wornM(m) })),
  ].filter((x) => x.name === slot.name || (!ctx.taken?.has(x.name) && !(ctx.noStation && ["machine", "cable", "smith"].includes((x as { m?: PoolMember }).m?.group ?? ""))));
  const sorted = rows.map((x, i) => ({ ...x, i })).sort((a, b) => b.score - a.score || a.i - b.i);
  // Stufen einer Leiter, die weiter oben schon steht, brauchen keinen eigenen Platz
  const rungs = new Set<string>(), out: string[] = [];
  for (const x of sorted) {
    if (rungs.has(x.name)) continue;
    out.push(x.name);
    if (x.name !== slot.name) memberOf(slot.pool!, x.name)?.ladder?.forEach((r) => rungs.add(r));
  }
  return out;
}

const slotsOf = (b: Block): Slot[] => (b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : b.type === "contrast" ? [b.heavy, b.explosive] : []);
const namesOf = (s: Slot): string[] => [s.name, ...[s.home, s.reise].flatMap((v) => (v == null ? [] : [typeof v === "string" ? v : v.name])), ...(s.ladder ?? []), ...(s.chain ?? [])];
export const hasPools = (f: Focus): boolean => [...Object.values(f.roles), ...(f.two_day ?? [])].some((r) => r.blocks.some((b) => slotsOf(b).some((s) => s.pool)));

/** Rangliste je Pool-Stelle eines Ordens beim Start einer Phase. `start` ist der erste Tag: Was in der Phase selbst lief, zählt nicht. */
export function fillFor(f: Focus, state: Log, start: string): Record<string, string[]> {
  const base: RankCtx = { style: POOL_STYLES[f.id], goal: f.goals?.primary, worn: exposure(state, start), wornCore: exposure(state, start, HALF_CORE), best: bestReps(state) };
  const out: Record<string, string[]> = {};
  for (const r of [...Object.values(f.roles), ...(f.two_day ?? [])]) {
    const list = r.blocks.flatMap((b) => slotsOf(b).map((s, i) => ({ s, partner: b.type === "superset" && i > 0 })));
    const top = new Set<string>();
    for (const { s, partner } of list) {
      if (!s.pool) continue;
      const taken = new Set([...list.filter((x) => x.s !== s).flatMap((x) => namesOf(x.s)), ...top]);
      out[s.id] = rankPool(s, { ...base, taken, noStation: partner });
      top.add(out[s.id][0]);
    }
  }
  return out;
}

const memo = new WeakMap<Focus, WeakMap<object, Focus>>();
/** Orden mit den Ranglisten der Phase an seinen Pool-Stellen */
export function withFill(f: Focus, fill: Record<string, string[]> | undefined): Focus {
  if (!fill) return f;
  let m = memo.get(f);
  if (!m) memo.set(f, (m = new WeakMap()));
  let hit = m.get(fill);
  if (!hit) {
    const slot = (s: Slot): Slot => (s.pool && fill[s.id] ? { ...s, ranked: fill[s.id] } : s);
    const block = (b: Block): Block => (b.type === "single" ? { ...b, slot: slot(b.slot) } : b.type === "superset" ? { ...b, slots: b.slots.map(slot) } : b.type === "contrast" ? { ...b, heavy: slot(b.heavy), explosive: slot(b.explosive) } : b);
    const role = <R extends { blocks: Block[] }>(r: R): R => ({ ...r, blocks: r.blocks.map(block) });
    hit = { ...f, roles: Object.fromEntries(Object.entries(f.roles).map(([k, r]) => [k, role(r)])), ...(f.two_day ? { two_day: f.two_day.map(role) as Focus["two_day"] } : {}) };
    m.set(fill, hit);
  }
  return hit;
}

const staticMemo = new Map<string, string[]>();
/** Rangliste ohne Phase (Vorschau, Almanach): die Übung des Ordens, danach der Pool */
export function rankedOf(slot: Slot): string[] {
  if (slot.ranked) return slot.ranked;
  const k = `${slot.pool}|${slot.name}|${slot.ladder?.join() ?? ""}|${slot.chain?.join() ?? ""}`;
  let hit = staticMemo.get(k);
  if (!hit) staticMemo.set(k, (hit = rankPool(slot)));
  return hit;
}
