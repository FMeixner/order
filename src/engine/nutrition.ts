/* Ernährungstipps (1.52, Friedrich): das 80/20 der Ernährung, auf zwei Ebenen.
   - Orden: Kalorienmodus (selbst gewählt) × Ausrichtung des Ordens, höchstens 10 Zeilen; seit 1.58 kuratiert je Orden (orders-Sektion überschreibt die Klasse).
   - Tag: Art des Tages (Kraft, Kondition/Bestie, leicht, Ruhetag) × Modus, höchstens 8 Zeilen.
   Zahlen mit dem Körpergewicht, sonst in g/kg. Texte in data/modules/nutrition.json. */
import nutritionJson from "../../data/modules/nutrition.json";
import type { Focus, Kcal, OrderClass, Role } from "../types";

interface Lines { title: string; lines: string[] }
const N = nutritionJson as unknown as {
  modes: Record<Kcal, Lines>; classes: Record<OrderClass, { goal: string; lines: string[] }>; sources: string;
  days: Record<DayKind, Lines>; dayMode: Record<Kcal, { train: string; rest: string }>; note: string; salt: string;
  /** Per-Orden-Kuration (1.58): überschreibt goal und Zeilen der Klasse; ohne Eintrag gilt die Klasse */
  orders?: Record<string, { goal?: string; lines: string[] }>;
  /** Sauna (1.76, Friedrich): allgemeiner Tipp je Tagesart, nichts zum Abhaken */
  sauna: Record<DayKind, string>; sauna_note: string;
};
export type DayKind = "kraft" | "kondition" | "leicht" | "ruhe";

const fmt = (x: number) => (Math.round(x * 10) / 10).toLocaleString("de-DE");
const PROTEIN: Record<Kcal, [number, number]> = { surplus: [1.6, 2.2], maintenance: [1.6, 2.0], deficit: [2.0, 2.4] };
const FAT: Record<Kcal, number> = { surplus: 0.8, maintenance: 0.8, deficit: 0.7 };

/** Trinkmenge: etwa 2 L Getränke als Grundbedarf (EFSA: 2,5 L Wasser inkl. Essen) plus 0,75 L je Trainingsstunde */
export const waterLiters = (minutes: number) => Math.round((2 + (0.75 * minutes) / 60) * 2) / 2;

function fill(line: string, mode: Kcal, kg: number | null, minutes: number): string {
  const [plo, phi] = PROTEIN[mode];
  const v: Record<string, string> = kg
    ? { p: `${Math.round(plo * kg)}–${Math.round(phi * kg)} g`, pm: `${Math.round(0.4 * kg)} g`, f: `${Math.round(FAT[mode] * kg)} g`, kg: `${fmt(kg)} kg`, gain: `${fmt(0.0025 * kg)}–${fmt(0.005 * kg)} kg` }
    : { p: `${fmt(plo)}–${fmt(phi)} g/kg`, pm: "0,4 g/kg", f: `${fmt(FAT[mode])} g/kg`, kg: "", gain: "" };
  v.water = fmt(waterLiters(minutes));
  return line.replace(/\s*\(\{gain\}\)/g, kg ? " ({gain})" : "").replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");
}

/** Name des Ansatzes: Überschuss mit Muskel/Kraft heißt Lean Bulk, Defizit mit Muskel Cut */
function approach(mode: Kcal, cls?: OrderClass): string {
  if (mode === "surplus") return cls === "muskel" || cls === "kraft" ? "Lean Bulk" : "Überschuss";
  if (mode === "deficit") return cls === "muskel" || cls === "kraft" ? "Cut, Muskeln halten" : "Defizit";
  return "Erhaltung";
}

/** Ordensebene: höchstens 10 Zeilen. Eigene Kuration des Ordens (1.58), sonst die Klasse */
export function orderTips(f: Focus, mode: Kcal, kg: number | null): Lines {
  const cls = f.class?.primary, sec = f.class?.secondary;
  const own = N.orders?.[f.id];
  const head = own?.goal ? `Ziel: ${own.goal}.` : cls ? `Ziel: ${N.classes[cls].goal}${sec && N.classes[sec] ? `, nebenbei ${N.classes[sec].goal}` : ""}.` : null;
  const lines = [
    ...(head ? [head] : []),
    ...N.modes[mode].lines.map((l) => fill(l, mode, kg, 0)),
    ...(own ? own.lines : cls ? N.classes[cls].lines : []),
    N.sources,
  ].slice(0, 10);
  return { title: `${f.name}: ${approach(mode, cls)}`, lines };
}

/** Art des Tages aus der Einheit: Bestie oder Intervall/Timer = Kondition, mindestens drei Kraftübungen = Kraft */
export function dayKind(role: Role | null | undefined): DayKind {
  if (!role || !role.blocks.length) return "ruhe";
  const slots = role.blocks.flatMap((b) => (b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : b.type === "contrast" ? [b.heavy] : []));
  if (role.blocks.some((b) => b.type === "beast") || slots.some((s) => s.kind === "interval" || s.kind === "timer")) return "kondition";
  return slots.filter((s) => (s.kind ?? "strength") === "strength").length >= 3 ? "kraft" : "leicht";
}

/** Tagesebene: höchstens 8 Zeilen */
export function dayTips(kind: DayKind, mode: Kcal, kg: number | null, minutes: number): Lines {
  const d = N.days[kind];
  const lead = kind === "ruhe" ? N.dayMode[mode].rest : kind === "leicht" ? null : N.dayMode[mode].train;
  const lines = [...(lead ? [lead] : []), ...d.lines.map((l) => fill(l, mode, kg, kind === "ruhe" ? 0 : minutes))];
  // Salz nur bei langen Einheiten (> 60 min); sonst steht es bedingt in der Trinkzeile (1.52.1)
  if (kind !== "ruhe" && kind !== "leicht" && minutes > 60) lines.push(N.salt);
  if (mode !== "maintenance" && kind !== "leicht") lines.push(N.note);
  // Sauna (1.76): immer als letzte Zeile, nach der Kürzung (Kälte nach Krafttraining bremst den Muskelaufbau; Piñero et al., 2024)
  return { title: d.title, lines: [...lines.slice(0, 8), `${N.sauna[kind]} ${N.sauna_note}`] };
}
