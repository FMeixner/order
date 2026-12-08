/* Jahresnetz (1.60): oben im Stand und klein im Jahr. Innen die trainierten Wochen, ein Ring je Orden, außen gestrichelt das
   Jahresbild. „Jahr gestalten“: Ecken des Jahresbilds ziehen, die App schlägt Ordensfolgen für die offenen Phasen vor.
   Antippen einer Achse zeigt, was dort gewachsen ist. Keine Ampel, keine Lücke: gewachsen, wächst gerade, noch Raum. */
import { useMemo, useRef, useState } from "react";
import { AXIS_ORDER, type AxisShares } from "../engine/axes";
import { applyShape, suggestShapes, weeksLabel, yearNet, type ShapeSuggestion } from "../engine/yearnet";
import { FOCUS_BY_ID } from "../data";
import type { AppState, AxisId } from "../types";
import { AXIS_META, axisColor } from "./Axes";

type Update = (fn: (s: AppState) => AppState) => void;
const S = 320, C = S / 2, R = 112;
const ang = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / AXIS_ORDER.length;
const pt = (i: number, r: number) => [C + Math.cos(ang(i)) * r, C + Math.sin(ang(i)) * r] as const;
/** Wurzelskala (1.61.2): Fläche statt Radius wächst mit den Wochen, so bleiben kleine Achsen neben einer großen sichtbar */
const rad = (v: number, max: number) => Math.sqrt(Math.max(0, v) / max);
const poly = (v: AxisShares, max: number) => AXIS_ORDER.map((a, i) => pt(i, Math.min(1.15, rad(v[a], max)) * R).join(",")).join(" ");
const fmt = (x: number) => String(Math.round(x * 10) / 10).replace(".", ",");

export function YearNetCard({ state, update, today, compact }: { state: AppState; update?: Update; today: string; compact?: boolean }) {
  const net = useMemo(() => yearNet(state, today), [state, today]);
  const [sel, setSel] = useState<AxisId | null>(null);
  const [shape, setShape] = useState<AxisShares | null>(null);
  const [sugs, setSugs] = useState<ShapeSuggestion[] | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<number | null>(null);
  const max = Math.max(1, ...AXIS_ORDER.map((a) => Math.max(net.plan[a], net.trained[a], shape?.[a] ?? 0)));
  if (!net.planWeeks && !net.trainedWeeks) return null;

  const move = (e: React.PointerEvent) => {
    if (drag.current == null || !shape || !svg.current) return;
    const box = svg.current.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * S - C, y = ((e.clientY - box.top) / box.height) * S - C;
    const i = drag.current, a = AXIS_ORDER[i];
    // Abstand entlang der Achse, auf die Achse projiziert
    const d = Math.max(0, x * Math.cos(ang(i)) + y * Math.sin(ang(i)));
    setShape({ ...shape, [a]: Math.min(1.15, d / R) ** 2 * max });
    setSugs(null);
  };
  const shown = [...net.rings].reverse();
  return (
    <section className={`card stack year-net${compact ? " compact" : ""}`}>
      {!compact && (
        <div className="row between wrap">
          <h2>Dein Jahr</h2>
          <span className="muted small">{weeksLabel(net.trainedWeeks)} trainiert · Jahresbild {fmt(net.planWeeks)}</span>
        </div>
      )}
      <svg ref={svg} viewBox={`0 0 ${S} ${S}`} className="net-svg" role="img"
        aria-label={`Jahresnetz: ${AXIS_ORDER.map((a) => `${AXIS_META[a].name} ${fmt(net.trained[a])} von ${fmt(net.plan[a])} Wochen`).join(", ")}`}
        onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerLeave={() => { drag.current = null; }}>
        {[0.33, 0.66, 1].map((k) => <polygon key={k} points={AXIS_ORDER.map((_, i) => pt(i, R * k).join(",")).join(" ")} className="net-grid" />)}
        {AXIS_ORDER.map((a, i) => { const [x, y] = pt(i, R); return <line key={a} x1={C} y1={C} x2={x} y2={y} className="net-grid" />; })}
        {net.planWeeks > 0 && <polygon points={poly(net.plan, max)} className="net-plan" />}
        {shown.map((r) => (
          <polygon key={r.blockId} points={poly(r.cum, max)} className={`net-ring${r.running ? " running" : ""}`} style={{ fill: axisColor(r.main), stroke: axisColor(r.main) }} />
        ))}
        {shape && <polygon points={poly(shape, max)} className="net-wish" />}
        {shape && AXIS_ORDER.map((a, i) => { const [x, y] = pt(i, Math.max(0.14, Math.min(1.15, rad(shape[a], max))) * R); return (
          <circle key={a} cx={x} cy={y} r={9} className="net-handle" onPointerDown={(e) => { drag.current = i; (e.target as Element).setPointerCapture?.(e.pointerId); }} aria-label={`${AXIS_META[a].name} ziehen`} />
        ); })}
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

      {sel && <AxisDetail a={sel} net={net} />}

      {!compact && net.rings.length > 0 && (
        <div className="net-legend">
          {net.rings.map((r, i) => (
            <span key={r.blockId}><i style={{ background: axisColor(r.main) }} />{r.name} · {weeksLabel(r.weeks - (i ? 0 : 0))}{r.running ? " · wächst gerade" : ""}</span>
          ))}
          <span><i className="dash" />Jahresbild</span>
        </div>
      )}

      {update && !shape && <button className="btn ghost small" onClick={() => { setShape({ ...net.plan }); setSugs(null); }}>Jahr gestalten</button>}
      {update && shape && (
        <div className="stack">
          <div className="muted small">Zieh die Punkte auf die Form, die dein Jahr haben soll. Trainiertes und laufende Phasen bleiben, neu besetzt werden nur Phasen, die noch nicht begonnen haben.</div>
          <div className="row wrap">
            <button className="btn small" onClick={() => setSugs(suggestShapes(state, today, shape))}>Vorschläge</button>
            <button className="btn ghost small" onClick={() => { setShape(null); setSugs(null); }}>Fertig</button>
          </div>
          {sugs && !sugs.length && <div className="muted small">Keine offene Phase im Jahr, die neu besetzt werden könnte.</div>}
          {sugs?.map((s, k) => (
            <div key={k} className="net-sug row between wrap">
              <span className="small">{s.picks.map((p) => FOCUS_BY_ID[p.focusId]?.name ?? p.focusId).join(" → ")}<span className="muted"> · Passung {Math.round((1 - s.error) * 100)} %</span></span>
              <button className="btn small" onClick={() => { update((st) => applyShape(st, s)); setShape(null); setSugs(null); }}>Übernehmen</button>
            </div>
          ))}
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
