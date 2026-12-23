/* Eigene Supersets (1.59): Übungen eines Tages zu einem Superset koppeln oder aus einem lösen. Gespeichert wie
   der Übungstausch, je Orden und Tag (`focusId:rolle`), als Liste von Schritten über die Slot-Kennungen. Gilt für den
   ganzen Orden, auch in eingefrorenen Phasen und neuen Fassungen; ein Schritt, dessen Übungen es nicht mehr gibt,
   fällt still weg. Zurücksetzen löscht die Liste: dann gilt wieder die Ordensfassung. */
import type { AppState, Block, Focus, PairEdit, Slot } from "../types";

type Pairable = Extract<Block, { type: "single" | "superset" }>;
const slotsOf = (b: Block): Slot[] | null => (b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : null);
const idxOf = (blocks: Block[], id: string) => blocks.findIndex((b) => slotsOf(b)?.some((s) => s.id === id));
const asBlock = (slots: Slot[], like: Pairable): Pairable => {
  const rotation = like.rotation ? { rotation: like.rotation } : {};
  if (slots.length === 1) return { type: "single", slot: slots[0], ...rotation };
  const rest = like.type === "superset" && like.rest != null ? { rest: like.rest } : {};
  return { type: "superset", slots, ...rest, ...rotation };
};

/** Ein Schritt auf die Blöcke einer Rolle; null, wenn er nicht (mehr) passt */
export function applyPairEdit(blocks: Block[], e: PairEdit): Block[] | null {
  if (e.op === "join") {
    const i = idxOf(blocks, e.a), j = idxOf(blocks, e.b);
    if (i < 0 || j < 0) return null;
    // Schon im selben Superset (die Einheit hatte es nur getrennt gezeigt, etwa wegen der Weste): jetzt bewusst zusammen
    if (i === j) { const b = blocks[i]; if (b.type !== "superset" || b.own) return null; const out = blocks.slice(); out[i] = { ...b, own: true }; return out; }
    const A = blocks[i] as Pairable, B = blocks[j] as Pairable;
    if ((A.rotation ?? null) !== (B.rotation ?? null)) return null;
    // Beide mit gleich vielen Sätzen (2.0.4), der kleinere zieht nach
    const both = [...slotsOf(A)!, ...slotsOf(B)!], n = Math.max(...both.map((s) => s.sets ?? 3));
    const merged = { ...asBlock(both.map((s) => ((s.sets ?? 3) === n ? s : { ...s, sets: n })), A), own: true } as Pairable;
    const out = blocks.slice();
    out[i] = merged;
    out.splice(j, 1);
    return out;
  }
  const i = idxOf(blocks, e.id);
  const b = blocks[i];
  if (i < 0 || b.type !== "superset") return null;
  const slot = b.slots.find((s) => s.id === e.id)!;
  const rest = b.slots.filter((s) => s.id !== e.id);
  const out = blocks.slice();
  out.splice(i, 1, asBlock(rest, b), asBlock([slot], b));
  return out;
}

/** Alle gültigen Schritte nacheinander; ungültige werden übersprungen */
export function pairBlocks(blocks: Block[], edits: PairEdit[] | undefined): Block[] {
  let out = blocks;
  for (const e of edits ?? []) out = applyPairEdit(out, e) ?? out;
  return out;
}

export const pairKey = (focusId: string, role: string) => `${focusId}:${role}`;

const memo = new WeakMap<Focus, [AppState["pairEdits"], Focus]>();
/** Eigene Supersets auf einen Orden anwenden (nach Schwerpunkt und Warm-up-Änderungen, vor dem Stand abgeschlossener Einheiten) */
export function applyPairEdits(f: Focus, edits: AppState["pairEdits"]): Focus {
  if (!edits) return f;
  const hit = memo.get(f);
  if (hit && hit[0] === edits) return hit[1];
  let roles: Focus["roles"] | null = null;
  for (const [rk, r] of Object.entries(f.roles)) {
    const ed = edits[pairKey(f.id, rk)];
    if (!ed?.length) continue;
    const blocks = pairBlocks(r.blocks, ed);
    if (blocks === r.blocks) continue;
    roles ??= { ...f.roles };
    roles[rk] = { ...r, blocks };
  }
  const out = roles ? { ...f, roles } : f;
  memo.set(f, [edits, out]);
  return out;
}

/** Neuer Schritt für die Liste: hebt ein direktes Gegenstück auf (koppeln, dann lösen = wie vorher), statt die Liste wachsen zu lassen */
/** Zwei Karten verbinden (2.1): alle Übungen beider Karten, auch wenn eine schon ein automatisches Superset war */
export const joinCards = (list: PairEdit[] | undefined, own: string[], next: string[]): PairEdit[] =>
  [...own.slice(1), ...next].reduce((l, b) => addPairEdit(l, { op: "join", a: own[0], b }), list ?? []);

export function addPairEdit(list: PairEdit[] | undefined, e: PairEdit): PairEdit[] {
  const cur = list ?? [];
  const last = cur[cur.length - 1];
  if (e.op === "split" && last?.op === "join" && last.b === e.id) return cur.slice(0, -1);
  return [...cur, e];
}
