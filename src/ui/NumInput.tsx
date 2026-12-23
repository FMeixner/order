/* Zahlenfeld (2.1.1): nimmt Komma und Punkt, sonst nur Ziffern. Kein Minus, keine Buchstaben, Obergrenze gegen Tippfehler.
   Unter `min` gilt das Feld als leer (z. B. ein halb getipptes Geburtsjahr). */
import { useState, type InputHTMLAttributes } from "react";

type Rest = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "onBlur" | "type" | "inputMode" | "min" | "max">;
const show = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "" : String(v).replace(".", ","));

export function parseNum(text: string, { int = false, min = 0, max = 999 } = {}): number | null | undefined {
  const t = text.trim().replace(",", ".");
  if (t === "") return null;
  if (!(int ? /^\d+$/ : /^\d*\.?\d*$/).test(t)) return undefined; // ungültig: Eingabe nicht annehmen
  const v = parseFloat(t);
  return Number.isNaN(v) || v < min ? null : Math.min(v, max);
}

export function NumInput({ value, onChange, onCommit, int = false, min = 0, max = 999, onFocus, ...rest }: Rest & {
  value: number | null | undefined; onChange: (v: number | null) => void;
  /** Feld verlassen, mit dem zuletzt gültigen Wert */
  onCommit?: (v: number | null) => void; int?: boolean; min?: number; max?: number;
}) {
  const [text, setText] = useState<string | null>(null); // nur während der Eingabe
  return (
    <input {...rest} type="text" inputMode={int ? "numeric" : "decimal"} autoComplete="off" value={text ?? show(value)}
      onFocus={(e) => { setText(show(value)); onFocus?.(e); }}
      onChange={(e) => {
        const v = parseNum(e.target.value, { int, min, max });
        if (v === undefined) return;
        setText(e.target.value);
        onChange(v);
      }}
      onBlur={(e) => { const v = parseNum(e.target.value, { int, min, max }); setText(null); if (v !== undefined) onCommit?.(v); }} />
  );
}
