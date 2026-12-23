/* Lernweg einer Langhantel-Übung (2.3, Friedrich 23.12.2026; Olympian: Reißen und Umsetzen).
   Ein Slot nennt in `stages` seine Stufen von leicht nach schwer. Die nächste Stufe kommt frühestens ab ihrer Woche (`from`) und erst,
   wenn die jetzige an zwei Einheiten gelaufen ist und zuletzt nicht schwer war. Was früher schon lief, bleibt: Ein zweiter Durchgang
   beginnt auf der höchsten geschafften Stufe. Innerhalb einer Woche springt nichts um. Gewichte führt die App je Übung. */
import type { AppState, Block, Focus, PlanBlock, Slot } from "../types";
import { addDays, mondayOf } from "./plan";

const READY = 2;
export function stageIndex(state: AppState, b: PlanBlock, week: number, slot: Slot): number {
  const st = slot.stages ?? [], monday = addDays(mondayOf(b.start), 7 * (week - 1));
  const runs = st.map((x) => state.sessions.filter((s) => s.done && s.date < monday).sort((p, q) => p.date.localeCompare(q.date))
    .flatMap((s) => Object.values(s.entries)).filter((e) => e.name === x.name && e.sets.some((q) => q.done)));
  let i = Math.max(0, ...runs.map((r, k) => (r.length ? k : 0)));
  const hard = (k: number) => ["schwer", "zuschwer"].includes(runs[k][runs[k].length - 1]?.feedback ?? "");
  if (i > 0 && runs[i].length && runs[i][runs[i].length - 1].feedback === "zuschwer") return i - 1;
  if (i + 1 < st.length && week >= (st[i + 1].from ?? 1) && runs[i].length >= READY && !hard(i)) i++;
  return i;
}

function staged(state: AppState, b: PlanBlock, week: number, s: Slot): Slot {
  if (!s.stages?.length) return s;
  const i = stageIndex(state, b, week, s), { from: _from, note, ...x } = s.stages[i];
  const { stages: _s, ...rest } = s;
  return { ...rest, ...x, note: `Lernweg, Stufe ${i + 1} von ${s.stages.length}.${note ? ` ${note}` : ""}` };
}

export function stageShape(state: AppState, b: PlanBlock, week: number, f: Focus): Focus {
  const has = (x: Block) => (x.type === "single" && x.slot.stages) || (x.type === "superset" && x.slots.some((s) => s.stages));
  let roles: Focus["roles"] | null = null;
  for (const [rk, r] of Object.entries(f.roles)) if (r.blocks.some(has)) (roles ??= { ...f.roles })[rk] = { ...r, blocks: r.blocks.map((x): Block =>
    x.type === "single" ? { ...x, slot: staged(state, b, week, x.slot) } : x.type === "superset" ? { ...x, slots: x.slots.map((s) => staged(state, b, week, s)) } : x) };
  return roles ? { ...f, roles } : f;
}
