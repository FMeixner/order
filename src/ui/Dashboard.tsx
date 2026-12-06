/* Stand: das Dashboard. Oben die Achsen-Landkarte (1.58: sieben Achsen, Bereiche als Unterzeilen, Uhr · Test ·
   Wochen im Klapp-Detail), darunter Schwachstellen, Schwerpunkt, Abwechslung und die Waage Spezialist ↔ Allrounder,
   die Messpunkte, die Woche (Befinden und Rückblick in einer Karte, 1.57), Volumen und Verlauf. Das Jahr steht
   seit 1.57 nur im Jahr-Reiter. */
import { useMemo, useState } from "react";
import { balanceOf } from "../engine/balance";
import { mesoBalance } from "../engine/bilanz";
import { standOf } from "../engine/dashboard";
import { reviewLine, reviewWeek, weekReview } from "../engine/weekreview";
import { AFFECT_MIN, affectSummary, affectTone, affectWord } from "../engine/affect";
import { addDays, blockAt, fmtDate } from "../engine/plan";
import type { ResidualClock } from "../engine/residual";
import type { AppState } from "../types";
import { Collapse } from "./common";
import { GOAL_LABEL } from "./PlanEditor";
import { ProgressView } from "./Progress";
import { VolumeCard } from "./VolumeCard";
import { AxisStandCard, MesspunkteCard } from "./AxisStand";

export function Dashboard({ state, today, clocks }: { state: AppState; today: string; clocks: ResidualClock[] }) {
  const st = useMemo(() => standOf(state, today, clocks), [state, today, clocks]);
  const streaks = mesoBalance(state.plan).streaks;
  const bal = balanceOf(state.plan, today, addDays(today, 26 * 7 - 1));
  return (
    <div className="stack dash">
      <AxisStandCard state={state} today={today} stand={st} />

      {(st.weak.length > 0 || st.slot) && (
        <div className="note small">
          {st.weak.length > 0 && <div><strong>Schwachstellen:</strong> {st.weak.join(", ")}</div>}
          {st.slot && <div><strong>Schwerpunkt jetzt:</strong> {st.slot.name}{st.slot.purpose ? ` (${st.slot.purpose})` : ""}</div>}
        </div>
      )}
      {streaks.length > 0 && <div className="note warn small">{streaks.map((s) => `${GOAL_LABEL[s.goal]} ${s.labels.length}-mal in Folge`).join("; ")} — Abwechslung fehlt.</div>}
      {bal.score != null && (
        <div className="balance-scale" role="img" aria-label={`Nächstes halbes Jahr: ${bal.label}`}>
          <div className="balance-track"><div className="balance-marker" style={{ left: `${bal.score * 100}%` }} /></div>
          <div className="row between small muted"><span>Spezialist</span><span>{bal.label}</span><span>Allrounder</span></div>
        </div>
      )}

      <MesspunkteCard state={state} today={today} />

      <WeekCard state={state} today={today} />

      <VolumeCard state={state} today={today} />

      <Collapse title="Verlauf" meta={blockAt(state.plan, today)?.kcal === "deficit" ? "Defizit-Phase: Halten ist das Ziel." : "Gewichte und Bestzeiten"}>
        <ProgressView state={state} />
      </Collapse>
    </div>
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
