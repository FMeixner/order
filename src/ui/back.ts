/* Zurück-Taste (2.1.1): Fenster und Reiter legen einen Eintrag im Browserverlauf an. „Zurück“ (Android, Wischgeste, Browser)
   schließt das oberste Fenster oder führt zu „Heute“, statt die App zu verlassen. Escape schließt das oberste Fenster. */
import { useEffect, useRef } from "react";

interface Layer { close: () => void; esc: boolean }
const stack: Layer[] = [];
let own = 0; // selbst ausgelöste Rückschritte, nicht noch einmal behandeln

if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => { if (own > 0) { own--; return; } stack.pop()?.close(); });
  window.addEventListener("keydown", (e) => { const top = stack[stack.length - 1]; if (e.key === "Escape" && top?.esc) top.close(); });
}

/** Solange `active`, fängt „Zurück“ diese Ebene ab und ruft `close` */
export function useBack(active: boolean, close: () => void, esc = false): void {
  const fn = useRef(close);
  useEffect(() => { fn.current = close; });
  useEffect(() => {
    if (!active) return;
    const layer: Layer = { close: () => fn.current(), esc };
    stack.push(layer);
    history.pushState({ order: stack.length }, "");
    return () => {
      const i = stack.indexOf(layer);
      if (i < 0) return; // über „Zurück“ geschlossen, der Eintrag ist schon weg
      stack.splice(i, 1);
      own++;
      history.back();
    };
  }, [active, esc]);
}
