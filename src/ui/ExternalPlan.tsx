/* Fremder Plan (2.8, Friedrich 27.12.2026): Plan aus einer anderen App oder von einem Trainer ins Jahr eintragen und je Einheit nur abhaken.
   Order plant die Einheiten nicht und füllt nichts auf; im Jahresnetz zählen sie mit den eingetragenen Anteilen. */
import { useState } from "react";
import { FREE_GOALS, topAxes, withOwn } from "../engine/freelance";
import { addDays, blockWeeks, fmtDate, trainingDays, weekInBlock } from "../engine/plan";
import { resizeBlock } from "../engine/stack";
import type { AppState, AxisId, ExternalPlan, PlanBlock } from "../types";
import { Field } from "./common";
import { NumInput } from "./NumInput";

export const MAX_WEEKS = 26;

export function ExternalForm({ state, update, block, today, onClose }: { state: AppState; update: (fn: (s: AppState) => AppState) => void; block: PlanBlock; today: string; onClose: () => void }) {
  const [x, setX] = useState<ExternalPlan>(block.own?.external ?? { name: "", minutes: 45, axes: {} });
  const now = blockWeeks(block), least = block.start <= today ? Math.min(now, weekInBlock(block, today)) : 1;
  const [weeks, setWeeks] = useState<number | null>(now);
  const days = trainingDays(state, block), sum = Object.values(x.axes).reduce((t, v) => t + (v ?? 0), 0);
  const w = Math.max(least, Math.min(MAX_WEEKS, Math.round(weeks ?? now)));
  const later = state.plan.some((b) => b.start > block.end);
  const ready = !!x.name.trim() && x.minutes > 0 && sum > 0 && !!weeks;
  const save = () => {
    update((s) => ({ ...s, plan: resizeBlock(s.plan, block.id, w - now, today).map((b) => (b.id === block.id
      ? withOwn(b, { units: b.own?.units ?? [], goals: topAxes(x), days, external: { ...x, name: x.name.trim() } }, s) : b)) }));
    onClose();
  };
  return (
    <div className="stack">
      <p className="muted small">Ein Plan aus einer anderen App oder von einem Trainer. Du trainierst dort und hakst hier jede Einheit ab. Order ändert und ergänzt nichts, zählt sie aber fürs Jahr.</p>
      <Field label="Name des Plans"><input type="text" value={x.name} placeholder="z. B. Functional Fitness" onChange={(e) => setX({ ...x, name: e.target.value })} /></Field>
      <div className="row two">
        <Field label="Wochen"><NumInput value={weeks} onChange={(v) => setWeeks(v ?? null)} aria-label="Wochen" /></Field>
        <Field label="Minuten je Einheit"><NumInput value={x.minutes} onChange={(v) => setX({ ...x, minutes: Math.max(0, Math.round(v ?? 0)) })} aria-label="Minuten je Einheit" /></Field>
      </div>
      <p className="muted small">{days.length} Einheiten pro Woche ({days.join(", ")}), wie unter Setup › Deine Woche. Endet am {fmtDate(addDays(block.end, 7 * (w - now)))}.{w !== now && later ? ` Alles danach rückt ${Math.abs(w - now) === 1 ? "eine Woche" : `${Math.abs(w - now)} Wochen`} ${w > now ? "nach hinten" : "nach vorn"}.` : ""}{weeks != null && weeks < least ? ` Kürzer als ${least} Wochen geht nicht mehr, sie laufen schon.` : ""}</p>
      <div className="block-label teal">Was trainiert der Plan?</div>
      <p className="muted small">In Prozent, grob reicht. Ergibt es nicht genau 100, rechnet die App um.</p>
      <div className="ext-axes">
        {FREE_GOALS.map((g) => (
          <label key={g.id} className="row between"><span>{g.name}</span>
            <NumInput value={x.axes[g.id] ?? null} onChange={(v) => { const axes: Partial<Record<AxisId, number>> = { ...x.axes }; if (v && v > 0) axes[g.id] = Math.min(100, v); else delete axes[g.id]; setX({ ...x, axes }); }} aria-label={`${g.name} in Prozent`} />
          </label>
        ))}
      </div>
      <p className="muted small">Zusammen {Math.round(sum)} %.</p>
      <div className="sticky-actions">
        <button className="btn ghost" onClick={onClose}>Abbrechen</button>
        <button className="btn primary" disabled={!ready} onClick={save}>{block.start <= today ? "Ab jetzt so trainieren" : "Speichern"}</button>
      </div>
    </div>
  );
}
