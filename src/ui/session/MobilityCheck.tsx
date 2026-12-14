/* Beweglichkeit messen (1.60): Back-Saver Sit-and-Reach und Back-Scratch, je Seite, seit 1.70 vor dem Cool-down. Beide Seiten
   werden gespeichert (kein „bester Wert“); beim Back-Scratch dazu, welche Hand nicht weiterkam. Daraus macht
   `mobilityState` die leise Korrektur in Warm-up und Cool-down. Wie jeder Messpunkt: der Mülleimer (1.67) löscht ihn für heute, die nächste Einheit fragt wieder. */
import { useEffect, useState } from "react";
import { saveCheckpoint } from "../../engine/fitness";
import { MOB_TESTS, mobilityLine, mobilityState } from "../../engine/mobility";
import { TEST_BY_ID } from "../../engine/messpunkte";
import { Desc } from "../common";
import type { AppState } from "../../types";
import { sessionId, type SessionCtx } from "./ctx";
import { useTrash } from "./Trash";

const num = (v: number) => `${v > 0 ? "+" : ""}${String(v).replace(".", ",")} cm`;
const parse = (s: string) => { const v = parseFloat(s.replace(",", ".")); return isNaN(v) ? null : v; };

export function MobilityCheck({ ctx }: { ctx: SessionCtx }) {
  const today = (id: string) => ctx.state.checkpoints?.[id]?.find((r) => r.date === ctx.date);
  const saved = [MOB_TESTS.srL, MOB_TESTS.srR, MOB_TESTS.bsL, MOB_TESTS.bsR].map(today);
  const done = saved.every(Boolean);
  const [open, setOpen] = useState(false);
  const [v, setV] = useState<Record<string, string>>({});
  const [lim, setLim] = useState<Record<string, "oben" | "unten">>({});
  const trash = useTrash(() => ctx.update((st) => ({ ...st, messLater: { ...(st.messLater ?? {}), [MOB_TESTS.srL]: ctx.date } })), "Die nächste Einheit fragt wieder.");
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => setOpen(false), 3000);
    return () => clearTimeout(id);
  }, [done]);
  const ok = [MOB_TESTS.srL, MOB_TESTS.srR, MOB_TESTS.bsL, MOB_TESTS.bsR].every((id) => parse(v[id] ?? "") != null);
  const save = () => ctx.update((st0) => {
    let st: AppState = st0;
    for (const id of Object.values(MOB_TESTS)) {
      st = saveCheckpoint(st, id, ctx.block.id, parse(v[id])!, v[id], ctx.date, sessionId(ctx.block.id, ctx.week, ctx.roleKey));
      const l = lim[id];
      if (l) st = { ...st, checkpoints: { ...st.checkpoints, [id]: st.checkpoints![id].map((r) => (r.date === ctx.date ? { ...r, variant: l } : r)) } };
    }
    return st;
  });
  const line = done ? mobilityLine(mobilityState(ctx.state)) : null;
  if (!open) return (
    <button className={`ex-row${done ? " done" : ""}`} onClick={() => setOpen(true)} aria-expanded={false}>
      <span className="ex-dot" aria-hidden>{done ? "✓" : ""}</span>
      <span className="ex-name">Sit-and-Reach · Back-Scratch</span>
      <span className="ex-dose">{done ? "gemessen" : "je Seite"}</span>
    </button>
  );
  const field = (id: string, label: string) => (
    <label className="mob-field">
      <span className="small">{label}</span>
      {today(id) ? <strong>{num(today(id)!.value)}</strong>
        : <input type="text" inputMode="decimal" className="test-in" placeholder="cm" value={v[id] ?? ""} onChange={(e) => setV((m) => ({ ...m, [id]: e.target.value }))} aria-label={TEST_BY_ID[id]?.name} />}
    </label>
  );
  const limit = (id: string, who: string) => !today(id) && (
    <div className="row wrap small mob-lim" role="radiogroup" aria-label={`${TEST_BY_ID[id]?.name}: welche Hand kam nicht weiter?`}>
      <span className="muted">{who}: nicht weiter kam</span>
      {(["oben", "unten"] as const).map((x) => (
        <button key={x} role="radio" aria-checked={lim[id] === x} className={`mod-chip ${lim[id] === x ? "on" : ""}`} onClick={() => setLim((m) => ({ ...m, [id]: x }))}>Hand {x}</button>
      ))}
    </div>
  );
  return (
    <div className="ex-open" onClick={(e) => { if ((e.target as HTMLElement).closest(".mob-title")) setOpen(false); }}>
      <div className="card stack mob-card">
        <div className="row" style={{ gap: 6 }}><strong className="mob-title">Sit-and-Reach</strong><Desc text={TEST_BY_ID[MOB_TESTS.srL]?.desc} /></div>
        <div className="row wrap" style={{ gap: 12 }}>{field(MOB_TESTS.srL, "Links gestreckt")}{field(MOB_TESTS.srR, "Rechts gestreckt")}</div>
        <div className="row" style={{ gap: 6 }}><strong className="mob-title">Back-Scratch</strong><Desc text={TEST_BY_ID[MOB_TESTS.bsL]?.desc} /></div>
        <div className="row wrap" style={{ gap: 12 }}>{field(MOB_TESTS.bsL, "Linke Hand oben")}{field(MOB_TESTS.bsR, "Rechte Hand oben")}</div>
        {limit(MOB_TESTS.bsL, "Linke oben")}
        {limit(MOB_TESTS.bsR, "Rechte oben")}
        {done ? <div className="small muted">{line ? `${line}. Warm-up und Cool-down halten dort länger.` : "Beide Seiten ähnlich."}</div> : (
          <div className="row wrap">
            <button className="btn small" disabled={!ok} onClick={save}>Speichern</button>
            {trash.btn}
          </div>
        )}
        {!done && trash.dialog}
      </div>
    </div>
  );
}
