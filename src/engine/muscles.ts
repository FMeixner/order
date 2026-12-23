/* Welche Übung zählt für welchen Muskel (muscles.json); eigene Übungen bringen ihre Muskeln selbst mit. */
import { SWAP_GROUPS } from "../data";
import musclesJson from "../../data/modules/muscles.json";
import { ownMuscles } from "./own";

type Share = Record<string, number>;
const M = musclesJson as unknown as { muscles: string[]; groups: Record<string, Share>; exercises: Record<string, Share>; patterns: [string, Share][] };
export const MUSCLES = M.muscles;
const PATTERNS = M.patterns.map(([rx, s]) => ({ rx: new RegExp(rx, "i"), s }));

const muscleMemo = new Map<string, Share>();
export function musclesOf(name: string): Share {
  const own = ownMuscles(name);
  if (own) return own;
  let hit = muscleMemo.get(name);
  if (!hit) muscleMemo.set(name, (hit = Object.freeze({ ...findMuscles(name) }) as Share));
  return hit;
}
function findMuscles(full: string): Share {
  const name = full.replace(/ \(for Time\)$/, "");
  if (M.exercises[name]) return M.exercises[name];
  for (const [g, members] of Object.entries(SWAP_GROUPS)) if (members.includes(name) && M.groups[g]) return M.groups[g];
  return PATTERNS.find((p) => p.rx.test(name))?.s ?? {};
}
