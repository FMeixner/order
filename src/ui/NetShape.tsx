/* Wunschform des Jahres (1.63, Friedrich): im Assistenten statt der Zielauswahl. Groß, und das Netz greift überall:
   Antippen oder Ziehen irgendwo setzt die nächstliegende Achse auf diesen Abstand. Darunter − / + je Achse zum Feinstellen.
   Gestrichelt: was der Entwurf daraus macht (gleiche Skala wie im Jahr, Fläche wächst mit den Wochen). */
import { useRef } from "react";
import { AXIS_ORDER, type AxisShares } from "../engine/axes";
import type { WishShape } from "../engine/yearnet";
import type { AxisId } from "../types";
import { AXIS_META, axisColor } from "./Axes";

const S = 360, C = S / 2, R = 132, MIN = 0.12;
const ang = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / AXIS_ORDER.length;
const pt = (i: number, r: number) => [C + Math.cos(ang(i)) * r, C + Math.sin(ang(i)) * r] as const;
const clamp = (x: number) => Math.max(MIN, Math.min(1, x));
const round = (x: number) => Math.round(x * 20) / 20;

export function NetShape({ shape, onChange, plan }: { shape: WishShape; onChange: (s: WishShape) => void; plan?: AxisShares | null }) {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<number | null>(null);
  const pmax = plan ? Math.max(1e-6, ...AXIS_ORDER.map((a) => plan[a])) : 1;
  const polar = (e: React.PointerEvent) => {
    const box = svg.current!.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * S - C, y = ((e.clientY - box.top) / box.height) * S - C;
    return { x, y, d: Math.hypot(x, y) };
  };
  const nearest = (x: number, y: number) => {
    const a = Math.atan2(y, x);
    let best = 0, bd = Infinity;
    AXIS_ORDER.forEach((_, i) => { const d = Math.abs(Math.atan2(Math.sin(a - ang(i)), Math.cos(a - ang(i)))); if (d < bd) { bd = d; best = i; } });
    return best;
  };
  const setAt = (i: number, x: number, y: number) => {
    const d = Math.max(0, x * Math.cos(ang(i)) + y * Math.sin(ang(i)));
    onChange({ ...shape, [AXIS_ORDER[i]]: round(clamp(d / R)) });
  };
  const down = (e: React.PointerEvent) => {
    const { x, y, d } = polar(e);
    if (d > R + 40) return;
    const i = nearest(x, y);
    drag.current = i;
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    setAt(i, x, y);
  };
  const move = (e: React.PointerEvent) => { if (drag.current == null) return; const { x, y } = polar(e); setAt(drag.current, x, y); };
  const end = () => { drag.current = null; };
  const step = (a: AxisId, k: number) => onChange({ ...shape, [a]: round(clamp(shape[a] + k)) });
  const wish = AXIS_ORDER.map((a, i) => pt(i, shape[a] * R).join(",")).join(" ");
  const planPoly = plan ? AXIS_ORDER.map((a, i) => pt(i, Math.sqrt(plan[a] / pmax) * R).join(",")).join(" ") : null;
  return (
    <div className="stack net-shape">
      <svg ref={svg} viewBox={`0 0 ${S} ${S}`} className="net-svg big" role="img" aria-label={`Wunschform: ${AXIS_ORDER.map((a) => `${AXIS_META[a].name} ${Math.round(shape[a] * 100)} %`).join(", ")}`}
        onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
        {[0.33, 0.66, 1].map((k) => <polygon key={k} points={AXIS_ORDER.map((_, i) => pt(i, R * k).join(",")).join(" ")} className="net-grid" />)}
        {AXIS_ORDER.map((a, i) => { const [x, y] = pt(i, R); return <line key={a} x1={C} y1={C} x2={x} y2={y} className="net-grid" />; })}
        {planPoly && <polygon points={planPoly} className="net-plan" />}
        <polygon points={wish} className="net-wish fill" />
        {AXIS_ORDER.map((a, i) => { const [x, y] = pt(i, shape[a] * R); return <circle key={a} cx={x} cy={y} r={11} className="net-handle" style={{ stroke: axisColor(a) }} />; })}
        {AXIS_ORDER.map((a, i) => {
          const [x, y] = pt(i, R + 28);
          return (
            <g key={a} className="net-label">
              <svg x={x - 9} y={y - 15} width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={axisColor(a)} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d={AXIS_META[a].d} /></svg>
              <text x={x} y={y + 13} textAnchor="middle" className="net-text">{AXIS_META[a].name}</text>
            </g>
          );
        })}
      </svg>
      <div className="net-steps" role="group" aria-label="Feinstellen">
        {AXIS_ORDER.map((a) => (
          <div key={a} className="net-step">
            <button className="btn ghost small" onClick={() => step(a, -0.1)} aria-label={`${AXIS_META[a].name} weniger`} disabled={shape[a] <= MIN}>−</button>
            <span style={{ color: axisColor(a) }}>{AXIS_META[a].name}</span>
            <button className="btn ghost small" onClick={() => step(a, 0.1)} aria-label={`${AXIS_META[a].name} mehr`} disabled={shape[a] >= 1}>+</button>
          </div>
        ))}
      </div>
    </div>
  );
}
