/* Ansage-Drill: Runden mit zufälligen Ansagen (Sprache und große Schrift), Pausen dazwischen.
   Die Runde ist abgehakt, wenn ihre Arbeitszeit durch ist; man kann auch von Hand abhaken. */
import { useEffect, useRef, useState } from "react";
import type { Feedback, Session } from "../../types";
import { nextCue, nextGap, type CallView } from "../../engine/call";
import { answerCall, callAnswer } from "../../engine/swordstars";
import { saveSpeedRoundFeedback } from "../../engine/speed";
import { SPEED_PACE_LABEL } from "../../engine/speedProtocol";
import { Check, Collapse, Seg } from "../common";
import { keepAwake } from "../Timer";
import type { SessionCtx } from "./ctx";
import { toggleDrill } from "./Drills";

type Phase = "idle" | "work" | "rest" | "done";

/** Feste Farbe je Richtung, damit das Auge schneller ist als das Lesen */
const TONE: [RegExp, string][] = [[/^nicht/i, "call-not"], [/links/i, "call-left"], [/rechts/i, "call-right"], [/vor|stich|jab/i, "call-front"], [/zurück|ducken|abrollen/i, "call-back"]];
const toneOf = (c: string) => TONE.find(([r]) => r.test(c))?.[1] ?? "call-other";

function say(text: string) {
  try {
    const s = window.speechSynthesis;
    if (!s) return;
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "de-DE";
    u.rate = 1.15;
    s.speak(u);
  } catch { /* keine Sprachausgabe */ }
}

function RoundFeedback({ round, saved, onSave }: { round: number; saved?: { feedback: Feedback; clean: boolean; understood: boolean; paceBefore: number; paceAfter: number }; onSave: (feedback: Feedback, clean: boolean, understood: boolean) => void }) {
  const [feedback, setFeedback] = useState<Feedback>(saved?.feedback ?? "ok");
  const [clean, setClean] = useState(saved?.clean ?? false);
  const [understood, setUnderstood] = useState(saved?.understood ?? false);
  return (
    <div className="stack tight speed-round-feedback">
      <div className="small"><strong>Runde {round + 1}</strong>{saved ? ` · Pace ${saved.paceBefore + 1} → ${saved.paceAfter + 1}` : ""}</div>
      <Seg value={feedback} options={[{ value: "zuschwer", label: "Zu schwer" }, { value: "schwer", label: "Schwer" }, { value: "ok", label: "OK" }, { value: "leicht", label: "Leicht" }, { value: "sehrleicht", label: "Sehr leicht" }]} onChange={setFeedback} />
      <Check checked={clean} onChange={setClean} label="Ausführung technisch sauber; bei Tempungsverlust abgebrochen." />
      <Check checked={understood} onChange={setUnderstood} label="Jede Ansage war vollständig und verständlich." />
      <button className="btn small" onClick={() => onSave(feedback, clean, understood)}>{saved ? "Korrektur speichern" : "Runde bewerten"}</button>
      {saved && <div className="muted small">Eine Korrektur ändert die Pace nicht noch einmal.</div>}
    </div>
  );
}

export function CallCard({ call, ctx, session, mut }: { call: CallView; ctx: SessionCtx; session?: Session; mut: (fn: (s: Session) => Session) => void }) {
  const { def, rounds } = call;
  const key = `ca:${call.variant}`;
  const done = session?.drills?.[key] ?? [];
  const mode = ctx.state.callMode ?? "both";
  const [phase, setPhase] = useState<Phase>("idle");
  const [round, setRound] = useState(0);
  const [left, setLeft] = useState(0);
  const [cue, setCue] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const end = useRef(0);
  const nextAt = useRef(0);
  const last = useRef<string | null>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const doneRef = useRef(done);
  doneRef.current = done;

  const doneCount = Array.from({ length: rounds }, (_, i) => !!done[i]).filter(Boolean).length;
  const gap = call.gap ?? def.gap;
  const speedResult = call.speed ? ctx.state.speedRotation?.results?.[call.speed.sessionId] : undefined;
  const pace = call.speed ? ctx.state.speedRotation?.pace?.[call.speed.mode] ?? call.speed.pace : 0;
  const voice = (t: string) => {
    if (modeRef.current === "text") return;
    if (call.speed) {
      try { if (window.speechSynthesis?.speaking) return; } catch { /* keine Sprachausgabe */ }
    }
    say(t);
  };

  const startRound = (i: number) => {
    setRound(i);
    setPhase("work");
    end.current = Date.now() + def.work * 1000;
    nextAt.current = Date.now() + 1500;
    last.current = null;
    setCue(null);
    voice(`Runde ${i + 1}`);
  };
  const stop = () => { setPhase("idle"); setCue(null); keepAwake(false); try { window.speechSynthesis?.cancel(); } catch { /* */ } };

  useEffect(() => {
    if (phase !== "work" && phase !== "rest") return;
    const id = setInterval(() => {
      const now = Date.now();
      setLeft(Math.max(0, Math.ceil((end.current - now) / 1000)));
      if (phase === "work" && now >= nextAt.current && end.current - now > 800) {
        let speaking = false;
        if (call.speed && modeRef.current !== "text") {
          try { speaking = !!window.speechSynthesis?.speaking; } catch { speaking = false; }
        }
        if (speaking) {
          // Speed-Modus: niemals eine laufende Ansage abschneiden. Die Pace ist eine Obergrenze, keine Stoppuhr.
          nextAt.current = now + 150;
        } else {
          const c = nextCue(call.pool, last.current);
          last.current = c;
          setCue(c);
          voice(c);
          nextAt.current = now + nextGap({ ...def, gap });
        }
      }
      if (now >= end.current) {
        if (phase === "work") {
          if (!doneRef.current[round]) mut((s) => toggleDrill(s, key, round));
          if (round + 1 >= rounds) { setPhase("done"); setCue(null); voice("Geschafft"); keepAwake(false); return; }
          setPhase("rest");
          setCue(null);
          end.current = now + def.rest * 1000;
          voice("Pause");
        } else startRound(round + 1);
      }
    }, 200);
    return () => clearInterval(id);
  }, [phase, round]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => { keepAwake(false); try { window.speechSynthesis?.cancel(); } catch { /* */ } }, []);

  const begin = () => {
    keepAwake(true);
    const first = Array.from({ length: rounds }, (_, i) => i).find((i) => !done[i]) ?? 0;
    startRound(first);
    setOpen(true);
  };

  return (
    <Collapse title={def.name} meta={`${doneCount}/${rounds} Runden`} tone="amber" open={open || phase === "work" || phase === "rest"} onOpenChange={setOpen}>
      {call.replaced && <div className="muted small">Statt „{call.replaced}“: „{ctx.profile.name}“ hat kein Schwert und keinen Stock.</div>}
      <div className="muted small">{def.how}</div>
      <div className="muted small">Stufe {call.level + 1}: {call.levelName} · {rounds} × {def.work} s, {def.rest} s Pause · {call.speed ? `Pace ${pace + 1}/5: ${SPEED_PACE_LABEL[pace]}. Zufällige Ansagen mit höchstens ${gap[0].toString().replace(".", ",")}–${gap[1]} s Abstand; eine laufende Sprachausgabe wird nicht abgeschnitten.` : `Entscheiden unter Zeitdruck: Die Ansage kommt zufällig, alle ${gap[0].toString().replace(".", ",")}–${gap[1]} s.`}</div>
      <Seg value={mode} options={[{ value: "both", label: "Ton + Schrift" }, { value: "sound", label: "Nur Ton" }, { value: "text", label: "Nur Schrift" }]}
        onChange={(v) => ctx.update((st) => ({ ...st, callMode: v === "both" ? undefined : (v as "sound" | "text") }))} />
      {(phase === "work" || phase === "rest") && (
        <div className={`call-stage ${phase}`} aria-live="assertive">
          <div className="muted small">Runde {round + 1}/{rounds} · {phase === "work" ? "Arbeit" : "Pause"} · {left} s</div>
          <div className={`call-cue ${cue ? toneOf(cue) : ""}`}>{phase === "rest" ? "Pause" : mode === "sound" ? (cue ? "●" : "…") : cue ?? "Bereit"}</div>
        </div>
      )}
      {phase === "done" && <div className="note small">Alle Runden geschafft.</div>}
      {call.star && doneCount >= rounds && (
        <div className="stack tight small">
          <strong>Alle Hiebe sauber auf Ansage?</strong>
          <Seg value={callAnswer(ctx.state, call.star, ctx.date)} options={[{ value: "ja", label: "Ja" }, { value: "nein", label: "Nein" }]} onChange={(v) => ctx.update((st) => answerCall(st, call.star!, v === "ja", ctx.date))} />
          <span className="muted">{callAnswer(ctx.state, call.star, ctx.date) === "ja" ? `Mit dem Abschließen der Einheit hast du Schwert ${"★".repeat(call.star)}.` : `Letzter Nachweis für Schwert ${"★".repeat(call.star)}.`}</span>
        </div>
      )}
      <div className="row wrap">
        {phase === "work" || phase === "rest"
          ? <button className="btn small" onClick={stop}>Stopp</button>
          : <button className="btn primary small" onClick={begin} disabled={doneCount >= rounds}>{doneCount ? "Weiter" : "Start"}</button>}
        {Array.from({ length: rounds }, (_, i) => (
          <button key={i} className={`set-btn ${done[i] ? "done" : ""}`} aria-label={`Runde ${i + 1}`} aria-pressed={!!done[i]} onClick={() => mut((s) => toggleDrill(s, key, i))}>{i + 1}</button>
        ))}
      </div>
      {call.speed && doneCount > 0 && (
        <div className="stack tight speed-feedback">
          <div className="small muted">Rückmeldung je gearbeiteter Runde. „Zu schwer“ senkt die Pace; gesteigert wird nur bei sauberer Ausführung und verständlichen Ansagen.</div>
          {Array.from({ length: rounds }, (_, i) => done[i] ? (
            <RoundFeedback key={i} round={i} saved={speedResult?.rounds?.[String(i)]} onSave={(feedback, clean, understood) => ctx.update((st) => saveSpeedRoundFeedback(st, {
              sessionId: call.speed!.sessionId,
              date: ctx.date,
              weekKey: call.speed!.weekKey,
              domain: call.speed!.domain,
              mode: call.speed!.mode === "sword" ? "swordCalls" : "directionCalls",
              round: i,
              feedback,
              clean,
              understood,
            }))} />
          ) : null)}
        </div>
      )}
    </Collapse>
  );
}
