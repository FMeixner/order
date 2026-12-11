/* Satzkarte einer Übung: Dosis, Sätze, Rückmeldung, Tausch. */
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { TrashAsk, TrashBtn } from "./Trash";
import { EXERCISES } from "../../data";
import { type EquipmentProfile, type Feedback, FEEDBACK_LABEL, type Finish, type Session, type SessionEntry, type SetEntry, type SlotState } from "../../types";
import { atStackEnd, exProfile, isLoadable, snapDown, snapNearest, STATION, stepsKey } from "../../engine/loads";
import { daysBetween } from "../../engine/plan";
import { advance, backoffLoad, STACK_REPS, capStage, evenUp, pauseCut, repStep, EMPTY_STATE, estimateEnv, packetStage, pullCapacity, sharedState, suggest, trendOf, type Suggestion } from "../../engine/progression";
import { parseReps, type Resolved, swapKey, swapOptions } from "../../engine/resolve";
import { WARM_REST, warmupSets } from "../../engine/warmup";
import { fmt, useTimer } from "../Timer";
import { Desc, kg, Modal, Seg } from "../common";
import { boostOf, type SessionCtx, skillSet } from "./ctx";

/** Übungen mit Aufwärmsätzen in dieser Einheit (Schlüssel → Anzahl) */
export const WarmCtx = createContext<Map<string, number>>(new Map());

const FB: Feedback[] = ["zuschwer", "schwer", "ok", "leicht", "sehrleicht"];


/** Tausch speichern (je Stelle und Ort) */
function setSwap(ctx: SessionCtx, r: Resolved, name: string | null) {
  const key = swapKey(r.slotId, ctx.profile.id);
  ctx.update((st) => {
    const sw = { ...(st.swaps ?? {}) };
    // Geführt und das freie Original gewählt: ausdrücklich merken, sonst käme wieder die Maschine (1.50)
    if (name == null || (name === r.original && !r.guided)) delete sw[key]; else sw[key] = name;
    return { ...st, swaps: sw };
  });
}

/** Ende des Stacks an diesem Gerät festhalten oder aufheben (1.70) */
function StackDialog({ r, ctx, w, onClose }: { r: Resolved; ctx: SessionCtx; w: number | null; onClose: () => void }) {
  const k = stepsKey(ctx.profile.id, r.name);
  const cur = ctx.state.loadSteps?.[k];
  const save = (max: number | undefined) => {
    ctx.update((st) => {
      const all = { ...(st.loadSteps ?? {}) };
      const { max: _m, ...prev } = all[k] ?? { used: [] };
      const e = { ...prev, ...(max != null ? { max } : {}) };
      if (!e.used.length && max == null) delete all[k]; else all[k] = e;
      return { ...st, loadSteps: all };
    });
    onClose();
  };
  return (
    <Modal title="Ende des Stacks" onClose={onClose}>
      <div className="stack">
        {cur?.max != null
          ? <p className="small">Schwerstes Gewicht an diesem Gerät ({ctx.profile.name}): {kg(cur.max)}. Ab da steigt die Übung über Wiederholungen bis {STACK_REPS}, dann über Tempo.</p>
          : <p className="small">Ist {w != null ? kg(w) : "das eingetragene Gewicht"} das schwerste Gewicht an diesem Gerät, mit Auflagen? Dann steigt die Übung ab da über Wiederholungen bis {STACK_REPS}, dann über Tempo, danach schlägt die App einen Tausch vor.</p>}
        {cur?.max == null && w != null && <button className="btn primary wide" onClick={() => save(w)}>Ja, {kg(w)} ist das Maximum</button>}
        {cur?.max != null && w != null && w !== cur.max && <button className="btn wide" onClick={() => save(w)}>Auf {kg(w)} ändern</button>}
        {cur?.max != null && <button className="btn ghost wide" onClick={() => save(undefined)}>Aufheben</button>}
      </div>
    </Modal>
  );
}

/** Übung für diese Stelle tauschen. Die Wahl gilt je Slot und Ort und bleibt bei Updates erhalten. */
function SwapDialog({ r, ctx, onClose }: { r: Resolved; ctx: SessionCtx; onClose: () => void }) {
  const opts = swapOptions(r, ctx.profile, skillSet(ctx.state));
  const set = (name: string | null) => { setSwap(ctx, r, name); onClose(); };
  const usable = opts.filter((o) => o.available);
  const missing = opts.filter((o) => !o.available);
  return (
    <Modal title="Übung tauschen" onClose={onClose}>
      <div className="stack">
        <p className="muted small">Gilt für diese Stelle im Orden, immer an diesem Ort ({ctx.profile.name}). Satz- und Wiederholungsvorgaben bleiben, das Gewicht führt die App für jede Übung getrennt.</p>
        {(r.swapped || r.swapUnavailable) && (
          <button className="btn wide" onClick={() => set(null)}>Zurück zum Original: {r.original}</button>
        )}
        {usable.length === 0 && <div className="muted small">Keine passende Alternative mit dem Equipment von „{ctx.profile.name}“.</div>}
        <div className="swap-list">
          {usable.map((o) => (
            <button key={o.name} className="swap-opt" onClick={() => set(o.name)}>
              <span>{o.name}</span>
              {EXERCISES[o.name]?.equip && <span className="muted small">{EQUIP_LABEL[EXERCISES[o.name].equip] ?? ""}</span>}
            </button>
          ))}
        </div>
        {missing.length > 0 && (
          <details className="small muted">
            <summary>Nicht im Profil „{ctx.profile.name}“ ({missing.length})</summary>
            <ul>{missing.map((o) => <li key={o.name}>{o.name}</li>)}</ul>
          </details>
        )}
      </div>
    </Modal>
  );
}

const EQUIP_LABEL: Record<string, string> = {
  barbell: "Langhantel", dumbbell: "Kurzhantel", kettlebell: "Kettlebell", cable: "Kabel", machine: "Maschine", plate: "Zusatzgewicht",
  vest: "Weste", band: "Band", bodyweight: "Körpergewicht", sandbag: "Sandsack",
};

/** Heutiges Ziel einer Übung (1.69.1): dieselbe Rechnung für die offene Karte und die eingeklappte Zeile */
export function slotSuggestion(r: Resolved, ctx: SessionCtx): { st: SlotState | undefined; sug: Suggestion; prof: EquipmentProfile; band?: string } {
  const st = sharedState(ctx.state.slots, r, estimateEnv(ctx.state, ctx.date));
  // Gelernte Stufen an diesem Gerät (1.70)
  const prof = exProfile(ctx.profile, r, ctx.state.loadSteps);
  let raw0: Suggestion = suggest(r, st, ctx.week, prof);
  // Päckchen-Anker (1.42): frischer Leiter-Slot startet eine Stufe höher, wenn das Päckchen über dem Bereich liegt
  // Übertrag (1.44): Wer genug Klimmzüge kann, rudert nicht auf der Grundstufe – die Stufe steigt, wenn sie klar zu leicht ist
  const cap = capStage(r, st, pullCapacity(ctx.state, ctx.date));
  const seed = cap ? null : packetStage(r, st, ctx.state.packets);
  if (cap)
    raw0 = { ...suggest(r, { ...(st ?? EMPTY_STATE), stage: cap.stage, target: null }, ctx.week, prof)};
  else if (seed != null)
    raw0 = { ...suggest(r, { ...(st ?? EMPTY_STATE), stage: seed }, ctx.week, prof)};
  // Intensiv (1.51.7): der nächste Schritt, den die App nach einem geschafften Training geben würde (Gewicht oder Wdh).
  // Gespeichert wird nur, was du einträgst; das läuft danach ganz normal in die Progression.
  const boosted = boostOf(ctx) && !!st && r.kind === "strength" && raw0.targetReps != null && (r.prog === "double" || r.prog === "reps" || r.prog === "ladder" || r.prog === "weight" || r.prog === "topset");
  if (boosted) {
    const fake = { key: r.key, slotId: r.slotId, name: raw0.name, prog: r.prog, stage: raw0.stage, feedback: "ok", sets: Array.from({ length: r.sets }, () => ({ done: true, reps: raw0.targetReps!, weight: raw0.weight })) } as SessionEntry;
    const next = advance(r, { ...st!, stage: raw0.stage, target: raw0.targetReps, weight: raw0.weight ?? st!.weight }, fake, prof, ctx.date);
    raw0 = { ...suggest(r, next, ctx.week, prof), hint: "Intensiv: ein Schritt mehr als geplant." };
  }
  // Ältere Stände zählten bei Wiederholungs-Progression vom Ziel statt vom Geschafften (2 × 20 → 16): hier nachziehen
  const lastEntry = [...ctx.state.sessions].filter((x) => x.done && x.entries[r.key]?.sets.some((y) => y.done)).sort((a, b) => b.date.localeCompare(a.date))[0]?.entries[r.key];
  // Auch die letzte Leiterstufe ohne Obergrenze (1.51.4): zuletzt 3 × 12 auf derselben Stufe → heute 13
  const topRung = r.prog === "ladder" && !!r.ladder && raw0.stage >= r.ladder.length - 1 && lastEntry?.name === raw0.name && raw0.repsLabel.endsWith("+");
  const lastMin = lastEntry && (r.prog === "reps" || topRung) && lastEntry.sets.every((y) => y.done && y.reps != null) ? Math.min(...lastEntry.sets.map((y) => y.reps!)) : null;
  // Nächstes Ziel aus dem letzten Mal: +1, je Seite gezählt +2 und gerade (1.51.10)
  const nextReps = (m: number) => { const n = m + (/schwer/.test(lastEntry!.feedback ?? "") ? 0 : repStep(raw0.name)); return EXERCISES[raw0.name]?.perSide ? evenUp(n) : n; };
  const raw: Suggestion = lastMin != null && raw0.targetReps != null && lastMin >= raw0.targetReps
    ? { ...raw0, targetReps: nextReps(lastMin), repsLabel: topRung ? raw0.repsLabel : `${nextReps(lastMin)}${parseReps(r.reps).suffix}` }
    : raw0;
  // Nach längerer Pause leichter wieder einsteigen (1.51.13): ab 21 Tagen 5 %, ab 35 Tagen 10 %. Vorher ab 14 Tagen —
  // das traf jede Übung im A/B-Wechsel bei jedem Mal, und über das Gespeicherte stapelte sich der Abzug.
  // Kraft hält bei Trainierten etwa drei Wochen (Bosquet et al., 2013; McMaster et al., 2013).
  const pausedDays = st?.updated && /^\d{4}-/.test(st.updated) ? daysBetween(st.updated, ctx.date) : 0;
  const cut = pauseCut(pausedDays);
  const sug0: Suggestion = cut && raw.weight != null && r.loadable
    ? { ...raw, weight: snapDown(prof, r.equip, raw.weight * (1 - cut)), gap: `Nach ${pausedDays} Tagen Pause ${Math.round(cut * 100)} % leichter. Danach geht es normal weiter.` }
    : raw;
  // Weste im Superset (1.46): dieselbe Weste wie der Partner, Wiederholungen ab 6
  const sug: Suggestion = r.vestShared
    ? r.vestShared.reps != null && !(st?.loaded)
      ? { ...sug0, weight: r.vestShared.kg, targetReps: r.vestShared.reps, repsLabel: `${r.vestShared.reps}+`, gap: `Ab heute mit Weste, gemeinsam mit ${r.vestShared.partner}.` }
      : { ...sug0, ...(r.vestShared.kg != null ? { weight: r.vestShared.kg } : {}), gap: `Gleiche Weste wie bei ${r.vestShared.partner}: Wiederholungen ab 6, das bleibt Muskelaufbau.` }
    : sug0;
  // Ende des Stacks (1.70): erst Wiederholungen bis 20, dann Tempo, dann ein Tauschvorschlag auf der Karte
  const end = r.prog === "double" && r.loadable && atStackEnd(prof, r.equip, sug.weight);
  const sugEnd: Suggestion = end && !sug.gap
    ? { ...sug, gap: (st?.tempo ?? 0) >= 1 ? `Ende des Stacks und ${STACK_REPS} Wdh.: 3 s ablassen, 1–2 s unten halten.` : `Ende des Stacks: weiter über Wiederholungen, bis ${STACK_REPS}.` }
    : sug;
  // Bandstärke (1.70): zuletzt benutzte Stärke dieser Übung, sonst keine Vorgabe
  const band = r.equip === "band" ? lastOfExercise(ctx.state.sessions, sugEnd.name, r.key)?.band : undefined;
  return { st, sug: sugEnd, prof, band };
}

/** Konkrete Vorgabe als Text: „3 × 13 · 10 kg“, Halten „3 × 30 s“; ohne festes Ziel der Bereich */
export function doseText(r: Resolved, sug: Suggestion, opts: { weight?: boolean; short?: boolean; band?: string } = {}): string {
  const rp0 = parseReps(r.reps ?? "");
  const rp = r.calibrate && rp0.amrap && sug.targetReps != null ? { ...rp0, amrap: false } : rp0;
  const concrete = r.kind === "strength" && r.prog !== "none" && !rp.amrap && sug.targetReps != null;
  if (r.kind === "timer") return `${sug.minutes ?? r.minutes ?? 10} Min`;
  if (r.kind === "interval" && r.interval) return `${r.interval.rounds} × ${fmt(r.interval.work)} / ${fmt(r.interval.rest)}`;
  if (r.kind === "hold") return `${r.sets} × ${sug.seconds ?? r.hold ?? 20} s`;
  const w = opts.weight !== false && r.loadable && sug.weight != null ? ` · ${kg(sug.weight)}` : opts.weight !== false && opts.band ? ` · ${opts.band}` : "";
  // Kurzform für die Zeile (1.70): „3 × AMRAP“, der Zusatz („zum Einmessen“, „zuletzt 12“) steht in der offenen Karte
  const label = opts.short ? sug.repsLabel.replace(/^AMRAP\b.*$/, "AMRAP") : sug.repsLabel;
  return concrete ? `${r.sets} × ${sug.targetReps}${rp.suffix}${w}` : `${r.sets} × ${label}${w}`;
}

export function SlotCard({ r, ctx, session, mut, onSetDone, extra, onTrash, trashHint, keepOpen }: { r: Resolved; ctx: SessionCtx; session?: Session; mut: (fn: (s: Session) => Session) => void; onSetDone: (lastSet: boolean) => void; /** in der Karte unter den Sätzen (z. B. Technikabfrage, 1.67) */ extra?: ReactNode; /** Für heute löschen (1.67) */ onTrash?: () => void; trashHint?: string; /** nicht von selbst einklappen (Technik noch offen) */ keepOpen?: boolean }) {
  const t = useTimer();
  const [askTrash, setAskTrash] = useState(false);
  const [swapOpen, setSwapOpen] = useState(false);
  const [stackOpen, setStackOpen] = useState(false);
  const canSwap = r.kind === "strength" || r.kind === "hold";
  const { sug, st: slotSt, prof, band: lastBand } = slotSuggestion(r, ctx);
  const entry: SessionEntry = session?.entries[r.key] ?? { key: r.key, slotId: r.slotId, name: sug.name, prog: r.prog, sets: [] };
  const sets: SetEntry[] = Array.from({ length: r.kind === "timer" || r.kind === "interval" ? 1 : r.sets }, (_, i) => entry.sets[i] ?? { done: false });
  const desc = EXERCISES[sug.name]?.desc ?? EXERCISES[r.name]?.desc;
  // Eingemessenes AMRAP (1.52): ab dann eine feste Zahl wie jede andere Übung
  const rp0 = parseReps(r.reps ?? "");
  const rp = r.calibrate && rp0.amrap && sug.targetReps != null ? { ...rp0, amrap: false, lo: sug.targetReps, hi: sug.targetReps } : rp0;
  const amrap = rp.amrap;
  const [more, setMore] = useState(false);
  /** Ein Gewicht pro Übung: das eingetragene, sonst der Vorschlag. Beim Top-Satz gilt es für Satz 1, die Back-off-Sätze rechnet die App. */
  const enteredW = entry.sets[0]?.weight ?? null;
  const baseW = enteredW ?? sug.weight;
  // Ende des Stacks, 20 Wdh. und Tempo ausgereizt (1.70): Tausch auf eine Übung mit mehr Luft nach oben vorschlagen
  const heavyAlt = r.prog === "double" && (slotSt?.tempo ?? 0) >= 2 && atStackEnd(prof, r.equip, baseW)
    ? swapOptions(r, ctx.profile, skillSet(ctx.state)).find((o) => { const e = EXERCISES[o.name]?.equip; return o.available && !!e && isLoadable(e) && !STATION.includes(e); })?.name ?? null
    : null;
  const topBack = r.prog === "topset" && baseW != null ? backoffLoad(prof, r, baseW) : null;
  const defaultWeight = (i: number) => (r.prog === "topset" && i > 0 ? topBack : baseW);

  const writeSet = (i: number, patch: Partial<SetEntry>) =>
    mut((s) => {
      const e: SessionEntry = s.entries[r.key] ?? { key: r.key, slotId: r.slotId, name: sug.name, prog: r.prog, sets: [] };
      const arr = Array.from({ length: sets.length }, (_, k) => e.sets[k] ?? { done: false });
      const merged = { ...arr[i], ...patch };
      // Zeitstempel des Abhakens: Uhrzeit dazu, damit sich später Herzraten Sätzen und Pausen zuordnen lassen
      if (patch.done === true) merged.doneAt = new Date().toISOString();
      else if (patch.done === false) delete merged.doneAt;
      arr[i] = merged;
      return { ...s, entries: { ...s.entries, [r.key]: { ...e, name: sug.name, stage: sug.stage, sets: arr } } };
    });

  /** Gewicht für alle Sätze setzen (Top-Satz: Satz 1, Back-off automatisch) */
  const setWeight = (w: number | null) =>
    mut((s) => {
      const e: SessionEntry = s.entries[r.key] ?? { key: r.key, slotId: r.slotId, name: sug.name, prog: r.prog, sets: [] };
      const back = r.prog === "topset" && w != null ? backoffLoad(prof, r, w) : w;
      const arr = Array.from({ length: sets.length }, (_, k) => ({ ...(e.sets[k] ?? { done: false }), weight: k > 0 && r.prog === "topset" ? back : w }));
      return { ...s, entries: { ...s.entries, [r.key]: { ...e, name: sug.name, stage: sug.stage, sets: arr } } };
    });

  // Bandstärke (1.70): einmal je Übung und Einheit, Vorschlag ist die zuletzt benutzte
  const bandOpts = r.equip === "band" && r.kind === "strength" ? ctx.profile.bands : [];
  const setBand = (band: string) => mut((s) => {
    const e: SessionEntry = s.entries[r.key] ?? { key: r.key, slotId: r.slotId, name: sug.name, prog: r.prog, sets: [] };
    return { ...s, entries: { ...s.entries, [r.key]: { ...e, band } } };
  });
  const markDone = (i: number) => {
    const cur = sets[i];
    if (cur.done) return writeSet(i, { done: false });
    // Antippen heißt: Ziel geschafft. Nur AMRAP braucht die Zahl; ohne Zahl springt der Fokus ins Feld
    if (amrap && cur.reps == null) { document.getElementById(`reps-${r.key}-${i}`)?.focus(); return; }
    writeSet(i, {
      done: true,
      reps: cur.reps ?? sug.targetReps ?? undefined,
      weight: r.loadable ? cur.weight ?? defaultWeight(i) : null,
    });
    if (bandOpts.length && !entry.band && lastBand) setBand(lastBand);
    // Nach dem letzten Satz einer Übung keine Pause
    onSetDone(sets.every((x, k) => k === i || x.done));
  };

  // Aufwärmsätze: abhaken wie ein Satz, danach 30 s bis zum ersten Arbeitssatz
  const warmN = useContext(WarmCtx).get(r.key) ?? 0;
  const warmSets = warmN ? warmupSets(r, baseW ?? null, prof, warmN) : [];
  const warmDone = entry.warm ?? [];
  const markWarm = (i: number) => {
    const was = !!warmDone[i];
    mut((s) => {
      const e: SessionEntry = s.entries[r.key] ?? { key: r.key, slotId: r.slotId, name: sug.name, prog: r.prog, sets: [] };
      const w = Array.from({ length: warmSets.length }, (_, k) => !!e.warm?.[k]);
      w[i] = !was;
      return { ...s, entries: { ...s.entries, [r.key]: { ...e, name: sug.name, warm: w } } };
    });
    if (!was) t.rest(i < warmSets.length - 1 ? "Pause, dann nächster Aufwärmsatz" : `Gleich: ${sug.name}, Satz 1`, WARM_REST);
  };

  // Rückmeldung: „Zu schwer“ fragt die Zahl im letzten Satz, „Sehr leicht“ die Zahl je Satz (vorbelegt mit Ziel + 2).
  // Alle anderen: die abgehakten Sätze zählen mit dem Ziel.
  const target = sug.targetReps;
  const askable = r.kind === "strength" && r.prog !== "none" && !amrap && target != null;
  const setFb = (fb: Feedback) => mut((s) => {
    const e: SessionEntry = s.entries[r.key] ?? { key: r.key, slotId: r.slotId, name: sug.name, prog: r.prog, sets: [] };
    const next = e.feedback === fb ? undefined : fb;
    let arr = e.sets;
    if (askable) {
      const reps = next === "sehrleicht" ? target! + 2 : target!;
      arr = e.sets.map((x) => (x.done ? { ...x, reps } : x));
    }
    return { ...s, entries: { ...s.entries, [r.key]: { ...e, feedback: next, sets: arr } } };
  });
  const doneIdx = sets.map((x, i) => (x.done ? i : -1)).filter((i) => i >= 0);
  const lastIdx = doneIdx[doneIdx.length - 1];
  const askReps = askable && lastIdx != null && (entry.feedback === "zuschwer" || entry.feedback === "sehrleicht");
  const askValue = lastIdx != null ? sets[lastIdx].reps : undefined;
  const writeAsked = (v: number | undefined) => mut((s) => {
    const e: SessionEntry = s.entries[r.key] ?? { key: r.key, slotId: r.slotId, name: sug.name, prog: r.prog, sets: [] };
    const arr = e.sets.map((x, k) => (!x.done ? x : e.feedback === "zuschwer" ? (k === lastIdx ? { ...x, reps: v } : x) : { ...x, reps: v }));
    return { ...s, entries: { ...s.entries, [r.key]: { ...e, sets: arr } } };
  });

  // Zuletzt hängt an der Übung (1.70): jüngster Eintrag dieser Übung, egal an welcher Stelle; erledigte Sätze zählen
  // auch ohne „Einheit abschließen“. Die eigene Stelle gewinnt bei gleichem Datum.
  const last = lastOfExercise(ctx.state.sessions, sug.name, r.key, session?.id);
  // Zuletzt: „3 × 12“ bei gleichen Sätzen, sonst „12/11/10“; Gewicht nur, wenn es vom heutigen abweicht
  const lastDone = last?.sets.filter((y) => y.done) ?? [];
  const lastW = lastDone.find((y) => y.weight != null)?.weight;
  const lastReps = lastDone.map((y) => y.reps ?? "?");
  const lastRp = parseReps(r.reps);
  const otherRange = lastRp.lo != null && !lastRp.amrap && lastReps.some((x) => typeof x === "number" && (x < lastRp.lo! - 1 || x > (lastRp.hi ?? lastRp.lo!) + 2));
  const lastLine = last && r.kind === "strength" && lastDone.length
    ? (lastReps.every((x) => x === lastReps[0]) ? `${lastReps.length} × ${lastReps[0]}` : lastReps.join("/")) + (lastW != null && lastW !== sug.weight ? ` mit ${kg(lastW)}` : "") + (otherRange ? ", anderer Bereich" : "")
    : null;
  // Konkrete Vorgabe statt des Bereichs: „3 × 13 · 10 kg“. Der Bereich steht in den Details.
  const concrete = r.kind === "strength" && r.prog !== "none" && !rp.amrap && sug.targetReps != null;
  const doseLabel =
    r.kind === "timer" ? `${sug.minutes} Min`
    : r.kind === "interval" && r.interval ? `${r.interval.rounds} × ${fmt(r.interval.work)} Arbeit, ${fmt(r.interval.rest)} Pause`
    : r.kind === "hold" ? `${r.sets} × ${sug.seconds} s`
    : concrete ? `${r.sets} × ${sug.targetReps}${rp.suffix}${r.loadable && sug.weight != null ? ` · ${kg(sug.weight)}` : ""}`
    : `${r.sets} × ${sug.repsLabel}`;
  const showFb = r.prog !== "none" && (sets.some((x) => x.done) || !!entry.feedback || !!session?.done);
  // Vorausschau („→ bis 3 × 12, dann 27,5 kg“) gehört in die Details; Hinweise zum Heute (Pause) bleiben sichtbar
  const detailGap = sug.gap?.startsWith("→") ? sug.gap : undefined;

  // Fertig: alle Sätze abgehakt, Rückmeldung gegeben (bei „Zu schwer“ auch die Zahl). Dann klappt die Übung nach kurzer Zeit ein.
  const needsFb = r.prog !== "none";
  const missedOpen = entry.feedback === "zuschwer" && askable && (askValue == null || askValue >= (target ?? 0));
  const complete = sets.every((x) => x.done) && (!needsFb || !!entry.feedback) && !missedOpen;
  const [folded, setFolded] = useState<boolean>(complete);
  // Notiz an der Übung (1.34): je Ort und Übung, über alle Orden und Wochen
  const noteKey = `${ctx.profile.id}|${sug.name}`;
  const note = ctx.state.exNotes?.[noteKey] ?? "";
  const [noteOpen, setNoteOpen] = useState(false);
  const saveNote = (v: string) => {
    const t = v.trim().slice(0, 80);
    setNoteOpen(false);
    if (t === note) return;
    ctx.update((st) => { const exNotes = { ...(st.exNotes ?? {}) }; if (t) exNotes[noteKey] = t; else delete exNotes[noteKey]; return { ...st, exNotes }; });
  };
  // Defizit (1.28): gleiches Gewicht, gleiche Wiederholungen wie beim letzten Mal zählt als Erfolg
  const held = complete && ctx.block.kcal === "deficit" && !!last && trendOf(last, entry) === "held";
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    if (!complete) { setFolded(false); return; }
    if (typing || folded || keepOpen) return;
    const id = setTimeout(() => setFolded(true), 2500);
    return () => clearTimeout(id);
  }, [complete, typing, entry.feedback, askValue, keepOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  if (folded && complete) {
    return (
      <button className="slot slot-done" onClick={() => setFolded(false)} aria-label={`${sug.name} erledigt, aufklappen`}>
        <span className="slot-done-check" aria-hidden>✓</span>
        <span className="slot-name">{sug.name}</span>
        <span className="muted small">{held && <span className="tag teal">gehalten</span>}{entry.feedback ? FEEDBACK_LABEL[entry.feedback] : ""}</span>
      </button>
    );
  }

  return (
    <div className="slot">
      <div className="slot-head">
        <div className="slot-title">
          <span className="slot-name">{sug.name}</span>
          {r.ladder && <span className="tag">Stufe {sug.stage + 1}/{r.ladder.length}</span>}
          {r.proposal && <span className="tag">Vorschlag</span>}
          {r.guided && <span className="tag teal" title="Phase mit hoher Alltagslast">geführt</span>}
          {r.swapped && <span className="tag amber" title={`statt ${r.original}`}>getauscht</span>}
          {r.regressedFrom && <span className="tag" title={`statt ${r.regressedFrom}: Skill noch nicht abgehakt`}>leichter</span>}
          {r.finish && <span className="tag finish" title={finishText(r.finish)}>{FINISH_TAG[r.finish.kind]}</span>}
          {r.cluster && <span className="tag teal" title="Cluster-Satz">Cluster</span>}
          {r.chain && <span className="tag teal" title="Mechanischer Dropsatz">Mech. Dropsatz</span>}
        </div>
        <div className="slot-icons">
          {!note && !noteOpen && <button className="note-btn" onClick={() => setNoteOpen(true)} aria-label="Notiz zur Übung" title="Notiz zur Übung, z. B. Sitzhöhe">✎</button>}
          <Desc text={desc} />
          {canSwap && <button className="info-btn swap-btn" onClick={() => setSwapOpen(true)} aria-label="Übung tauschen" title="Übung tauschen">⇄</button>}
          {onTrash && <TrashBtn onClick={() => setAskTrash(true)} />}
        </div>
      </div>
      {askTrash && onTrash && <TrashAsk onYes={() => { setAskTrash(false); onTrash(); }} onNo={() => setAskTrash(false)} hint={trashHint} />}
      {noteOpen
        ? <input className="ex-note-input" type="text" autoFocus maxLength={80} defaultValue={note} placeholder="z. B. Sitz 4, Rolle auf Loch 6" aria-label="Notiz zur Übung"
            onBlur={(e) => saveNote(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setNoteOpen(false); }} />
        : note && <button className="ex-note" onClick={() => setNoteOpen(true)} aria-label={`Notiz bearbeiten: ${note}`}>{note}</button>}
      <button className="slot-dose" onClick={() => setMore((o) => !o)} aria-expanded={more} title="Details">
        {concrete ? <strong>{doseLabel}</strong> : doseLabel}
        {(lastLine || concrete || detailGap || r.why || r.note || r.regressedFrom || r.swapped) && <span className="muted small"> {more ? "▴" : "▾"}</span>}
      </button>
      {more && (
        <div className="muted small slot-more">
          {concrete && <div>Bereich {r.reps}{r.prog === "double" && r.loadable ? ", oben angekommen steigt das Gewicht" : ""}</div>}
          {lastLine && <div>Zuletzt {lastLine}</div>}
          {detailGap && <div>{detailGap}</div>}
          {r.why?.map((w) => <div key={w}>{w}</div>)}
          {r.note && <div>{r.note}</div>}
          {r.swapped && <div>Statt {r.original}.</div>}
          {r.regressedFrom && <div>Statt {r.regressedFrom}, bis der Skill sitzt (Setup › Können).</div>}
        </div>
      )}
      {r.finish && <div className="muted small">{finishText(r.finish)}</div>}
      {r.chain && <div className="muted small">Mechanischer Dropsatz: jede Runde {r.chain.join(" → ")}, ohne Pause, jede Variante bis es nicht mehr geht. Ein Gewicht für die ganze Kette; eingetragen werden die Wiederholungen der ersten Variante.</div>}
      {r.cluster && <div className="muted small">Cluster: je Satz in Portionen zu {r.cluster.size === 1 ? "einer Wiederholung" : `${r.cluster.size} Wiederholungen`}, {r.cluster.rest} s Pause dazwischen — jede Wiederholung so schnell wie die erste.</div>}
      {warmSets.length > 0 && (
        <div className="muted small">Satz 0 aufwärmen: {warmSets.map((w) => `${w.reps} × ${w.kg != null ? kg(w.kg) : "leicht"}`).join(", dann ")}{warmSets.every((w) => w.kg == null) ? " (halbes Gewicht)" : ""}</div>
      )}
      {swapOpen && <SwapDialog r={r} ctx={ctx} onClose={() => setSwapOpen(false)} />}
      {stackOpen && <StackDialog r={r} ctx={ctx} w={baseW ?? null} onClose={() => setStackOpen(false)} />}
      {r.swapUnavailable && <div className="muted small">Dein Tausch „{r.swapUnavailable}“ geht mit „{ctx.profile.name}“ nicht, heute deshalb das Original.</div>}
      {r.missingEquipment && <div className="note warn small">Für diese Übung fehlt im Profil „{ctx.profile.name}“ Equipment. Nimm eine passende Alternative.</div>}
      {sug.gap && !detailGap && <div className="gap-note small">{sug.gap}</div>}
      {heavyAlt && <div className="gap-note small">Mehr Luft nach oben: <button className="btn small" onClick={() => setSwap(ctx, r, heavyAlt)}>Tauschen auf {heavyAlt}</button></div>}
      {r.kind === "strength" && (
        <div className="sets">
          {r.loadable && (
            <div className="kg-line">
              <input type="number" inputMode="decimal" className="kg-in" placeholder={sug.weight != null ? String(sug.weight) : "kg"}
                value={enteredW ?? ""} onChange={(e) => setWeight(e.target.value === "" ? null : parseFloat(e.target.value.replace(",", ".")))}
                onBlur={(e) => { const v = parseFloat(e.target.value.replace(",", ".")); if (!isNaN(v)) setWeight(STATION.includes(r.equip) ? Math.round(v * 100) / 100 : snapNearest(prof, r.equip, v)); }}
                aria-label="Gewicht" />
              <span className="muted small">kg{r.equip === "plate" ? (EXERCISES[r.name]?.held ? " Zusatzlast (Scheibe vor der Brust)" : " Zusatzlast (Weste oder Gürtel)") : ""}{r.prog === "topset" && topBack != null ? ` Top-Satz, danach ${kg(topBack)}` : ""}</span>
              {STATION.includes(r.equip) && <button className={`btn ghost small stack-btn${prof.stackOf?.max != null ? " on" : ""}`} onClick={() => setStackOpen(true)} title="Ende des Stacks" aria-label="Ende des Stacks">Max</button>}
            </div>
          )}
          {bandOpts.length > 0 && (
            <div className="band-line">
              <Seg value={entry.band ?? lastBand ?? ""} options={bandOpts.map((b) => ({ value: b, label: b }))} onChange={setBand} />
            </div>
          )}
          <div className="set-pills">
            {warmSets.map((_w, i) => (
              <button key={`w${i}`} className={`set-btn warm0 ${warmDone[i] ? "done" : ""}`} onClick={() => markWarm(i)} aria-label={`Aufwärmsatz ${i + 1}`}>{warmDone[i] ? "✓" : "0"}</button>
            ))}
            {sets.map((s, i) => (amrap ? (
              <div key={i} className={`set-pill ${s.done ? "done" : ""}`}>
                <button className={`set-btn ${s.done ? "done" : ""}`} onClick={() => markDone(i)} aria-label={`Satz ${i + 1}`}>{s.done ? "✓" : i + 1}</button>
                <input id={`reps-${r.key}-${i}`} type="number" inputMode="numeric" className="reps-in" placeholder="Wdh"
                  value={s.reps ?? ""} onChange={(e) => writeSet(i, { reps: e.target.value === "" ? undefined : parseInt(e.target.value) })} aria-label={`Wiederholungen Satz ${i + 1}`} />
              </div>
            ) : (
              <button key={i} className={`set-btn ${s.done ? "done" : ""}`} onClick={() => markDone(i)} aria-label={`Satz ${i + 1}`}>{s.done ? "✓" : i + 1}</button>
            )))}
          </div>
        </div>
      )}

      {r.kind === "hold" && (
        <div className="drill-group">
          {sets.map((s, i) => (
            <button key={i} className={`set-btn ${s.done ? "done" : ""}`} onClick={() => {
              if (s.done) return writeSet(i, { done: false });
              t.countdown(sug.name, sug.seconds ?? 20, () => { writeSet(i, { done: true, seconds: sug.seconds ?? 20 }); });
            }}>{s.done ? "✓" : fmt(sug.seconds ?? 20)}</button>
          ))}
        </div>
      )}

      {r.kind === "timer" && (
        <div className="row">
          <button className={`btn ${sets[0].done ? "ghost" : "primary"}`} onClick={() => t.countdown(sug.name, (sug.minutes ?? 10) * 60, () => writeSet(0, { done: true, seconds: (sug.minutes ?? 10) * 60 }))}>▶ {sug.minutes} Min starten</button>
          <button className={`set-btn ${sets[0].done ? "done" : ""}`} onClick={() => writeSet(0, { done: !sets[0].done })} aria-label="Erledigt">{sets[0].done ? "✓" : "○"}</button>
        </div>
      )}

      {r.kind === "interval" && r.interval && (
        <div className="row">
          <button className={`btn ${sets[0].done ? "ghost" : "primary"}`} onClick={() => t.interval(sug.name, r.interval!.work, r.interval!.rest, r.interval!.rounds, () => writeSet(0, { done: true }))}>▶ Intervalle starten</button>
          <button className={`set-btn ${sets[0].done ? "done" : ""}`} onClick={() => writeSet(0, { done: !sets[0].done })} aria-label="Erledigt">{sets[0].done ? "✓" : "○"}</button>
        </div>
      )}

      {showFb && (
        <div className="fb">
          {FB.map((f) => <button key={f} className={entry.feedback === f ? "on" : ""} onClick={() => setFb(f)}>{FEEDBACK_LABEL[f]}</button>)}
        </div>
      )}
      {askReps && (
        <label className="row ask-reps small">
          <span>{entry.feedback === "zuschwer" ? "Wie viele im letzten Satz?" : "Wie viele je Satz?"}</span>
          <input type="number" inputMode="numeric" className="reps-in" value={askValue ?? ""} autoFocus={entry.feedback === "zuschwer"} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)}
            onChange={(e) => writeAsked(e.target.value === "" ? undefined : parseInt(e.target.value))} aria-label="Geschaffte Wiederholungen" />
        </label>
      )}
      {extra}
    </div>
  );
}

/* ---------- Bestie ---------- */

const FINISH_TAG = { myo: "Myo-Reps", drop: "Drop-Set", mech: "Mech. Drop" } as const;
/** Satzende am letzten Satz: kurz erklärt, direkt unter der Dosis */
function finishText(f: Finish): string {
  if (f.kind === "myo") return "Letzter Satz mit Myo-Reps: danach drei tiefe Atemzüge (etwa 15 s), dann 3–5 Wiederholungen; bis zu vier Mini-Sätze, Schluss, wenn die Zahl nicht mehr klappt.";
  if (f.kind === "drop") return "Letzter Satz als Drop-Set: bis 1–2 Wiederholungen vor dem Versagen, dann etwa ein Viertel leichter und sofort weiter — zweimal.";
  return `Letzter Satz als mechanischer Drop: ${(f.chain ?? []).join(" → ")}, ohne Pause, jede Stufe bis kurz vor dem Versagen.`;
}

/** Jüngster Eintrag einer Übung über alle Stellen (1.70); erledigte Sätze zählen auch in nicht abgeschlossenen Einheiten */
export function lastOfExercise(sessions: Session[], name: string, key: string, skipId?: string): SessionEntry | undefined {
  let best: { date: string; own: boolean; e: SessionEntry } | undefined;
  for (const x of sessions) {
    if (x.id === skipId) continue;
    for (const e of Object.values(x.entries)) {
      if (e.name !== name || !e.sets.some((y) => y.done)) continue;
      const own = e.key === key;
      if (!best || x.date > best.date || (x.date === best.date && own && !best.own)) best = { date: x.date, own, e };
    }
  }
  return best?.e;
}
