/* Umsortieren per Ziehen (1.89): Griff links an jeder Übung, funktioniert mit Finger und Maus (Pointer-Events,
   kein HTML-Drag-and-Drop, das auf Touch-Geräten nicht greift). Die Reihenfolge gilt nur für diesen Tag. */
import { useRef, useState, type ReactNode } from "react";

export function DragList({ keys, render, onOrder }: { keys: string[]; render: (k: string) => ReactNode; onOrder: (keys: string[]) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState<string[] | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const order = live ?? keys;

  const start = (k: string) => (e: React.PointerEvent<HTMLSpanElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag(k);
    setLive(keys);
  };
  const move = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (!drag || !live || !box.current) return;
    const rows = [...box.current.querySelectorAll<HTMLElement>(":scope > [data-dk]")];
    const others = rows.filter((r) => r.dataset.dk !== drag);
    // Ziel: vor der ersten Zeile, deren Mitte unter dem Finger liegt
    let at = others.findIndex((r) => { const b = r.getBoundingClientRect(); return e.clientY < b.top + b.height / 2; });
    if (at < 0) at = others.length;
    const rest = live.filter((k) => k !== drag);
    const next = [...rest.slice(0, at), drag, ...rest.slice(at)];
    if (next.join("|") !== live.join("|")) setLive(next);
  };
  const end = () => {
    if (live && live.join("|") !== keys.join("|")) onOrder(live);
    setDrag(null);
    setLive(null);
  };

  return (
    <div ref={box} className="drag-list">
      {order.map((k) => (
        <div key={k} data-dk={k} className={`drag-item${drag === k ? " dragging" : ""}`}>
          <span className="drag-grip" role="button" aria-label="Ziehen zum Umsortieren" title="Ziehen zum Umsortieren"
            onPointerDown={start(k)} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>⠿</span>
          <div className="drag-body">{render(k)}</div>
        </div>
      ))}
    </div>
  );
}

/** Gespeicherte Reihenfolge anwenden: bekannte Schlüssel in ihrer Reihenfolge, neue hinten in Ordensreihenfolge */
export function applyOrder(keys: string[], saved?: string[]): string[] {
  if (!saved?.length) return keys;
  const known = saved.filter((k) => keys.includes(k));
  return [...known, ...keys.filter((k) => !known.includes(k))];
}
