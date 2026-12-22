/* Messpunkt (1.53): ein Test mitten im Training statt Testwoche — frisch nach dem Warm-up oder vor dem Cool-down.
   Klappbare Karte wie jede andere (1.55): zugeklappt stehen Titel und letzter Wert, Antippen öffnet Anleitung, Timer und Eingabe.
   Speichern legt den Wert als Checkpoint ab (Stand, Schwerpunkt-Freigabe); der Mülleimer (1.67, vorher „Nicht heute“) löscht ihn nach Rückfrage
   für heute: gespeichert, fällt aus der Dauer, kommt beim Auf- und Zuklappen nicht zurück, die nächste Einheit fragt wieder. */
import { type ReactNode, useEffect, useState } from "react";
import { saveCheckpoint } from "../../engine/fitness";
import { parseClock } from "../../engine/clock";
import { bodyweightNow, TEST_BY_ID, valuesOf, vo2FromRow2k, type MessDef } from "../../engine/messpunkte";
import { TestTimer } from "../TestTimer";
import { AxisIcon, axisOfTest } from "../Axes";
import { Collapse } from "../common";
import { sessionId, type SessionCtx } from "./ctx";
import { useTrash } from "./Trash";

const num = (v: number) => String(v).replace(".", ",");
const fmtVal = (v: number, unit: string) => (unit === "mmss" ? `${Math.floor(v / 60)}:${(v % 60).toFixed(1).padStart(4, "0")}`.replace(".", ",") : `${num(v)}${unit === "cm" ? " cm" : unit === "s" ? " s" : unit === "bpm" ? " bpm" : unit === "m" ? " m" : ""}`);

export function Messpunkt({ ctx, def, noTrash, follow, setOf, free }: { ctx: SessionCtx; def: MessDef; /** Pulstest statt Bestie: dort führt „Doch die Bestie“ zurück */ noTrash?: boolean; /** Ersetzt den ersten Satz dieser Übung (1.97) */ setOf?: string; /** steht als einzelner Satz davor (1.98) */ free?: boolean; /** Anschluss im selben Element (1.70.1): z. B. ruhig weiterrudern nach dem 2000-m-Test */ follow?: { label: string; done: boolean; node: ReactNode } }) {
  const t = TEST_BY_ID[def.id];
  const [val, setVal] = useState("");
  const [open, setOpen] = useState(false);
  const trash = useTrash(() => ctx.update((st) => ({ ...st, messLater: { ...(st.messLater ?? {}), [def.id]: ctx.date } })), "Die nächste Einheit fragt wieder.");
  const saved = t ? (ctx.state.checkpoints?.[t.id] ?? []).find((r) => r.date === ctx.date) : undefined;
  // Eingetragen (1.60): Haken, nach ein paar Sekunden einklappen und ausgrauen wie eine Übungskarte
  useEffect(() => {
    if (!saved || (follow && !follow.done)) return;
    const id = setTimeout(() => setOpen(false), 3000);
    return () => clearTimeout(id);
  }, [saved?.value, follow?.done]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!t) return null;
  const prev = valuesOf(ctx.state, t.id).filter((r) => r.date < ctx.date).pop();
  const v = t.unit === "mmss" ? parseClock(val) : parseFloat(val.replace(",", "."));
  const vo2 = t.id === "t-row2k" && saved ? vo2FromRow2k(saved.value, bodyweightNow(ctx.state)) : null;
  const axis = axisOfTest(t.id);
  return (
    <Collapse className={`messpunkt${saved && (!follow || follow.done) ? " done" : ""}`} open={open} onOpenChange={setOpen}
      title={<span className="row" style={{ gap: 8, alignItems: "center" }}><span className="ex-dot" aria-hidden>{saved && (!follow || follow.done) ? "✓" : ""}</span>{axis && <AxisIcon id={axis} />}{t.name.split(/[:,]/)[0]}</span>}
      meta={(saved ? `Heute ${fmtVal(saved.value, t.unit)}` : prev ? `zuletzt ${fmtVal(prev.value, t.unit)}` : t.unit === "mmss" ? "m:ss" : t.unit) + (follow ? ` · ${follow.label}` : "")}>
      {setOf && <div className="small">{free ? <>Ein einzelner Satz vor {setOf}, das Paar danach bleibt vollständig.</> : <>Ersetzt den ersten Satz von {setOf}.</>}</div>}
      <div className="muted small">So geht's: {def.how}{t.desc ? ` ${t.desc}` : ""}</div>
      {saved ? (
        <div className="small">Heute: <strong>{fmtVal(saved.value, t.unit)}</strong>{prev ? <span className="muted"> · davor {fmtVal(prev.value, t.unit)}</span> : null}{vo2 ? <span className="muted"> · VO₂max ≈ {num(vo2)} ml/kg/min</span> : null}</div>
      ) : (
        <>
          {t.timer && <TestTimer spec={t.timer} onResult={() => undefined} />}
          <div className="row wrap">
            <input type="text" inputMode="decimal" className="test-in" placeholder={t.unit === "mmss" ? "m:ss,z" : "Wert"} value={val} onChange={(e) => setVal(e.target.value)} aria-label={`Messpunkt ${t.name}`} />
            <button className="btn small" disabled={v == null || isNaN(v)} onClick={() => { ctx.update((st) => saveCheckpoint(st, t.id, ctx.block.id, v!, val, ctx.date, sessionId(ctx.block.id, ctx.week, ctx.roleKey))); setVal(""); }}>Speichern</button>
            {!noTrash && trash.btn}
          </div>
          {trash.dialog}
        </>
      )}
      {follow?.node}
    </Collapse>
  );
}
