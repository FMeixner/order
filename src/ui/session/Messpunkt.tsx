/* Messpunkt (1.53): ein Test mitten im Training statt Testwoche — frisch nach dem Warm-up oder vor dem Cool-down.
   Speichern legt den Wert als Checkpoint ab (Stand, Schwerpunkt-Freigabe); „Nicht heute“ verschiebt auf die nächste Einheit. */
import { useState } from "react";
import { saveCheckpoint } from "../../engine/fitness";
import { parseClock } from "../../engine/clock";
import { bodyweightNow, TEST_BY_ID, valuesOf, vo2FromRow2k, type MessDef } from "../../engine/messpunkte";
import { TestTimer } from "../TestTimer";
import { AxisIcon, axisOfTest } from "../Axes";
import type { SessionCtx } from "./ctx";

const num = (v: number) => String(v).replace(".", ",");
const fmtVal = (v: number, unit: string) => (unit === "mmss" ? `${Math.floor(v / 60)}:${(v % 60).toFixed(1).padStart(4, "0")}`.replace(".", ",") : `${num(v)}${unit === "cm" ? " cm" : unit === "s" ? " s" : unit === "bpm" ? " bpm" : unit === "m" ? " m" : ""}`);

export function Messpunkt({ ctx, def }: { ctx: SessionCtx; def: MessDef }) {
  const t = TEST_BY_ID[def.id];
  const [val, setVal] = useState("");
  const [later, setLater] = useState(false);
  if (!t) return null;
  const saved = (ctx.state.checkpoints?.[t.id] ?? []).find((r) => r.date === ctx.date);
  if (!saved && later) return null;
  const prev = valuesOf(ctx.state, t.id).filter((r) => r.date < ctx.date).pop();
  const v = t.unit === "mmss" ? parseClock(val) : parseFloat(val.replace(",", "."));
  const vo2 = t.id === "t-row2k" && saved ? vo2FromRow2k(saved.value, bodyweightNow(ctx.state)) : null;
  const axis = axisOfTest(t.id);
  return (
    <div className="card messpunkt">
      <div className="row between">
        <div className="row" style={{ gap: 8 }}>{axis && <AxisIcon id={axis} />}<strong>Messpunkt: {t.name}</strong></div>
        {!saved && <button className="btn ghost small" onClick={() => setLater(true)}>Nicht heute</button>}
      </div>
      <div className="muted small">{def.how}</div>
      {t.desc && <details className="small"><summary className="muted">So geht's</summary><p className="muted small">{t.desc}</p></details>}
      {saved ? (
        <div className="small">Heute: <strong>{fmtVal(saved.value, t.unit)}</strong>{prev ? <span className="muted"> · davor {fmtVal(prev.value, t.unit)}</span> : null}{vo2 ? <span className="muted"> · VO₂max ≈ {num(vo2)} ml/kg/min</span> : null}</div>
      ) : (
        <>
          {t.timer && <TestTimer spec={t.timer} onResult={() => undefined} />}
          <div className="row wrap">
            <input type="text" inputMode="decimal" className="test-in" placeholder={t.unit === "mmss" ? "m:ss,z" : "Wert"} value={val} onChange={(e) => setVal(e.target.value)} aria-label={`Messpunkt ${t.name}`} />
            <button className="btn small" disabled={v == null || isNaN(v)} onClick={() => { ctx.update((st) => saveCheckpoint(st, t.id, ctx.block.id, v!, val, ctx.date)); setVal(""); }}>Speichern</button>
            {prev && <span className="muted small">zuletzt {fmtVal(prev.value, t.unit)}</span>}
          </div>
        </>
      )}
    </div>
  );
}
