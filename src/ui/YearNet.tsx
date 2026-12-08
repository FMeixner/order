/* Jahresnetz (1.60): oben im Stand und klein im Jahr. Innen die trainierten Wochen, ein Ring je Orden, außen gestrichelt das
   Jahresbild. Gestaltet wird seit 1.63 nur noch in „Jahr planen“ (Wunschform statt Zielauswahl); hier nur Anzeige.
   Antippen einer Achse zeigt, was dort gewachsen ist. Keine Ampel, keine Lücke: gewachsen, wächst gerade, noch Raum. */
import { useMemo, useState } from "react";
import { AXIS_ORDER, type AxisShares } from "../engine/axes";
import { weeksLabel, yearNet } from "../engine/yearnet";
import type { AppState, AxisId } from "../types";
import { AXIS_META, axisColor } from "./Axes";

const S = 320, C = S / 2, R = 112;
const ang = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / AXIS_ORDER.length;
const pt = (i: number, r: number) => [C + Math.cos(ang(i)) * r, C + Math.sin(ang(i)) * r] as const;
/** Wurzelskala (1.61.2): Fläche statt Radius wächst mit den Wochen, so bleiben kleine Achsen neben einer großen sichtbar */
const rad = (v: number, max: number) => Math.sqrt(Math.max(0, v) / max);
const poly = (v: AxisShares, max: number) => AXIS_ORDER.map((a, i) => pt(i, Math.min(1.15, rad(v[a], max)) * R).join(",")).join(" ");
const fmt = (x: number) => String(Math.round(x * 10) / 10).replace(".", ",");

export function YearNetCard({ state, today, compact }: { state: AppState; today: string; compact?: boolean }) {
  const net = useMemo(() => yearNet(state, today), [state, today]);
  const [sel, setSel] = useState<AxisId | null>(null);
  const max = Math.max(1, ...AXIS_ORDER.map((a) => Math.max(net.plan[a], net.trained[a])));
  if (!net.planWeeks && !net.trainedWeeks) return null;

  const shown = [...net.rings].reverse();
  const wish = state.yearShape && AXIS_ORDER.every((a) => typeof state.yearShape?.[a] === "number") ? state.yearShape : null;
  const wishMax = wish ? Math.max(1e-6, ...AXIS_ORDER.map((a) => wish[a] ?? 0)) : 1;
  const wishR = (R * Math.min(1.15, rad(Math.max(...AXIS_ORDER.map((a) => net.plan[a])), max))) / wishMax;
  return (
    <section className={`card stack year-net${compact ? " compact" : ""}`}>
      {!compact && (
        <div className="row between wrap">
          <h2>Dein Jahr</h2>
          <span className="muted small">{weeksLabel(net.trainedWeeks)} trainiert · Jahresbild {fmt(net.planWeeks)}</span>
        </div>
      )}
      <svg viewBox={`0 0 ${S} ${S}`} className="net-svg" role="img"
        aria-label={`Jahresnetz: ${AXIS_ORDER.map((a) => `${AXIS_META[a].name} ${fmt(net.trained[a])} von ${fmt(net.plan[a])} Wochen`).join(", ")}`}>
        {[0.33, 0.66, 1].map((k) => <polygon key={k} points={AXIS_ORDER.map((_, i) => pt(i, R * k).join(",")).join(" ")} className="net-grid" />)}
        {AXIS_ORDER.map((a, i) => { const [x, y] = pt(i, R); return <line key={a} x1={C} y1={C} x2={x} y2={y} className="net-grid" />; })}
        {net.planWeeks > 0 && <polygon points={poly(net.plan, max)} className="net-plan" />}
        {/* 1.66: deine Wunschform aus „Jahr planen“, auf die Größe des Jahresbilds skaliert — so sieht man, wo der Plan von ihr abweicht */}
        {wish && <polygon points={AXIS_ORDER.map((a, i) => pt(i, Math.max(0, wish[a] ?? 0) * wishR).join(",")).join(" ")} className="net-wishline" />}
        {shown.map((r) => (
          <polygon key={r.blockId} points={poly(r.cum, max)} className={`net-ring${r.running ? " running" : ""}`} style={{ fill: axisColor(r.main), stroke: axisColor(r.main) }} />
        ))}
        {AXIS_ORDER.map((a, i) => {
          const [x, y] = pt(i, R + 26);
          return (
            <g key={a} className={`net-label${sel === a ? " on" : ""}`} onClick={() => setSel(sel === a ? null : a)} role="button" aria-label={AXIS_META[a].name}>
              <circle cx={x} cy={y} r={18} fill="transparent" />
              <svg x={x - 9} y={y - 15} width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={axisColor(a)} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d={AXIS_META[a].d} /></svg>
              <text x={x} y={y + 13} textAnchor="middle" className="net-text">{AXIS_META[a].name}</text>
            </g>
          );
        })}
      </svg>

      {wish && <div className="muted small net-key"><span><i className="dash" />Plan</span><span><i className="dots" />deine Form</span></div>}
      {sel && <AxisDetail a={sel} net={net} />}

      {!compact && net.rings.length > 0 && (
        <div className="net-legend">
          {net.rings.map((r, i) => (
            <span key={r.blockId}><i style={{ background: axisColor(r.main) }} />{r.name} · {weeksLabel(r.weeks - (i ? 0 : 0))}{r.running ? " · wächst gerade" : ""}</span>
          ))}
          <span><i className="dash" />Jahresbild</span>
        </div>
      )}

    </section>
  );
}

function AxisDetail({ a, net }: { a: AxisId; net: ReturnType<typeof yearNet> }) {
  const per = net.rings.map((r, i) => ({ name: r.name, w: r.cum[a] - (i ? net.rings[i - 1].cum[a] : 0), running: r.running })).filter((x) => x.w >= 0.05);
  const room = net.plan[a] - net.trained[a];
  return (
    <div className="net-detail small">
      <strong>{AXIS_META[a].name}</strong>: {weeksLabel(net.trained[a])} gewachsen{net.plan[a] > 0 ? ` · im Jahresbild ${fmt(net.plan[a])}` : ""}{room >= 0.1 ? ` · noch Raum für ${fmt(room)}` : ""}.
      {per.length > 0 && <div className="muted">{per.map((x) => `${x.name} ${fmt(x.w)}${x.running ? " (läuft)" : ""}`).join(" · ")}</div>}
    </div>
  );
}
