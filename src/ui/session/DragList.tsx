/* Umsortieren per Ziehen (1.89): Griff links an jeder Übung, funktioniert mit Finger und Maus (Pointer-Events,
   kein HTML-Drag-and-Drop, das auf Touch-Geräten nicht greift). Die Reihenfolge gilt nur für diesen Tag. */
import { useRef, useState, type ReactNode } from "react";

export function DragList({ keys, render, onOrder, edit }: { keys: string[]; render: (k: string) => ReactNode; onOrder: (keys: string[]) => void; /** Griffe nur im Bearbeiten-Modus (2.1) */ edit: boolean }) {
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
          {edit && <span className="drag-grip" role="button" aria-label="Ziehen zum Umsortieren" title="Ziehen zum Umsortieren"
            onPointerDown={start(k)} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>⠿</span>}
          <div className="drag-body">{render(k)}</div>
        </div>
      ))}
    </div>
  );
}

/** Gespeicherte Reihenfolge anwenden: Jede Karte steht da, wo eine ihrer Übungen zuletzt stand; neue hinten in Ordensreihenfolge.
    Verglichen wird je Übung (2.1): Ein gekoppeltes oder gelöstes Superset hat einen neuen Schlüssel („a+b“) und sprang sonst ans Ende. */
export function applyOrder(keys: string[], saved?: string[]): string[] {
  if (!saved?.length) return keys;
  const at = new Map<string, number>();
  saved.forEach((k, i) => { for (const id of k.split("+")) if (!at.has(id)) at.set(id, i); });
  const pos = (k: string) => Math.min(...k.split("+").map((id) => at.get(id) ?? Infinity));
  return keys.map((k, i) => ({ k, i, p: pos(k) })).sort((a, b) => (a.p === b.p ? a.i - b.i : a.p - b.p)).map((x) => x.k);
}
