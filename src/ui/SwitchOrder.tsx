/* Orden mittendrin wechseln (1.99): Orden wählen, Zeitpunkt, Vorschau alt und neu, erst „Übernehmen“ ändert den Plan.
   Ein Schritt Reibung statt Sperre: ein Satz zum Grund (freiwillig) und wie oft im Jahr schon gewechselt wurde. */
import { useMemo, useState } from "react";
import { KLAMMER_BY_ID } from "../data";
import { aimsOf, gymDaysOf, klammerName, rankInKlammer, shapeDev } from "../engine/klammer";
import { blockWeeks, fmtDate, focusName, blockName } from "../engine/plan";
import { switchCount, switchOrder, switchRows, type SwitchOpts, type SwitchRow, type SwitchWhen } from "../engine/switchorder";
import { uid } from "../store";
import type { AppState, PlanBlock } from "../types";
import { Collapse, Seg } from "./common";
import { FocusPicker } from "./PlanEditor";
import { OrderMark } from "./OrderIcon";
import { Sign } from "./Signs";

export function SwitchOrder({ state, update, block, today, opts, onClose }: { state: AppState; update: (fn: (s: AppState) => AppState) => void; block: PlanBlock; today: string; opts: SwitchOpts; onClose: () => void }) {
  const [pick, setPick] = useState<string | null>(null);
  const [when, setWhen] = useState<SwitchWhen>("next");
  const [why, setWhy] = useState("");
  const top = useMemo(() => rankInKlammer(state.plan, block.id, state.user.pool, opts.steer, aimsOf(opts.aim, state.yearAims), gymDaysOf(state), shapeDev(state.yearShape), state.yearElan ? 1 : 0).filter((r) => r.f.id !== block.focusId && r.bind !== "none").slice(0, 4), [state, block, opts]);
  const next = useMemo(() => (pick ? switchOrder(state, block.id, pick, when, today, () => uid("b"), opts) : null), [state, block, pick, when, today, opts]);
  const rows = next && switchRows(state.plan, next, today);
  const n = switchCount(state, today);
  const kind = next?.find((x) => x.focusId === pick && x.pin?.focus && !state.plan.some((y) => y.id === x.id))?.klammer;
  const list = (xs: SwitchRow[]) => <div>{xs.slice(0, 8).map((r) => (
    <div key={r.start + r.focusId} className={`preview-row${r.changed ? "" : " muted"}`}>
      <span className="row" style={{ gap: 6 }}><OrderMark id={r.focusId} />{r.changed ? <strong>{focusName(r.focusId)}</strong> : focusName(r.focusId)}</span>
      <span className="mono muted small">{fmtDate(r.start)} – {fmtDate(r.end)} · {blockWeeks(r as unknown as PlanBlock)} Wo</span>
    </div>))}</div>;
  const apply = () => {
    if (!next || !pick) return;
    update((st) => ({ ...st, plan: next, orderSwitches: [...(st.orderSwitches ?? []), { date: today, from: block.focusId, to: pick, ...(why.trim() ? { why: why.trim() } : {}) }] }));
    onClose();
  };
  return (
    <div className="stack">
      <p className="muted small">{blockName(block)} endet, der neue Orden fügt sich in den laufenden Fokus ein. Vergangenes und von Hand gesetzte Orden bleiben.{n ? ` In den letzten zwölf Monaten hast du ${n === 1 ? "einmal" : `${n}-mal`} gewechselt.` : ""}</p>
      <div className="sc-alts">
        {top.map((r) => (
          <button key={r.f.id} className={`sc-alt ${pick === r.f.id ? "on" : ""}`} aria-pressed={pick === r.f.id} onClick={() => setPick(r.f.id)}>
            <span className="row"><Sign kind={`bind-${r.bind}`} /><strong>{focusName(r.f.id)}</strong></span><span className="muted small">{r.f.tagline}</span>
          </button>
        ))}
      </div>
      <Collapse title="Alle Orden" meta={pick && !top.some((r) => r.f.id === pick) ? focusName(pick) : undefined}>
        <FocusPicker load={block.load} value={pick ?? undefined} onPick={setPick} klammer={block.klammer ? KLAMMER_BY_ID[block.klammer] : undefined} />
      </Collapse>
      <div className="stack">
        <span className="field-label">Ab wann</span>
        <Seg value={when} options={[{ value: "next", label: "Nächste Woche" }, { value: "now", label: "Sofort" }]} onChange={(v) => setWhen(v as SwitchWhen)} />
        <span className="muted small">{when === "next" ? "Diese Woche läuft zu Ende, der neue Orden beginnt am Montag." : "Erledigtes bleibt, die offenen Tage dieser Woche bekommen den neuen Orden."}</span>
      </div>
      {pick && !next && <div className="note small">In diesem Fokus bleibt keine Woche mehr. Wähl den Orden in der nächsten Phase.</div>}
      {rows && (
        <div className="stack">
          <div className="field-label">Neu</div>
          {kind && kind !== block.klammer && <div className="note small">Der Fokus geht mit: {klammerName(block.klammer)} → {klammerName(kind)} bis zum Ende des Abschnitts. Was dadurch zu kurz kommt, holen spätere Phasen auf.</div>}
          {list(rows.after)}
          <Collapse title="Bisher">{list(rows.before)}</Collapse>
        </div>
      )}
      <input type="text" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Warum? (freiwillig)" aria-label="Grund für den Wechsel" />
      <div className="sticky-actions">
        <button className="btn ghost" onClick={onClose}>Abbrechen</button>
        <button className="btn primary" disabled={!next} onClick={apply}>Übernehmen</button>
      </div>
    </div>
  );
}
