/* Reps for Time (1.99, ab 2.2 ohne Portionen): eine Übung, eine Menge, eine Uhr. Danach fragt die Karte, wie oft abgesetzt wurde;
   daraus rechnet `rft.ts` Päckchen und Last fürs nächste Mal. Mit der Antwort klappt die Karte zu. */
import { useState } from "react";
import { PACKET_MAX, PACKET_MIN, rftKey, type Rft } from "../../engine/rft";
import type { Session } from "../../types";
import { Seg } from "../common";
import { NumInput } from "../NumInput";
import { fmt } from "../Timer";
import { BeastTimer } from "./BeastCard";
import { sessionId, type SessionCtx } from "./ctx";
import { dropToday } from "./items";

const BREAKS = [{ value: "0", label: "Gar nicht" }, { value: "1", label: "1×" }, { value: "2", label: "2×" }, { value: "3", label: "3× oder öfter" }] as const;
const SAID = ["ohne Absetzen", "1× abgesetzt", "2× abgesetzt", "3× oder öfter abgesetzt"];

export function RftCard({ rft, ctx, session, mut }: { rft: Rft; ctx: SessionCtx; session?: Session; mut: (fn: (s: Session) => Session) => void }) {
  const sid = sessionId(ctx.block.id, ctx.week, ctx.roleKey);
  const key = rftKey(rft);
  const res = session?.rft;
  const [open, setOpen] = useState(res?.breaks == null);
  const [kg, setKg] = useState<number | undefined>(res?.kg ?? rft.kg);
  const times = (ctx.state.rftTimes?.[key] ?? []).filter((x) => x.session !== sid);
  const title = `${rft.reps} ${rft.name}`;
  const store = (seconds: number, breaks?: number, load = kg) => {
    mut((s) => ({ ...s, rft: { ...rft, seconds, ...(breaks != null ? { breaks } : {}), ...(load != null ? { kg: load } : {}) }, entries: { ...s.entries, "rft": { key: "rft", slotId: "rft", name: `${rft.name} (for Time)`, prog: "reps", sets: Array.from({ length: rft.sets }, () => ({ done: true, reps: Math.round(rft.reps / rft.sets), ...(load != null ? { weight: load } : {}) })) } } }));
    ctx.update((st) => ({ ...st, rftTimes: { ...(st.rftTimes ?? {}), [key]: [...(st.rftTimes?.[key] ?? []).filter((x) => x.session !== sid), { date: ctx.date, seconds, session: sid }] } }));
  };
  if (res && !open) return (
    <button className="ex-row done" onClick={() => setOpen(true)} aria-label={`${title} erledigt, aufklappen`}>
      <span className="ex-dot" aria-hidden>✓</span>
      <span className="ex-name">{title}</span>
      <span className="ex-dose">{fmt(res.seconds)}</span>
    </button>
  );
  const run = res?.breaks != null ? res.reps / (res.breaks + 1) : null;
  return (
    <section className="card stack">
      <div className="block-label amber">Reps for Time</div>
      <h3 className="ex-title">{title}</h3>
      <div className="muted small">{rft.fixed ? "" : `Holt diese Woche offene Sätze für ${rft.muscle} auf. `}So schnell wie sauber möglich. Absetzen ist erlaubt.{rft.side ? " Beide Seiten zusammen gezählt." : ""}</div>
      {rft.kg != null && (
        <div className="kg-line">
          <NumInput className="kg-in" value={kg} onChange={(v) => { setKg(v ?? undefined); if (res) store(res.seconds, res.breaks, v ?? undefined); }} aria-label="Gewicht" />
          <span className="muted small">kg {ctx.profile.kettlebells.length ? "Kettlebell" : "Kurzhantel"}</span>
        </div>
      )}
      <BeastTimer times={times} saved={res?.seconds ?? null} steps={[]} rounds={1} watchKey={`${sid}|rft`} title={title} onSave={(sec) => store(sec, res?.breaks)} />
      {res && (
        <div className="stack tight small">
          <span>Wie oft musstest du absetzen?</span>
          <Seg value={res.breaks != null ? String(res.breaks) : ""} options={BREAKS as unknown as { value: string; label: string }[]} onChange={(v) => { store(res.seconds, Number(v)); setOpen(false); }} />
          {run != null && <span className="muted">{SAID[res.breaks!]}: {run > PACKET_MAX ? "Nächstes Mal kommt mehr Last." : run < PACKET_MIN ? "Nächstes Mal wird es leichter." : "Die Last passt."}</span>}
        </div>
      )}
      {!res && <div className="row"><button className="btn ghost small" onClick={() => ctx.update((st) => dropToday(st, sid, "rft"))}>Heute nicht</button></div>}
    </section>
  );
}
