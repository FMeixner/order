import type { Session, SpeedResult } from "../../types";
import { saveSpeedResult, speedHistory, speedResultComplete, type SpeedCardView } from "../../engine/speed";
import { speedDomainLabel, SPEED_PACE_LABEL } from "../../engine/speedProtocol";
import { Check, Field, Seg } from "../common";
import { CallCard } from "./CallCard";
import type { SessionCtx } from "./ctx";

const number = (n: number) => String(n).replace(".", ",");
const unitLabel = (unit: "s" | "W" | "rpm" | null) => unit === "s" ? " s" : unit === "W" ? " W" : unit === "rpm" ? " rpm" : "";

function SpeedStatus({ view, ctx, done }: { view: SpeedCardView; ctx: SessionCtx; done: boolean[] }) {
  const complete = speedResultComplete(view.result, view, done);
  const logged = ctx.state.speedRotation?.completions.some((c) => c.sessionId === view.sessionId);
  const weekLogged = ctx.state.speedRotation?.completions.some((c) => c.weekKey === view.weekKey);
  if (logged) return <p className="note small ok">Speed-Abschluss für diese Kalenderwoche gespeichert. Die nächste Woche verwendet die nächste Domäne.</p>;
  if (weekLogged) return <p className="note small">Für diese Kalenderwoche ist bereits ein Speed-Abschluss gespeichert. Diese Einheit schaltet nicht noch einmal weiter.</p>;
  if (complete) return <p className="note small">Nachweis vollständig. Beim Abschließen der Einheit wird genau dieser Wochenabschluss gespeichert.</p>;
  return null;
}

function History({ view, ctx }: { view: SpeedCardView; ctx: SessionCtx }) {
  if (!view.mode) return null;
  const list = speedHistory(ctx.state, view.domain, view.mode, view.unit ?? undefined);
  if (!list.length) return <p className="muted small">Noch kein abgeschlossener Vergleichswert in diesem Modus. Original und Fallback bleiben getrennt.</p>;
  const rows = list.slice(-3).map((r) => {
    const date = r.date.split("-").reverse().join(".");
    if (view.domain === "reactive") {
      const paces = Object.values(r.rounds ?? {}).map((x) => x.paceAfter);
      const pace = Math.max(r.startPace ?? 0, ...paces);
      return `${date}: Pace ${pace + 1}/5`;
    }
    return `${date}: ${number(r.value ?? 0)}${unitLabel(r.unit ?? null)}`;
  });
  const latest = list.at(-1)!;
  const previous = list.at(-2);
  const delta = latest.value != null && previous?.value != null ? latest.value - previous.value : null;
  return (
    <div className="muted small">
      <div>Eigener Verlauf, nur gleiche Bauform: {rows.join(" · ")}</div>
      {delta != null && <div>Veränderung zum vorherigen vergleichbaren Wert: {delta > 0 ? "+" : ""}{number(Math.round(delta * 100) / 100)}{unitLabel(latest.unit ?? null)}</div>}
    </div>
  );
}

export function SpeedCard({ view, ctx, session, mut }: { view: SpeedCardView; ctx: SessionCtx; session?: Session; mut: (fn: (s: Session) => Session) => void }) {
  const done = view.callKey ? session?.drills?.[view.callKey] ?? [] : [];
  const update = (patch: Partial<SpeedResult>) => {
    if (!view.mode) return;
    const base: SpeedResult = view.result ?? {
      sessionId: view.sessionId,
      date: ctx.date,
      weekKey: view.weekKey,
      domain: view.domain,
      mode: view.mode,
      unit: view.unit ?? undefined,
      ...(view.domain === "directionChange" ? { startSide: "rechts" as const } : {}),
    };
    ctx.update((st) => saveSpeedResult(st, { ...base, ...patch }));
  };

  if (view.domain === "reactive" && view.call) {
    const pace = view.call.speed?.pace ?? 0;
    return (
      <div className="stack tight speed-wrap">
        <div className="block-label amber">Schwerpunkt: Schnelligkeit · {speedDomainLabel(view.domain)}</div>
        <CallCard call={view.call} ctx={ctx} session={session} mut={mut} />
        <p className="muted small">Aktuelle Pace: Level {pace + 1}/5, {SPEED_PACE_LABEL[pace]}. {view.note}</p>
        <SpeedStatus view={view} ctx={ctx} done={done} />
        <History view={view} ctx={ctx} />
      </div>
    );
  }

  return (
    <section className="card stack tight speed-card" aria-label={`Speed: ${view.title}`}>
      <div className="block-label amber">Schwerpunkt: Schnelligkeit · {speedDomainLabel(view.domain)}</div>
      <h3>{view.title}</h3>
      <div className="small muted">{view.dose}{view.reduced ? " · reduzierte Tagesform" : ""}</div>
      {view.how && <p className="small">{view.how}</p>}
      <p className="note small">{view.note}</p>
      {!view.mode ? <p className="note small">Es wird kein Wert erfragt und kein Rotationsabschluss ausgelöst.</p> : (
        <>
          {view.domain === "directionChange" && (
            <Field label="Startseite für diesen Vergleichswert">
              <Seg value={view.result?.startSide ?? "rechts"} options={[{ value: "links", label: "Links" }, { value: "rechts", label: "Rechts" }]} onChange={(startSide) => update({ startSide })} />
            </Field>
          )}
          {view.unit === "W" || view.unit === "rpm" ? (
            <Field label="Messgröße am Rad">
              <Seg value={view.unit} options={[{ value: "W", label: "Peak Power (W)" }, { value: "rpm", label: "Kadenz (rpm)" }]} onChange={(unit) => update({ unit, value: undefined, clean: undefined })} />
            </Field>
          ) : null}
          <Field label={view.valueLabel} hint={view.higherBetter ? "Höher ist besser, aber nur innerhalb desselben Modus und derselben Messgröße." : "Niedriger ist besser. Handgestoppte Werte streuen; Aufbau und Messmethode konstant halten."}>
            <input aria-label={view.valueLabel} type="number" inputMode="decimal" min="0" step={view.unit === "s" ? "0.01" : "1"} value={view.result?.value ?? ""} onChange={(e) => {
              const raw = e.target.value;
              const value = raw === "" ? undefined : Number(raw);
              update({ value: value != null && Number.isFinite(value) ? value : undefined });
            }} />
          </Field>
          <Check checked={!!view.result?.clean} onChange={(clean) => update({ clean })} label="Der beste Versuch war technisch sauber; bei Tempungsverlust habe ich abgebrochen." />
        </>
      )}
      <SpeedStatus view={view} ctx={ctx} done={done} />
      <History view={view} ctx={ctx} />
    </section>
  );
}

