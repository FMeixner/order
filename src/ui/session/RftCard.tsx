/* Reps for Time (1.99): offene Sätze der Woche als kurzes Ende. Die Uhr führt durch Portionen; „unsauber“ zählt für die Woche,
   aber nicht als Bestzeit. */
import type { BeastStep } from "../../engine/beaststeps";
import { rftKey, type Rft } from "../../engine/rft";
import type { Session } from "../../types";
import { Seg } from "../common";
import { fmt } from "../Timer";
import { BeastTimer } from "./BeastCard";
import { sessionId, type SessionCtx } from "./ctx";
import { dropToday } from "./items";

export function RftCard({ rft, ctx, session, mut }: { rft: Rft; ctx: SessionCtx; session?: Session; mut: (fn: (s: Session) => Session) => void }) {
  const sid = sessionId(ctx.block.id, ctx.week, ctx.roleKey);
  const key = rftKey(rft);
  const res = session?.rft;
  const times = (ctx.state.rftTimes?.[key] ?? []).filter((x) => x.session !== sid);
  const rounds = Math.ceil(rft.reps / rft.packet);
  const steps: BeastStep[] = Array.from({ length: rounds }, (_, i) => ({ text: `${i < rounds - 1 ? rft.packet : rft.reps - rft.packet * (rounds - 1)} ${rft.name}`, round: i + 1 }));
  const store = (seconds: number, clean: boolean) => {
    mut((s) => ({ ...s, rft: { ...rft, seconds, clean }, entries: { ...s.entries, "rft": { key: "rft", slotId: "rft", name: `${rft.name} (for Time)`, prog: "reps", sets: Array.from({ length: rft.sets }, () => ({ done: true, reps: Math.round(rft.reps / rft.sets) })) } } }) as Session);
    ctx.update((st) => {
      const rest = (st.rftTimes?.[key] ?? []).filter((x) => x.session !== sid);
      return { ...st, rftTimes: { ...(st.rftTimes ?? {}), [key]: clean ? [...rest, { date: ctx.date, seconds, session: sid }] : rest } };
    });
  };
  return (
    <section className="card stack">
      <div className="block-label amber">Reps for Time</div>
      <h3 className="ex-title">{rft.reps} {rft.name}</h3>
      <div className="muted small">{rft.fixed ? "Fester Abschluss dieses Tages." : `Diese Woche sind für ${rft.muscle} noch Sätze offen, das hier holt sie auf.`} Zügig, aber sauber: in Portionen zu etwa {rft.packet}, kurz absetzen, weiter.{rft.side ? " Seiten im Wechsel, beide zusammen gezählt." : ""} Wird die Technik schlecht, Pause machen.</div>
      <BeastTimer times={times} saved={res?.seconds ?? null} steps={steps} rounds={rounds} watchKey={`${sid}|rft`} title={`${rft.reps} ${rft.name}`} onSave={(sec) => store(sec, res?.clean ?? true)} />
      {res && (
        <div className="row wrap small" style={{ gap: 8, alignItems: "center" }}>
          <span className="muted">Bis zum Ende sauber?</span>
          <Seg value={res.clean ? "ja" : "nein"} options={[{ value: "ja", label: "Ja" }, { value: "nein", label: "Nein" }]} onChange={(v) => store(res.seconds, v === "ja")} />
          {!res.clean && <span className="muted">Zählt für die Woche, nicht als Bestzeit ({fmt(res.seconds)}).</span>}
        </div>
      )}
      {!res && <div className="row"><button className="btn ghost small" onClick={() => ctx.update((st) => dropToday(st, sid, "rft"))}>Heute nicht</button></div>}
    </section>
  );
}
