/* Eigene Übungen und Sporttermine (2.5, Freelancer): Was nicht im Katalog steht, trägt man selbst ein, mit Gerät und Muskeln.
   Gespeichert in `AppState.ownExercises`; hier in den Katalog eingehängt, damit Karte, Volumen und Achsen sie kennen.
   Der Katalog gewinnt: Eine eigene Übung kann keine vorhandene überschreiben.
   Kein Import aus data.ts: Der Speicher (store.ts) lädt dieses Modul und bleibt frei von den Inhalten. */
import type { AxisId, Exercise, OwnExercise } from "../types";

const OWN = new Map<string, OwnExercise>();
export const ownMuscles = (name: string): Record<string, number> | undefined => OWN.get(name)?.muscles;
export const isOwnExercise = (name: string) => OWN.has(name);
/** Ausdauer und Kondition eines Sporttermins nach Anstrengung (Setzung) */
export const SPORT_AXES: Record<1 | 2 | 3, Partial<Record<AxisId, number>>> = { 1: { ausdauer: 1 }, 2: { ausdauer: 0.7, kondition: 0.3 }, 3: { ausdauer: 0.4, kondition: 0.6 } };

let catalog: Record<string, Exercise> | null = null;
const hang = (name: string, x: OwnExercise) => { catalog![name] = { equip: x.sport ? "none" : x.equip, ...(x.sport ? { axes: SPORT_AXES[x.sport] } : {}) } as Exercise; };
/** data.ts meldet den Katalog an; was schon eingetragen war, kommt dann hinein */
export function bindCatalog(c: Record<string, Exercise>): void {
  for (const n of [...OWN.keys()]) if (c[n]) OWN.delete(n);
  catalog = c;
  for (const [n, x] of OWN) hang(n, x);
}
export function registerOwn(list: Record<string, OwnExercise> | undefined): void {
  for (const [name, x] of Object.entries(list ?? {})) {
    if (!x?.muscles || (catalog?.[name] && !OWN.has(name))) continue;
    OWN.set(name, x);
    if (catalog) hang(name, x);
  }
}
