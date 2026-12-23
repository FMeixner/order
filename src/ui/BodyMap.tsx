/* Körperkarte (2.5, Friedrich): Muskeln antippen, vorn und hinten. Einmal = stark, zweimal = etwas, dreimal = aus.
   Ohne `onChange` zeigt sie nur an (Wert 0 bis 1). Alle Muskeln stehen darunter auch als Knöpfe, für kleine Finger und Vorleseprogramme. */
import type { KeyboardEvent, ReactNode } from "react";
import { MUSCLES } from "../engine/muscles";

type Shape = [string, ReactNode];
const el = (cx: number, cy: number, rx: number, ry: number, r = 0) => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} transform={r ? `rotate(${r} ${cx} ${cy})` : undefined} />;
const FRONT: Shape[] = [
  ["Nacken", <path d="M50 25h-6l-6 9 12 2z" />], ["Schultern", el(26, 44, 8, 8.5)], ["Brust", <path d="M49 39H38q-5 5-3 13 7 6 14 3z" />],
  ["Bizeps", el(21.5, 63, 5, 10, 8)], ["Unterarme", el(16.5, 87, 4.5, 12, 6)], ["Rumpf", <path d="M49 59q-7 2-12 0l2 30q5 5 10 6z" />], ["Quadrizeps", el(40.5, 126, 7.5, 24, 2)],
];
const BACK: Shape[] = [
  ["Nacken", <path d="M50 25h-6l-9 10 15 11z" />], ["Schultern", el(26, 44, 8, 8.5)], ["Rücken", <path d="M49 49l-13-9q-4 13 0 27l13 16z" />],
  ["Trizeps", el(21.5, 63, 5, 10, 8)], ["Unterarme", el(16.5, 87, 4.5, 12, 6)], ["Gesäß", el(41.5, 97, 7.5, 9)], ["Beinbeuger", el(40.5, 130, 7, 20, 2)], ["Waden", el(39.5, 173, 5.5, 15)],
];
const OUTLINE = "M50 25h-6q-2 8-14 10-12 3-13 17-4 20-6 46l1 11h5q7-22 12-46 3 12 4 24-3 14-2 34 1 20 2 30-2 20 3 46l-3 8h11l1-44q2-30 5-52";

export const cycle = (v: number | undefined) => (v === 1 ? 0.5 : v ? 0 : 1);

export function BodyMap({ value, onChange }: { value: Record<string, number>; onChange?: (v: Record<string, number>) => void }) {
  const tap = (m: string) => { if (!onChange) return; const n = cycle(value[m]), next = { ...value }; if (n) next[m] = n; else delete next[m]; onChange(next); };
  const say = (m: string) => `${m}: ${value[m] === 1 ? "stark" : value[m] ? "etwas" : "aus"}`;
  const figure = (shapes: Shape[], label: string) => (
    <figure>
      <svg viewBox="0 0 100 216" role={onChange ? "group" : "img"} aria-label={label}>
        <g className="bm-out"><ellipse cx="50" cy="13" rx="9" ry="11" /><path d={OUTLINE} /><path d={OUTLINE} transform="matrix(-1 0 0 1 100 0)" /></g>
        {shapes.map(([m, shape]) => (
          <g key={m} className={`bm-m${value[m] ? " on" : ""}`} style={value[m] ? { fillOpacity: 0.2 + 0.8 * Math.min(1, value[m]) } : undefined}
            {...(onChange ? { role: "button", tabIndex: 0, "aria-label": say(m), onClick: () => tap(m), onKeyDown: (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(m); } } } : {})}>
            {shape}<g transform="matrix(-1 0 0 1 100 0)">{shape}</g>
          </g>
        ))}
      </svg>
      <figcaption className="muted small">{label}</figcaption>
    </figure>
  );
  return (
    <div className="stack">
      <div className={`bodymap${onChange ? " tap" : ""}`}>{figure(FRONT, "vorn")}{figure(BACK, "hinten")}</div>
      {onChange && (
        <div className="chips">
          {MUSCLES.map((m) => <button key={m} type="button" className={value[m] ? "on" : ""} aria-pressed={!!value[m]} onClick={() => tap(m)}>{m}{value[m] === 0.5 ? " (etwas)" : ""}</button>)}
        </div>
      )}
    </div>
  );
}
