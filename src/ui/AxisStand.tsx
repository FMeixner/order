/* Stand nach Achsen (1.53): je Achse trainiert (letzte 4 Wochen), Plan (Orden im Jahr um heute) und Leistung
   (Log oder Messpunkt). Eine Karte statt verteilter Statistik; Details bleiben darunter. */
import { useMemo } from "react";
import type { AppState, AxisId } from "../types";
import { AXIS_ORDER, planShares, trainedShares, yearSoFar } from "../engine/axes";
import { liftStand } from "../engine/fitness";
import { starLevels } from "../engine/stars";
import { affectSummary } from "../engine/affect";
import { addDays, fmtDate } from "../engine/plan";
import { bodyweightNow, MESSPUNKTE, TEST_BY_ID, valuesOf, vo2FromRow2k } from "../engine/messpunkte";
import { AXIS_META, AxisBand, AxisIcon, AxisLegend, axisColor } from "./Axes";

const n = (v: number) => String(Math.round(v * 10) / 10).replace(".", ",");
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const last = (st: AppState, id: string) => valuesOf(st, id).pop();

function performance(st: AppState, today: string, a: AxisId): string {
  switch (a) {
    case "muskel": { const ls = liftStand(st, today, 99); return ls.length ? `${ls.filter((x) => x.change === "better").length} von ${ls.length} Übungen gesteigert` : "–"; }
    case "kraft": { const top = liftStand(st, today, 1)[0]; return top ? `${top.name} ≈ ${n(top.now)} kg` : "–"; }
    case "schnellkraft": { const w = last(st, "t-broad"), s = last(st, "t-sprint30"); return w ? `Weitsprung ${n(w.value)} cm` : s ? `30 m in ${n(s.value)} s` : "–"; }
    case "kondition": { const b = last(st, "t-burpees"); return b ? `${n(b.value)} Burpees/Min` : "–"; }
    case "ausdauer": {
      const r = last(st, "t-row2k"), v = r ? vo2FromRow2k(r.value, bodyweightNow(st)) : null;
      if (v) return `VO₂max ≈ ${n(v)}`;
      const h = last(st, "t-hr10"); if (h) return `Puls ${n(h.value)} bpm`;
      const c = last(st, "t-cooper"); return c ? `Cooper ${n(c.value)} m` : r ? `2k ${clock(r.value)}` : "–";
    }
    case "skill": { const lv = Object.values(starLevels(st)); const have = lv.reduce((t, x) => t + x, 0); return have ? `${have} Sterne` : "–"; }
    case "beweglichkeit": return "Warm-up und Cool-down halten";
    case "ruhe": { const m = affectSummary(st, today).mean4w; return m != null ? `Befinden ${m > 0 ? "+" : ""}${n(m)}` : "–"; }
  }
}

export function AxisStandCard({ state, today }: { state: AppState; today: string }) {
  const done = useMemo(() => trainedShares(state, today), [state, today]);
  const plan = useMemo(() => planShares(state.plan, today), [state.plan, today]);
  const aims = new Set((state.yearAims ?? []).map((x) => x.aim));
  const rows = AXIS_ORDER.filter((a) => (done?.[a] ?? 0) > 0 || (plan?.[a] ?? 0) > 0 || aims.has(a));
  const scale = Math.max(1, ...rows.map((a) => Math.max(done?.[a] ?? 0, plan?.[a] ?? 0)));
  return (
    <section className="card stack" aria-label="Stand nach Achsen">
      <div className="row between wrap"><h2>Achsen</h2><span className="muted small">letzte 4 Wochen</span></div>
      {!done && <div className="muted small">Noch keine Einheit in den letzten vier Wochen.</div>}
      <div>
        {rows.map((a) => {
          const d = done?.[a] ?? 0, p = plan?.[a] ?? 0;
          const gap = p - d >= 10;
          return (
            <div key={a} className="ax-row">
              <div className="row between">
                <span className="row" style={{ gap: 8 }}><AxisIcon id={a} />{AXIS_META[a].name}{aims.has(a) && <span className="muted small" title="Jahresziel">· Ziel</span>}{gap && <i className="ax-gap" title="Lücke: weniger trainiert als geplant" aria-label="Lücke" />}</span>
                <span className="muted small">{performance(state, today, a)}</span>
              </div>
              <div className="ax-track" role="img" aria-label={`${AXIS_META[a].name}: trainiert ${d} %, Plan ${p} %`}>
                <span className="done" style={{ width: `${(d / scale) * 100}%`, background: axisColor(a) }} />
                {plan && <span className="soll" style={{ left: `calc(${(p / scale) * 100}% - 1px)` }} />}
              </div>
            </div>
          );
        })}
      </div>
      <div className="ax-legend"><span><i style={{ background: "var(--muted)" }} />trainiert</span><span><i style={{ background: "var(--amber)", width: 2 }} />Plan im Jahr</span><span><i className="ax-gap" style={{ width: 8, height: 8 }} />Lücke</span></div>
    </section>
  );
}

/** Messpunkte statt Testwoche: letzter Wert und wann der nächste fällig ist */
export function MesspunkteCard({ state, today }: { state: AppState; today: string }) {
  return (
    <section className="card stack" aria-label="Messpunkte">
      <div className="row between wrap"><h2>Messpunkte</h2><span className="muted small">stecken in den Einheiten</span></div>
      <div className="mess-list">
        {MESSPUNKTE.map((d) => {
          const t = TEST_BY_ID[d.id];
          if (!t) return null;
          const l = valuesOf(state, d.id).filter((r) => r.date <= today).pop();
          const due = l ? addDays(l.date, d.every) : today;
          const val = l ? (t.unit === "mmss" ? clock(l.value) : `${n(l.value)}${t.unit === "cm" ? " cm" : t.unit === "s" ? " s" : t.unit === "bpm" ? " bpm" : ""}`) : "–";
          const vo2 = d.id === "t-row2k" && l ? vo2FromRow2k(l.value, bodyweightNow(state)) : null;
          return (
            <div key={d.id} className="mess-row">
              <span>{t.name}</span>
              <span className="mono small">{val}{vo2 ? ` · VO₂max ${n(vo2)}` : ""}</span>
              <span className="muted small">{due <= today ? "fällig" : `ab ${fmtDate(due)}`}</span>
            </div>
          );
        })}
      </div>
      <div className="muted small">Kraft, Kraftausdauer und Bestienzeiten liest die App aus dem Log. Weitsprung und Sprint kommen frisch nach dem Warm-up, Burpees, Pulstest und 2k Rudern vor dem Cool-down.</div>
    </section>
  );
}

/** Jahr: was die erledigten Einheiten bisher enthielten — auch in Fettverlust- oder Urlaubsphasen sichtbar */
export function YearSoFarCard({ state, today }: { state: AppState; today: string }) {
  const p = useMemo(() => yearSoFar(state, today), [state, today]);
  if (!p) return null;
  return (
    <section className="card stack tight" aria-label="Bisher im Jahr">
      <div className="row between"><strong>Bisher im Jahr</strong><span className="muted small">erledigte Einheiten</span></div>
      <AxisBand profile={p} tall />
      <AxisLegend profile={p} />
    </section>
  );
}
