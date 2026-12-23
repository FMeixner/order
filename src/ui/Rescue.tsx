/* Fangnetz (2.1.1): Ein Fehler in einer Ansicht legt nicht mehr die ganze App lahm, und unlesbare Daten gehen nicht verloren. */
import { Component, useEffect, useState, type ReactNode } from "react";
import { downloadText, lastSnapshot } from "../backup";
import { BROKEN_KEY, KEY, parseState, useSaveFailed } from "../store";
import type { AppState } from "../types";

const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const FILE = "order-rettung.json";

export class Rescue extends Component<{ children: ReactNode; /** nur eine Ansicht: Die Reiter bleiben bedienbar */ part?: boolean }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const raw = read(KEY);
    return (
      <section className="card stack" role="alert" style={this.props.part ? undefined : { margin: 16 }}>
        <h3>Hier ist etwas schiefgegangen</h3>
        <p className="muted small">Deine Daten sind noch da. {this.props.part ? "Die anderen Reiter funktionieren weiter." : "Lade die App neu. Kommt die Meldung wieder, sichere erst deine Daten."}</p>
        <div className="row wrap">
          <button className="btn primary" onClick={() => location.reload()}>Neu laden</button>
          {raw && <button className="btn" onClick={() => downloadText(raw, FILE)}>Daten sichern</button>}
        </div>
        <details className="muted small"><summary>Technische Meldung</summary><code>{error.message}</code></details>
      </section>
    );
  }
}

/** Der gespeicherte Stand ließ sich beim Start nicht lesen: anbieten, was noch da ist */
export function BrokenData({ replace }: { replace: (s: AppState) => void }) {
  const [raw, setRaw] = useState(() => read(BROKEN_KEY));
  const [snap, setSnap] = useState<{ date: string; raw: string }>();
  useEffect(() => { if (raw) void lastSnapshot().then(setSnap); }, [raw]);
  if (!raw) return null;
  const done = () => { try { localStorage.removeItem(BROKEN_KEY); } catch { /* egal */ } setRaw(null); };
  const restore = () => { try { replace(parseState(snap!.raw)); done(); } catch { setSnap(undefined); } };
  return (
    <section className="card stack" role="alert">
      <h3>Deine Daten ließen sich nicht lesen</h3>
      <p className="muted small">Der alte Stand ist beiseitegelegt und nicht gelöscht.{snap ? ` Es gibt eine Kopie vom ${snap.date.split("-").reverse().join(".")}.` : " Hast du eine Sicherungsdatei, spiel sie ein."}</p>
      <div className="row wrap">
        {snap && <button className="btn primary" onClick={restore}>Kopie wiederherstellen</button>}
        <button className="btn" onClick={() => downloadText(raw, FILE)}>Alten Stand als Datei sichern</button>
        <button className="btn ghost" onClick={done}>Ausblenden</button>
      </div>
    </section>
  );
}

export function SaveWarning() {
  const failed = useSaveFailed();
  if (!failed) return null;
  return <div className="note" role="alert">Änderungen werden gerade nicht gespeichert, der Browser-Speicher ist voll oder gesperrt. Sichere deine Daten unter Setup.</div>;
}
