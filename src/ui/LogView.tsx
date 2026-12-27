import { allRuns, isHunt } from "../engine/runs";
import { useState } from "react";
import { FOCUS_BY_ID, TESTWEEK } from "../data";
import { beastById, fmtDate, blockName } from "../engine/plan";
import type { AppState, Session } from "../types";
import { FEEDBACK_LABEL } from "../types";
import { Collapse, kg } from "./common";
import { fmt } from "./Timer";
import { RavenChronicle, ravenOn } from "./Raven";

/** Name der Einheit: Eigene und fremde Einheiten stehen nur in der abgeschlossenen Fassung */
const roleOf = (s: Session) => s.plan?.name ?? FOCUS_BY_ID[s.focusId]?.roles[s.role]?.name ?? s.role;
const orderOf = (s: Session, state: AppState) => { const b = s.plan?.own?.external ? state.plan.find((x) => x.id === s.blockId) : undefined; return b ? blockName(b) : s.plan?.own?.external ? "Fremder Plan" : FOCUS_BY_ID[s.focusId]?.name; };
function sessionText(s: Session, state: AppState): string {
  const lines = [isHunt(s) ? `## ${fmtDate(s.date)} · Freie Jagd` : `## ${fmtDate(s.date)} · ${orderOf(s, state) ?? s.focusId} · ${roleOf(s)} (Woche ${s.week})`];
  for (const e of Object.values(s.entries)) {
    const done = e.sets.filter((x) => x.done);
    if (!done.length) continue;
    const sets = done.map((x) => (x.seconds ? `${x.seconds}s` : `${x.reps ?? "?"}${x.weight != null ? `×${String(x.weight).replace(".", ",")}kg` : ""}`)).join(", ");
    lines.push(`- ${e.name}: ${sets}${e.feedback ? ` (${FEEDBACK_LABEL[e.feedback]})` : ""}`);
  }
  for (const r of allRuns(s)) if (r.seconds) lines.push(`- Bestie ${beastById(r.id)?.name}: ${fmt(r.seconds)}${r.kg != null ? ` (${String(r.kg).replace(".", ",")} kg)` : r.band ? ` (Band ${r.band})` : ""}`);
  if (s.note) lines.push(`- Notiz: ${s.note}`);
  void state;
  return lines.join("\n");
}

export function LogView({ state, today }: { state: AppState; today: string }) {
  const [copied, setCopied] = useState(false);
  const done = state.sessions.filter((s) => s.done).sort((a, b) => b.date.localeCompare(a.date));
  const allTests = TESTWEEK.cups.flatMap((c) => c.tests);
  const copy = async () => {
    const text = `# Order-Log\n\n${done.map((s) => sessionText(s, state)).join("\n\n")}\n`;
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignorieren */ }
  };
  return (
    <div className="stack">
      <div className="row between">
        <span className="muted">{done.length} abgeschlossene Einheiten</span>
        <button className="btn ghost small" onClick={copy}>{copied ? "Kopiert" : "Als Text kopieren"}</button>
      </div>
      {done.length === 0 && <div className="card muted">Noch nichts abgeschlossen.</div>}
      {ravenOn(state) && <RavenChronicle state={state} today={today} />}
      {done.slice(0, 60).map((s) => {
        const entries = Object.values(s.entries).filter((e) => e.sets.some((x) => x.done));
        return (
          <Collapse key={s.id} title={`${fmtDate(s.date)} · ${isHunt(s) ? "Freie Jagd" : roleOf(s)}`} meta={isHunt(s) ? "außerhalb des Plans" : `${orderOf(s, state) ?? ""} · W${s.week}`}>
            <ul className="slot-list">
              {entries.map((e) => (
                <li key={e.key}>
                  <strong>{e.name}</strong>: {e.sets.filter((x) => x.done).map((x) => (x.seconds ? `${x.seconds} s` : `${x.reps ?? "?"}${x.weight != null ? ` × ${kg(x.weight)}` : ""}`)).join(" · ")}
                  {e.feedback && <span className="muted"> ({FEEDBACK_LABEL[e.feedback]})</span>}
                </li>
              ))}

              {allRuns(s).filter((r) => r.seconds).map((r, i) => <li key={`bp${i}`}><strong>{beastById(r.id)?.name}</strong>: {fmt(r.seconds!)}{r.kg != null ? ` · ${kg(r.kg)}` : r.band ? ` · Band ${r.band}` : ""}</li>)}
            </ul>
            {s.note && <p className="muted small">{s.note}</p>}
          </Collapse>
        );
      })}
      {Object.keys(state.tests).length > 0 && (
        <Collapse title="Testergebnisse" meta={`${Object.keys(state.tests).length} Tests`}>
          <ul className="slot-list">
            {allTests.filter((t) => state.tests[t.id]?.length).map((t) => (
              <li key={t.id}>{t.name}: {state.tests[t.id].map((r) => `${fmtDate(r.date)} ${r.raw}${r.variant ? ` (${t.variants?.find((v) => v.id === r.variant)?.name ?? r.variant})` : ""}`).join(" · ")}</li>
            ))}
            {state.who5.filter((w) => w.score >= 0).map((w, i) => <li key={i}>WHO-5 {fmtDate(w.date)}: {w.score}</li>)}
          </ul>
        </Collapse>
      )}
    </div>
  );
}
