/* Leistung (1.94, Friedrich): deine Werte gegen Normen für Geschlecht und Alter, mit Bronze/Silber/Gold.
   Werte kommen aus Messpunkten und dem Log; ohne Wert steht da, woher er kommen wird. */
import { useMemo } from "react";
import { BAND_LABEL, performanceRows } from "../engine/performance";
import { fmtDate } from "../engine/plan";
import type { AppState } from "../types";
import { AxisIcon } from "./Axes";

export function PerformanceCard({ state, today }: { state: AppState; today: string }) {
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
