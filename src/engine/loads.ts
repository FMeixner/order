/* Gewichtsstufen je Equipment-Profil. Jede Steigerung landet auf einer Last, die es wirklich gibt. */
import type { Equip, EquipmentProfile } from "../types";

export const LOADABLE: Equip[] = ["barbell", "dumbbell", "kettlebell", "cable", "machine", "smith", "plate", "vest", "sandbag"];

export function isLoadable(e: Equip): boolean {
  return LOADABLE.includes(e);
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Liste der verfügbaren Lasten oder eine feste Schrittweite */
export function loadScale(p: EquipmentProfile, equip: Equip): { list: number[] } | { step: number } | null {
  if (p.stackOf && p.stackOf.equip === equip) return { list: p.stackOf.list };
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
      return list.length > 1 ? { list } : { step: 2.5 };
    }
    case "dumbbell":
      return p.dumbbells.length ? { list: [...p.dumbbells].sort((a, b) => a - b) } : p.kettlebells.length ? { list: [...p.kettlebells].sort((a, b) => a - b) } : null;
    case "kettlebell":
      return p.kettlebells.length ? { list: [...p.kettlebells].sort((a, b) => a - b) } : p.dumbbells.length ? { list: [...p.dumbbells].sort((a, b) => a - b) } : null;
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
export function parseWeightList(text: string): number[] {
  const out = new Set<number>();
  for (const partRaw of text.replace(/kg/gi, " ").split(/[;\s]+/)) {
    const part = partRaw.trim().replace(/,/g, ".");
    if (!part) continue;
    const m = part.match(/^([\d.]+)[-–]([\d.]+)(?:\/([\d.]+))?$/);
    if (m) {
      const a = parseFloat(m[1]), b = parseFloat(m[2]), s = m[3] ? parseFloat(m[3]) : 1;
      if (s > 0 && b >= a && (b - a) / s <= 400) for (let w = a; w <= b + 1e-9; w = round(w + s)) out.add(round(w));
      continue;
    }
    const v = parseFloat(part);
    if (!isNaN(v)) out.add(v);
  }
  return [...out].sort((a, b) => a - b);
}

export function formatWeightList(list: number[]): string {
  return list.map((x) => String(x).replace(".", ",")).join("; ");
}

/* ---------- Gelernte Stufen an Kabel und Maschine (1.70) ---------- */
/** Geräte mit Steckgewicht: Stufen je Maschine verschieden, deshalb gelernt statt fester Schrittweite */
export const STATION: Equip[] = ["cable", "machine"];
export const stepsKey = (profileId: string, name: string) => `${profileId}|${name}`;
type Steps = Record<string, { used: number[]; max?: number; legacy?: boolean }> | undefined;

/** Profil für eine Übung: Die Stufen kommen aus den Gewichten, die du an diesem Gerät schon benutzt hast. Dazwischen
    nichts erfinden; darunter und darüber in der Schrittweite des Orts, darüber höchstens bis zum Ende des Stacks. */
export function exProfile(p: EquipmentProfile, r: { name: string; equip: Equip }, steps: Steps): EquipmentProfile {
  if (!STATION.includes(r.equip)) return p;
  const e = steps?.[stepsKey(p.id, r.name)];
  if (!e || (!e.used.length && e.max == null)) return p;
  const step = (r.equip === "cable" ? p.cableStep : p.machineStep) || (r.equip === "cable" ? 2.5 : 5);
  const used = [...new Set(e.used.filter((x) => x > 0 && (e.max == null || x <= e.max + 1e-9)))].sort((a, b) => a - b);
  const out = new Set(used);
  const lo = used[0] ?? e.max!;
  for (let k = 1; k <= 20; k++) { const w = round(lo - k * step); if (w > 0) out.add(w); }
  const top = used[used.length - 1] ?? e.max!;
  for (let k = 1; k <= 20; k++) { const w = round(top + k * step); if (e.max != null && w >= e.max - 1e-9) break; out.add(w); }
  if (e.max != null) out.add(e.max);
  return { ...p, stackOf: { equip: r.equip, list: [...out].sort((a, b) => a - b), ...(e.max != null ? { max: e.max } : {}) } };
}

/** Benutzte Gewichte merken (nur Kabel und Maschine). `legacy`: Übernahme aus altem Verlauf, vorläufig */
export function learnSteps(steps: Steps, profileId: string, name: string, equip: Equip | null, weights: number[]): Steps {
  if (equip != null && !STATION.includes(equip)) return steps;
  const ws = weights.filter((w) => w > 0).map(round);
  if (!ws.length) return steps;
  const k = stepsKey(profileId, name);
  const cur = steps?.[k] ?? { used: [] };
  // Übernommene Werte von vor 1.70 waren aufs Raster gerundet (1.70.1): die erste echte Eingabe ersetzt sie
  if (cur.legacy) { const { legacy: _l, ...rest } = cur; return { ...(steps ?? {}), [k]: { ...rest, used: [...new Set(ws)].sort((a, b) => a - b) } }; }
  const used = [...new Set([...cur.used, ...ws])].sort((a, b) => a - b);
  if (used.length === cur.used.length) return steps;
  return { ...(steps ?? {}), [k]: { ...cur, used } };
}

/** Am Ende des Stacks: Es gibt das schwerste Gewicht, und das ist erreicht */
export const atStackEnd = (p: EquipmentProfile, equip: Equip, w: number | null | undefined) =>
  w != null && p.stackOf?.equip === equip && p.stackOf.max != null && w >= p.stackOf.max - 1e-9;
