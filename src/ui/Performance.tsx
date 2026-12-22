/* Leistung (1.94, Friedrich): deine Werte gegen Normen für Geschlecht und Alter, mit Bronze/Silber/Gold.
   Werte kommen aus Messpunkten und dem Log; ohne Wert steht da, woher er kommen wird. */
import { useMemo, useState } from "react";
import { BAND_LABEL, performanceRows, vo2FromPulse, type PerfRow } from "../engine/performance";
import { fmtDate } from "../engine/plan";
import type { AppState } from "../types";
import { AxisIcon } from "./Axes";

export function PerformanceCard({ state, update, today }: { state: AppState; update: (fn: (s: AppState) => AppState) => void; today: string }) {
  const { rows, missingProfile } = useMemo(() => performanceRows(state, today), [state, today]);
  return (
    <section className="card stack" aria-label="Leistung">
      <div className="row between wrap"><h2>Leistung</h2><span className="muted small">gegen Normen für dein Alter</span></div>
      {missingProfile && <div className="note small">Trag im Setup Geschlecht und Geburtsjahr ein, dann ordnet die App deine Werte ein.</div>}
      <div className="perf-list">
        {rows.map((r) => {
          const pos = r.norm ? Math.min(98, Math.max(2, r.norm.score)) : null;
          return (
            <div key={r.test} className="perf-row">
              <div className="perf-head">
                <span className="perf-name"><AxisIcon id={r.axis} size={14} /> {r.name}</span>
                <span className="mono small">{r.value ?? "–"}</span>
              </div>
              {r.norm && (
                <div className="perf-track" aria-label={`${r.norm.label}${r.band ? `, ${BAND_LABEL[r.band]}` : ""}`}>
                  <i className="perf-zone bronze" /><i className="perf-zone silber" /><i className="perf-zone gold" />
                  <b className={`perf-dot${r.norm.noScore ? " soft" : ""}`} style={{ left: `${pos}%` }} />
                </div>
              )}
              <div className="perf-meta muted small">
                {r.norm ? <span>{r.band ? <strong className={`perf-band ${r.band}`}>{BAND_LABEL[r.band]}</strong> : "Orientierung"} · {r.norm.label}</span> : <span>{r.why}</span>}
                {r.date && <span>{r.from} · {fmtDate(r.date)}</span>}
                {r.due && <span>{r.due <= today ? "Messpunkt fällig" : `nächster Messpunkt ab ${fmtDate(r.due)}`}</span>}
              </div>
              {r.test === "t-vo2max" && <PulseLine pulse={r.pulse ?? null} last={state.pulse?.[state.pulse.length - 1]} onSave={(rest, max) => update((st) => ({ ...st, pulse: [...(st.pulse ?? []).filter((x) => x.date !== today), { date: today, rest, max }] }))} />}
            </div>
          );
        })}
      </div>
      <details className="small muted"><summary>Woher die Normen kommen</summary>
        <ul>{[...new Set(rows.filter((r) => r.norm).map((r) => r.norm!.src))].map((s) => <li key={s}>{s}</li>)}</ul>
        <p>Bronze, Silber und Gold sind bei Sportabzeichen-Normen deren Stufen, bei Perzentil-Normen etwa P45, P70 und P90. VO₂max ist eine Schätzung aus 2k Rudern oder dem Cooper-Test, die Norm stammt aus Labormessungen.</p>
      </details>
    </section>
  );
}

/** VO₂max aus dem Puls (1.99): Verlauf zwischen den Tests, ohne eigene Norm */
function PulseLine({ pulse, last, onSave }: { pulse: PerfRow["pulse"]; last?: { rest: number; max: number }; onSave: (rest: number, max: number) => void }) {
  const [rest, setRest] = useState("");
  const [max, setMax] = useState(last ? String(last.max) : "");
  const r = parseInt(rest, 10), m = parseInt(max, 10);
  const v = vo2FromPulse(r, m);
  const n = (x: number) => String(x).replace(".", ",");
  return (
    <details className="small muted">
      <summary>{pulse ? <>Aus dem Puls ≈ {n(pulse.value)} ml/kg/min · {fmtDate(pulse.date)}{pulse.prev != null ? ` · davor ${n(pulse.prev)}` : ""}</> : "Verlauf aus dem Puls schätzen"}</summary>
      <div className="stack">
        <div>Ruhepuls morgens im Liegen, Maximalpuls: der höchste, den du je gemessen hast. Gut für den Verlauf, nicht als Ersatz für den Test: Der Faktor stammt von gut trainierten Männern (Uth et al., 2004).</div>
        <div className="row wrap">
          <input type="text" inputMode="numeric" className="test-in" placeholder="Ruhe" aria-label="Ruhepuls" value={rest} onChange={(e) => setRest(e.target.value)} />
          <input type="text" inputMode="numeric" className="test-in" placeholder="Max" aria-label="Maximalpuls" value={max} onChange={(e) => setMax(e.target.value)} />
          <button className="btn small" disabled={v == null} onClick={() => { onSave(r, m); setRest(""); }}>Speichern</button>
        </div>
      </div>
    </details>
  );
}
