/* Gewichtsstufen je Equipment-Profil. Jede Steigerung landet auf einer Last, die es wirklich gibt. */
import type { Equip, EquipmentProfile } from "../types";

export const LOADABLE: Equip[] = ["barbell", "dumbbell", "kettlebell", "cable", "machine", "smith", "plate", "vest", "sandbag"];

export function isLoadable(e: Equip): boolean {
  return LOADABLE.includes(e);
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Liste der verfügbaren Lasten oder eine feste Schrittweite */
export function loadScale(p: EquipmentProfile, equip: Equip): { list: number[] } | { step: number } | null {
  switch (equip) {
    case "barbell": {
      if (!p.barbell) return null;
      const inc = 2 * p.barbell.smallestPlate;
      const out: number[] = [];
      for (let w = p.barbell.bar; w <= 400; w = round(w + inc)) out.push(w);
      return { list: out };
    }
    case "plate": {
      // Eigene Platten am Ort (1.51.16): echte Stufen von 0 aufwärts.
      // Sonst Zusatzlast, Weste oder Gürtel austauschbar: Scheiben in Schritten der kleinsten Scheibe,
      // sonst alles, was sich umhängen lässt (Weste, Kurzhanteln, Kettlebells), zur Not 2,5-kg-Schritte
      if (p.plates?.length) return { list: [0, ...p.plates].sort((a, b) => a - b) };
      if (p.barbell) {
        const out: number[] = [];
        for (let w = 0; w <= 100; w = round(w + p.barbell.smallestPlate)) out.push(w);
        return { list: out };
      }
      const list = [...new Set([0, ...p.vest, ...p.dumbbells, ...p.kettlebells])].sort((a, b) => a - b);
      // Ehrlich zum Ort (1.84): ohne Weste, Platten oder Gewichte zum Umhängen gibt es keine Zusatzlast.
      return list.length > 1 ? { list } : null;
    }
    case "dumbbell":
      return p.dumbbells.length ? { list: [...p.dumbbells].sort((a, b) => a - b) } : p.kettlebells.length ? { list: kbWeights(p) } : null;
    case "kettlebell":
      return p.kettlebells.length ? { list: kbWeights(p) } : p.dumbbells.length ? { list: [...p.dumbbells].sort((a, b) => a - b) } : null;
    case "vest":
      return p.vest.length ? { list: [0, ...p.vest.filter((v) => v > 0)].sort((a, b) => a - b) } : { list: [0] };
    case "cable":
      return p.has.cable ? { step: p.cableStep || 2.5 } : null;
    case "smith":
      // Multipresse: eigenes Gerät (z. B. Hochschule ohne andere Maschinen); ohne Angabe da, wo Maschinen stehen
      return (p.has.smith ?? p.has.machines) ? { step: 2.5 } : null;
    case "machine":
      return p.has.machines ? { step: p.machineStep || 5 } : null;
    case "sandbag":
      return p.has.sandbag ? (p.sandbags?.length ? { list: [...p.sandbags].sort((a, b) => a - b) } : { step: 5 }) : null;
    default:
      return null;
  }
}

/** n Stufen nach oben (n negativ: nach unten) */
export function stepLoad(p: EquipmentProfile, equip: Equip, w: number, n: number): number {
  const sc = loadScale(p, equip);
  if (!sc) return w;
  if ("step" in sc) {
    // Vom Raster aus zählen (1.51.2): ein geschätztes oder umgerechnetes Gewicht neben dem Raster (Kabel 13,19 kg)
    // landet so auf der nächsten echten Stufe statt daneben (Kabel in 1,25er-Stufen: 13,19 → 13,75 statt 14,44)
    const k = w / sc.step;
    const g = n >= 0 ? Math.floor(k + 1e-6) : Math.ceil(k - 1e-6);
    return Math.max(0, round((g + n) * sc.step));
  }
  const list = sc.list;
  if (!list.length) return w;
  if (n >= 0) {
    // erste Stufe echt über w, dann n−1 weitere
    let i = list.findIndex((x) => x > w + 1e-9);
    if (i < 0) return list[list.length - 1];
    i = Math.min(list.length - 1, i + n - 1);
    return n === 0 ? snapDown(p, equip, w) : list[i];
  }
  let i = -1;
  for (let k = list.length - 1; k >= 0; k--) if (list[k] < w - 1e-9) { i = k; break; }
  if (i < 0) return list[0];
  return list[Math.max(0, i + n + 1)];
}

/** Höchste verfügbare Last ≤ w */
export function snapDown(p: EquipmentProfile, equip: Equip, w: number): number {
  const sc = loadScale(p, equip);
  if (!sc) return w;
  if ("step" in sc) return Math.max(0, round(Math.floor(w / sc.step + 1e-9) * sc.step));
  const below = sc.list.filter((x) => x <= w + 1e-9);
  return below.length ? below[below.length - 1] : sc.list[0];
}

/** Nächstliegende verfügbare Last */
export function snapNearest(p: EquipmentProfile, equip: Equip, w: number): number {
  const sc = loadScale(p, equip);
  if (!sc) return w;
  if ("step" in sc) return Math.max(0, round(Math.round(w / sc.step) * sc.step));
  return sc.list.reduce((best, x) => (Math.abs(x - w) < Math.abs(best - w) ? x : best), sc.list[0]);
}

/** Text wie "2; 4; 6-20/2; 22,5" in eine Liste umwandeln.
    Trenner: Semikolon oder Leerzeichen. Dezimalkomma erlaubt. Bereich: von-bis/Schritt. */
/** Kettlebell-Gewichte ohne Doppel (1.91): ein Paar zählt als eine Gewichtsstufe */
export function kbWeights(p: Pick<EquipmentProfile, "kettlebells">): number[] {
  return [...new Set(p.kettlebells)].sort((a, b) => a - b);
}

/** Ort aus Sicht einer Übung (2.0): Double-KB-Übungen kennen nur Gewichte, die es doppelt gibt */
export function pairProfile<T extends Pick<EquipmentProfile, "kettlebells">>(p: T, needsPair: boolean): T {
  const pairs = needsPair ? kbPairs(p) : [];
  return pairs.length ? { ...p, kettlebells: pairs } : p;
}

/** Kettlebell-Paare (1.91, Friedrich): ein Gewicht, das zweimal in der Liste steht, ist ein Paar (16; 16; 24 → 16) */
export function kbPairs(p: Pick<EquipmentProfile, "kettlebells">): number[] {
  return kbWeights(p).filter((w) => p.kettlebells.filter((x) => x === w).length >= 2);
}

/** Gewichtsliste lesen. `pairs`: ein Gewicht darf zweimal vorkommen (Kettlebell-Paare), öfter zählt nicht. */
export function parseWeightList(text: string, pairs = false): number[] {
  if (pairs) {
    const all: number[] = [];
    for (const partRaw of text.replace(/kg/gi, " ").split(/[;\s]+/)) {
      const got = parseWeightList(partRaw);
      for (const w of got) if (all.filter((x) => x === w).length < 2) all.push(w);
    }
    return all.sort((a, b) => a - b);
  }
  const out = new Set<number>();
  for (const partRaw of text.replace(/kg/gi, " ").split(/[;\s]+/)) {
    const part = partRaw.trim().replace(/,/g, ".");
    if (!part) continue;
    const m = part.match(/^([\d.]+)[-–]([\d.]+)(?:\/([\d.]+))?$/);
    if (m) {
      const a = parseFloat(m[1]), b = parseFloat(m[2]), s = m[3] ? parseFloat(m[3]) : 1;
      if (s > 0 && a > 0 && b <= 500 && b >= a && (b - a) / s <= 400) for (let w = a; w <= b + 1e-9; w = round(w + s)) out.add(round(w));
      continue;
    }
    const v = parseFloat(part);
    if (v > 0 && v <= 500) out.add(v);
  }
  return [...out].sort((a, b) => a - b);
}

export function formatWeightList(list: number[]): string {
  return list.map((x) => String(x).replace(".", ",")).join("; ");
}
