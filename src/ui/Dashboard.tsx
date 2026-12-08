/* Stand: das Dashboard (1.60). Oben der Ordensabschluss (falls frisch) und das Jahresnetz, darunter die Woche (Befinden
   und Rückblick), Volumen und Verlauf. Die Achsen mit Bereichen, Uhr und Messwerten stehen als Expertenansicht ganz unten. */
import { useMemo, useState } from "react";
import { standOf } from "../engine/dashboard";
import { reviewLine, reviewWeek, weekReview } from "../engine/weekreview";
import { AFFECT_MIN, affectSummary, affectTone, affectWord } from "../engine/affect";
import { blockAt, fmtDate } from "../engine/plan";
import { applyShape, closingOf, weeksLabel } from "../engine/yearnet";
import { mobilityLine, mobilityState } from "../engine/mobility";
import { YearNetCard } from "./YearNet";
import { AXIS_META } from "./Axes";
import type { ResidualClock } from "../engine/residual";
import type { AppState } from "../types";
import { Collapse } from "./common";
import { ProgressView } from "./Progress";
import { VolumeCard } from "./VolumeCard";
import { AxisStandCard, MesspunkteCard } from "./AxisStand";

export function Dashboard({ state, update, today, clocks }: { state: AppState; update: (fn: (s: AppState) => AppState) => void; today: string; clocks: ResidualClock[] }) {
  const st = useMemo(() => standOf(state, today, clocks), [state, today, clocks]);
  return (
    <div className="stack dash">
      <ClosingCard state={state} update={update} today={today} />

      <YearNetCard state={state} update={update} today={today} />

      <WeekCard state={state} today={today} />

      <VolumeCard state={state} today={today} />

      <ProgressView state={state} note={blockAt(state.plan, today)?.kcal === "deficit" ? "Defizit-Phase: Halten ist das Ziel." : undefined} />

      {/* Expertenansicht (1.60): Achsen mit Bereichen, Uhr und Messwerten – nur auf Wunsch */}
      <Collapse title="Details je Achse" meta="Bereiche · Messwerte">
        <AxisStandCard state={state} today={today} stand={st} />
        <MesspunkteCard state={state} today={today} />
      </Collapse>
    </div>
  );
}

/** Ordensabschluss (1.60): wo der Orden das Netz wachsen ließ, wo im Jahresbild noch Raum ist, höchstens ein Vorschlag */
function ClosingCard({ state, update, today }: { state: AppState; update: (fn: (s: AppState) => AppState) => void; today: string }) {
  const c = useMemo(() => closingOf(state, today), [state, today]);
  if (!c) return null;
  const mob = mobilityLine(mobilityState(state));
  const seen = () => update((st) => ({ ...st, closingSeen: [...(st.closingSeen ?? []), c.block.id] }));
  return (
    <section className="card stack closing">
      <h2>{c.name} abgeschlossen</h2>
      <div className="small">{weeksLabel(c.weeks)} trainiert, am meisten gewachsen in {c.grew.map((a) => AXIS_META[a].name).join(" und ")}.</div>
      {c.room && <div className="small muted">Im Jahresbild ist noch Raum bei {AXIS_META[c.room].name}.</div>}
      {mob && <div className="small muted">Beweglichkeit: {mob}. Warm-up und Cool-down halten dort länger.</div>}
      {c.swap && c.next && (
        <div className="row between wrap">
          <span className="small">Vorschlag: {c.swap.name} statt {c.nextName} nimmt mehr {AXIS_META[c.room!].name} mit.</span>
          <button className="btn small" onClick={() => update((st) => ({ ...applyShape(st, { picks: [{ blockId: c.next!.id, focusId: c.swap!.id }], result: {} as never, error: 0 }), closingSeen: [...(st.closingSeen ?? []), c.block.id] }))}>Übernehmen</button>
        </div>
      )}
      <button className="btn ghost small" onClick={seen}>{c.swap ? "So lassen" : "Gesehen"}</button>
    </section>
  );
}

const signed = (x: number) => (x > 0 ? `+${String(x).replace(".", ",")}` : String(x).replace(".", ",").replace("-", "−"));

/** Woche (1.57): Befinden (1.24) und Wochenrückblick (1.27) in einer Karte. Keine Pflicht, kein Zähler,
    beide Überschriften bleiben, der Rückblick klappt wie gehabt auf. */
function WeekCard({ state, today }: { state: AppState; today: string }) {
  const a = useMemo(() => affectSummary(state, today), [state, today]);
  const r = useMemo(() => { const t = reviewWeek(state, today); return t ? weekReview(state, t.block, t.week) : null; }, [state, today]);
  const [open, setOpen] = useState(false);
  return (
    <section className="card stack" aria-label="Befinden und letzte Woche">
      <div className="row between wrap">
        <h2>Befinden</h2>
        {a.n >= AFFECT_MIN && a.mean4w != null && <span className="aff-mean"><b>{signed(a.mean4w)}</b> {affectWord(a.mean4w)} <span className="muted small">· 4 Wochen</span></span>}
      </div>
      {a.n < AFFECT_MIN ? <div className="muted small">Noch zu wenige Einheiten mit Befinden.</div> : <>
        {a.byRole.length > 0 && (
          <div className="aff-list">
            {a.byRole.map((row) => (
              <div key={row.role} className="aff-row">
                <span className="aff-name">{row.name}</span>
                <span className="aff-dots" aria-label={`letzte Werte: ${row.values.map(signed).join(", ")}`}>{row.values.map((v, i) => <i key={i} className={affectTone(v)} title={signed(v)} />)}</span>
                <span className="aff-val">{signed(row.mean)}</span>
              </div>
            ))}
          </div>
        )}
        {a.flag && <div className="note small">{a.flag}</div>}
      </>}
      {r && (r.done || r.condensed) && (
        <button className="review-head" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="review-title"><h2>Letzte Woche</h2><span className="muted small">ab {fmtDate(r.monday)}</span></span>
          <span className="review-line">{reviewLine(r)}</span>
          <span className={`chev ${open ? "open" : ""}`} aria-hidden>›</span>
        </button>
      )}
      {r && (r.done || r.condensed) && open && (
        <div className="stack tight">
          <div className="review-list">
            {r.sessions.map((s) => (
              <div key={s.role + s.date} className="review-row">
                <span className="mono small">{s.day}</span>
                <span>{s.name}</span>
                <span className="muted small">{s.minutes != null ? `${s.minutes} Min` : ""}</span>
                <span className="mono small">{s.feeling != null ? signed(s.feeling) : ""}</span>
              </div>
            ))}
          </div>
          {r.up.length > 0 && <div className="small"><strong>Gesteigert:</strong> {r.up.join(", ")}</div>}
          {r.deficit && r.held.length > 0 && <div className="small"><strong>Gehalten:</strong> {r.held.join(", ")}</div>}
        </div>
      )}
    </section>
  );
}
