/* Teil einer Einheit (1.60, Friedrich): Warm-up, Messpunkt, Langschwert, Schwerpunkt, Training, Cool-down und Abschluss
   sehen gleich aus: eine geschriebene Zwischenüberschrift in der Farbe des Teils, daneben der Stift, wo es etwas zu
   bearbeiten gibt. Antippen der Überschrift klappt die Karten darunter auf und zu. */
import type { ReactNode } from "react";

export type PartTone = "wu" | "mess" | "sword" | "sharpen" | "train";

export function Part({ title, tone, open, onToggle, pen, meta, children }: { title: string; tone: PartTone; open: boolean; onToggle: () => void; pen?: ReactNode; meta?: ReactNode; children: ReactNode }) {
  return (
    <section className={`part part-${tone}${open ? "" : " shut"}`}>
      <div className="part-head">
        <button className="part-title" onClick={onToggle} aria-expanded={open}>
          {title}<span className={`chev ${open ? "open" : ""}`} aria-hidden>›</span>
        </button>
        {pen}
        {meta != null && <span className="part-meta">{meta}</span>}
      </div>
      {open && <div className="part-body">{children}</div>}
    </section>
  );
}

/** Stift neben der Überschrift; an = Bearbeiten-Modus */
export function Pen({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return <button className={`pen-btn ${on ? "on" : ""}`} onClick={onClick} aria-pressed={on} aria-label={label} title="Bearbeiten">✎</button>;
}
