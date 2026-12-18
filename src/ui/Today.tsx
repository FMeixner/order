import { weekDone } from "../engine/who5";
import { useState } from "react";
import { compassOf } from "../engine/compass";
import { klammerName } from "../engine/klammer";
import { KCAL_LABEL } from "../engine/kcal";
import { KlammerIcon, Sign } from "./Signs";
import { addDays, blockFocus, roleAt, blockAt, daysBetween, focusName, followedByTest, weaponTag, isTestBlock, blockWeeks, dayRoleMap, fmtDate, isDeloadWeek, isTestWeek, mondayOf, nextBlock, weekdayOf, weekInBlock } from "../engine/plan";
import type { AppState, Weekday } from "../types";
import { WEEKDAYS } from "../types";
import { SessionPreview, SessionView } from "./SessionView";
import { runSubOf, sessionId } from "./session/ctx";
import { SUB_LABEL } from "../engine/cardio";
import { isRunBlock, unpinBeasts } from "./session/items";
import { focusFor } from "../engine/weekplan";
import { reentryWindow } from "../engine/reentry";
import { dayMods, missedSessions, rememberMod, remembered, setShortWeek, setSkip, toggleMod, withDay, type DayKey, type FixKey } from "../engine/dayadj";
import { deloadAdvice, isDeloaded, setDeload } from "../engine/deload";

const FIX_LABEL: Record<FixKey, string> = { short: "Kurz", quiet: "Leise", tight: "Kein Platz", gentle: "Schonend" };

const DAY_NAME: Record<Weekday, string> = { Mo: "Montag", Di: "Dienstag", Mi: "Mittwoch", Do: "Donnerstag", Fr: "Freitag", Sa: "Samstag", So: "Sonntag" };
import { exportState } from "../store";
import { Seg } from "./common";
import { Interview } from "./Interview";
import { NutritionList } from "./Nutrition";
import { orderTips } from "../engine/nutrition";
import { bodyweightOf } from "../engine/progression";
import { slotEligible } from "../engine/sharpen";
import { RavenBadge, ravenOn } from "./Raven";

type Update = (fn: (s: AppState) => AppState) => void;


export function Today({ state, update, today, goPlan, onOptimize, deficitNames }: { state: AppState; update: Update; today: string; goPlan: () => void; onOptimize?: () => void; deficitNames?: string[] }) {
  // Woche(n) geschafft: Jede voll erledigte Woche vor der heutigen zählt als vorbei — auch mehrere hintereinander
  // (schnelles Nachtragen oder Durchklicken) und über eine Phasengrenze hinweg. Die Ansicht springt in die
  // erste Woche, die noch nicht komplett ist.
  let anchor = today;
  for (let guard = 0; guard < 60; guard++) {
    const ab = blockAt(state.plan, anchor);
    if (!ab || isTestBlock(ab)) break;
    if (!weekDone(state, ab, weekInBlock(ab, anchor))) break;
    const nm = addDays(mondayOf(anchor), 7);
    if (!blockAt(state.plan, nm)) break;
    anchor = nm;
  }
  const ahead = anchor !== today;
  const here = blockAt(state.plan, anchor);
  const [nutri, setNutri] = useState(false);
  const block = here;
  const [pick, setPick] = useState<Weekday | null>(null);
  const [view, setView] = useState<{ id: string; w: number } | null>(null);
  const [adjust, setAdjust] = useState(false);
  if (!block) {
    const nb = nextBlock(state.plan, today);
    return (
      <div className="stack">
        <div className="card">
          <h2>Gerade keine Phase geplant</h2>
          <p className="muted">{nb ? `Die nächste Phase beginnt am ${fmtDate(nb.start)} mit ${focusName(nb.focusId)}.` : "Lege im Plan eine Phase mit Orden an."}</p>
          <button className="btn primary" onClick={goPlan}>Zum Plan</button>
        </div>
      </div>
    );
  }
  const baseFocus = blockFocus(block);
  if (!baseFocus) return <div className="card">Der Orden dieser Phase fehlt. <button className="btn small" onClick={goPlan}>Plan öffnen</button></div>;
  const curWeek = weekInBlock(block, anchor);
  const total = blockWeeks(block);
  const extTest = followedByTest(state.plan, block);
  // Folgt auf diesen Orden direkt eine Testwoche, öffnet der Pfeil in der letzten Woche die Vorschau
  const week = view?.id === block.id ? view.w : curWeek;
  const compass = compassOf(state, block, Math.min(week, total));
  const isCur = week === curWeek;
  const future = week > curWeek;
  const weekStart = addDays(mondayOf(block.start), (week - 1) * 7);
  const go = (w: number) => { setView(w === curWeek ? null : { id: block.id, w }); setPick(null); };
  // Orden dieser Woche: Harlequin wechselt wöchentlich, bei drei Tagen die verdichtete Form
  const focus = focusFor(state, block, week) ?? baseFocus;
  const test = !extTest && isTestWeek(baseFocus, block, week);
  const deload = isDeloadWeek(baseFocus, week);
  const entlastet = isDeloaded(state, block, week);
  const beforeTest = extTest ? week === total : isTestWeek(baseFocus, block, week + 1);
  // Folgende Testwoche: ab dem Wochenende davor (oder wenn die Woche geschafft ist) echt geplant, vorher Vorschau
  // Wiedereinstieg: letzte abgeschlossene Einheit liegt 10 Tage oder mehr zurück
  // gilt für die ganze Woche: Abstand zwischen der letzten Einheit vor dieser Woche und der ersten in dieser Woche (oder heute)
  // Testwerte zählen als Training: Nach der Testwoche gibt es kein „Willkommen zurück“ (die Testwoche ist die Entlastung)
  const testDates = Object.values(state.tests).flat().map((r) => r.date);
  const lastBefore = [...state.sessions.filter((s) => s.done).map((s) => s.date), ...testDates].filter((d) => d < weekStart).sort().pop();
  const firstThis = state.sessions.filter((s) => s.done && s.date >= weekStart).map((s) => s.date).sort()[0] ?? today;
  const pauseDays = lastBefore ? daysBetween(lastBefore, firstThis) : 0;
  const comeback = isCur && pauseDays >= 10;
  // Vor der Testwoche (1.31): keine −1 Satz mehr, sondern die Zuspitzung in focusFor (taperShape)
  const sysReduced = deload || comeback;
  const days = dayRoleMap(state, block, focus, week);
  const todayWd = weekdayOf(today);
  const doneRoles = new Set(state.sessions.filter((s) => s.blockId === block.id && s.week === week && s.done).map((s) => s.role));
  // Vorwahl: heute, sonst die nächste offene Einheit, sonst die erste offene
  const open = days.filter((d) => !doneRoles.has(d.role));
  const inWeek = today >= weekStart;
  const ti = WEEKDAYS.indexOf(todayWd);
  const defaultDay = isCur
    ? (inWeek ? open.find((d) => d.day === todayWd) ?? open.find((d) => WEEKDAYS.indexOf(d.day) > ti) ?? open[0] : open[0])?.day ?? days[0]?.day
    : days[0]?.day;
  /** Datum für Einträge: heute in der laufenden Woche, sonst der Wochentag der gewählten Woche */
  const dateFor = (d: Weekday) => (isCur ? today : addDays(weekStart, WEEKDAYS.indexOf(d)));
  const sel = days.find((d) => d.day === (pick ?? defaultDay));
  // Trainingsort für diesen Tag: Standard aus dem Wochenplan, heute umschaltbar
  const pidOf = (d: { role: string; profileId: string }) => state.profileFor?.[sessionId(block.id, week, d.role)] ?? d.profileId;
  const profile0 = sel ? state.equipment.find((e) => e.id === pidOf(sel)) : undefined;
  const mods = sel ? dayMods(state, block, week, sel.role, sel.day) : null;
  const reduced = sysReduced;
  const profile = profile0 && withDay(profile0, { quiet: !!mods?.quiet, tight: !!mods?.tight });
  const setPlace = (pid: string) => sel && update((st) => {
    const pf = { ...(st.profileFor ?? {}) };
    const k = sessionId(block.id, week, sel.role);
    if (pid === sel.profileId) delete pf[k]; else pf[k] = pid;
    return unpinBeasts({ ...st, profileFor: pf }, (s) => s.id === k);
  });

  // Anpassungen für heute, gebündelt hinter dem Zahnrad neben der Überschrift der Einheit
  const sid = sel ? sessionId(block.id, week, sel.role) : "";
  const role0 = sel ? focus.roles[sel.role] : undefined;
  const hasRun = !!(role0 && roleAt(role0, profile ?? undefined).blocks.some(isRunBlock));
  // Laufen ersetzen: bei Laufblöcken und Bestien (Bestien mit Laufstrecke werden umgerechnet)
  const hasBeast = !!(role0 && role0.blocks.some((b) => b.type === "beast" || (b.type === "superset" && !!b.finisher)));
  const runSub = sel ? runSubOf(state, sid) : undefined;
  const canAdjust = !!role0 && !future;
  // Intensiv (1.51.7): immer wählbar — Kraftübungen einen Schritt mehr, Bestien länger, Schwert +1 Satz
  const canBoost = canAdjust;
  const chips: { k: DayKey | "intense"; label: string; on: boolean; disabled?: boolean; info: string }[] = mods ? [
    { k: "short", label: "Kurz", on: mods.short, disabled: !role0, info: remembered(state, block, sel!.role, sel!.day).short ? "Die vier Kernübungen, Bestie und Schwerttraining kürzer, Ziel 35 Minuten. Fixiert: Die übrigen Tage der Woche gleichen aus, wenn es das Ziel des Ordens braucht." : days.findIndex((d) => d.day === sel!.day) === days.length - 1 ? "Die vier Kernübungen, Bestie und Schwerttraining kürzer, Ziel 35 Minuten. Letzter Tag der Woche, daher kein Ausgleich." : "Die vier Kernübungen, Bestie und Schwerttraining kürzer, Ziel 35 Minuten. Die Tage danach gleichen aus, wenn es das Ziel des Ordens braucht." },
    { k: "intense", label: "Intensiv", on: mods.intense, disabled: !canBoost, info: "Kraftübungen ein Schritt mehr (Gewicht oder Wdh), Bestien eine Klasse länger, Schwertübungen +1 Satz." },
    { k: "quiet", label: "Leise", on: mods.quiet, info: "Leise Bestie und leise Übungen: keine Sprünge, Burpees, Sprints, keine Langhantel vom Boden. Kein Laufen, keine Intervalle, kurzes Warm-up." },
    { k: "tight", label: "Kein Platz", on: mods.tight, info: "Alles auf der Stelle: kein Lunge Walk, Crawl, Carry oder Weitsprung; Bestien ohne Strecke." },
    { k: "gentle", label: "Schonend", on: mods.gentle, disabled: !role0, info: "Leichter Tag: zwei leichte Sätze je Übung, keine Bestie, stattdessen zehn Minuten locker bei niedrigem Puls. Gut, wenn ein Infekt anklingt." },
  ] : [];
  const weekMatch = (s: { blockId: string; week: number }) => s.blockId === block.id && s.week === week;
  // Kurz verändert die ganze Woche (Ausgleich), der Rest nur diesen Tag
  const flip = (k: DayKey | "intense") => sel && update((st) => unpinBeasts(toggleMod(st, block, week, sel.role, sel.day, k), k === "short" || k === "quiet" || k === "tight" ? weekMatch : (s) => s.id === sid));
  const remember = (k: FixKey, on: boolean) => sel && update((st) => unpinBeasts(rememberMod(st, block, week, sel.role, sel.day, k, on), weekMatch));
  const mem = sel ? remembered(state, block, sel.role, sel.day) : { short: false, quiet: false, tight: false, gentle: false };
  const skipped = role0?.skipped;
  const lastOpen = sel ? days.slice(days.findIndex((d) => d.day === sel.day) + 1).filter((d) => !doneRoles.has(d.role) && !focus.roles[d.role]?.skipped).length : 0;
  const skip = (on: boolean, grow = false, three = false, two = false) => sel && update((st) => unpinBeasts(setSkip(st, block, week, sel.role, on, grow, three, two), weekMatch));
  // Zwei-Tage-Woche (1.73): nur, solange in der Woche nichts erledigt ist und es noch zwei andere Tage gibt
  const canTwo = !!sel && focus.two_day?.length === 2 && doneRoles.size === 0 && days.filter((d) => d.role !== sel.role && focus.roles[d.role] && !focus.roles[d.role].optional).length >= 2;
  // 4.7 (1.74): aktive Anpassungen klein unter dem Titel, z. B. „Kurz · Rudergerät statt Laufen“
  const modsLabel = [...chips.filter((c) => c.on).map((c) => c.label), ...((hasRun || hasBeast) && runSub ? [`${SUB_LABEL[runSub]} statt Laufen`] : [])].join(" · ");
  const moreActive = sel ? [mods?.skip, profile0 && profile0.id !== sel.profileId, (hasRun || hasBeast) && !!runSub, ...chips.map((c) => c.on)].filter(Boolean).length : 0;
  // Heute gelöscht (1.67): Schwerpunkt per Mülleimer, Messpunkte per Mülleimer, Bestie gegen Pulstest getauscht
  const selDate = sel ? dateFor(sel.day) : "";
  const changedToday = !!sel && ((state.dropToday?.[sid]?.length ?? 0) > 0 || Object.values(state.messLater ?? {}).includes(selDate) || Object.keys(state.beastMess ?? {}).some((k) => k.startsWith(`${sid}|`)));
  const restoreToday = () => update((st) => {
    const dt = { ...(st.dropToday ?? {}) }; delete dt[sid];
    const ml = Object.fromEntries(Object.entries(st.messLater ?? {}).filter(([, d]) => d !== selDate));
    const bm = Object.fromEntries(Object.entries(st.beastMess ?? {}).filter(([k]) => !k.startsWith(`${sid}|`)));
    return { ...st, dropToday: dt, messLater: ml, beastMess: bm };
  });
  // 4.7 (1.74, Friedrich): ein Stift neben dem Tagestitel statt offener Chips und „Mehr“; Punkt, wenn etwas angepasst ist
  const adjustButton = (
    <button className={`adjust-btn edit-day-btn ${moreActive || changedToday ? "on" : ""}`} onClick={() => setAdjust((o) => !o)} aria-expanded={adjust}
      aria-label={moreActive || changedToday ? "Tag bearbeiten (angepasst)" : "Tag bearbeiten"} title="Tag bearbeiten">
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
      {(moreActive > 0 || changedToday) && <span className="dot-changed" aria-hidden />}
    </button>
  );
  const quickChips = canAdjust && sel ? (
    <div className="day-mods" role="group" aria-label="Heute">
      {chips.map((c) => (
        <button key={c.k} className={`mod-chip ${c.on ? "on" : ""}`} aria-pressed={c.on} disabled={c.disabled} title={c.info} onClick={() => flip(c.k)}>{c.label}</button>
      ))}
    </div>
  ) : null;
  // 4.7 (1.74): alles für den Tag in einem Blatt — Heute, Woche, Zurücksetzen
  const heute = canAdjust || state.equipment.length > 1 || hasRun || hasBeast;
  const woche = canAdjust && !doneRoles.has(sel?.role ?? "");
  const adjustPanel = adjust && sel ? (
    <div className="card stack adjust-panel" role="region" aria-label="Tag bearbeiten">
      {heute && (
        <section className="stack adjust-sec">
          <span className="field-label">Heute</span>
          {quickChips}
          {canAdjust && (["short", "quiet", "tight"] as const).filter((k) => mods?.[k] || mem[k]).map((k) => (
            <label key={k} className="check small">
              <input type="checkbox" checked={mem[k]} onChange={(e) => remember(k, e.target.checked)} />
              <span>{FIX_LABEL[k]}: jeden {DAY_NAME[sel.day]}</span>
            </label>
          ))}
          {state.equipment.length > 1 && (
        <div className="stack">
          <span className="field-label sub">Ort</span>
          <Seg value={profile0?.id ?? sel.profileId} options={state.equipment.map((e) => ({ value: e.id, label: e.name }))} onChange={setPlace} />
        </div>
      )}
          {(hasRun || hasBeast) && (
        <div className="stack">
          <span className="field-label sub">Laufen ersetzen</span>
          <Seg value={runSub ?? ""} options={[{ value: "", label: "Laufen" }, ...(["row", "bike", "rope", "stair"] as const).filter((k) => k !== "rope" || profile0?.has.rope !== false).map((k) => ({ value: k, label: SUB_LABEL[k] })), ...(hasRun ? [{ value: "beast", label: "Bestie" }] : [])]}
            onChange={(v) => update((st) => {
              const rs = { ...(st.runSub ?? {}) };
              if (v) rs[sid] = v as NonNullable<typeof runSub>; else delete rs[sid];
              const nr = { ...(st.noRun ?? {}) }; delete nr[sid];
              return unpinBeasts({ ...st, runSub: rs, noRun: nr }, (s) => s.id === sid);
            })} />
        </div>
      )}
        </section>
      )}
      {woche && (
        <section className="stack adjust-sec">
          <span className="field-label">Woche</span>
          {!doneRoles.has(sel.role) && <div className="day-mods" role="group" aria-label="Ausfall"><button className={`mod-chip ${mods?.skip ? "on" : ""}`} aria-pressed={!!mods?.skip} onClick={() => skip(!mods?.skip, mods?.grow)}>Fällt aus</button></div>}
          {mods?.skip && (days.length === 4 || mods.two || canTwo) && (
            <div className="stack">
              <span className="field-label">Ausgleich</span>
              <Seg value={mods.two ? "two" : mods.three ? "three" : "dense"} options={[
                { value: "dense", label: "Wichtigstes verteilen" },
                ...(days.length === 4 ? [{ value: "three", label: "Diese Woche nur drei Tage" }] : []),
                ...(canTwo || mods.two ? [{ value: "two", label: "Diese Woche nur zwei Tage" }] : []),
              ]}
                onChange={(v) => skip(true, false, v === "three", v === "two")} />
              <span className="muted small">{mods.two
                ? "Die Zwei-Tage-Form des Ordens: Alle vier Tage sind zu zwei verdichtet, nur halten, nicht aufbauen. Sie liegt auf den zwei offenen Tagen mit dem größten Abstand, je Tag 45 bis 75 Minuten. Die übrigen Tage fallen aus."
                : mods.three
                ? "Wie die Drei-Tage-Form des Ordens: Die Inhalte dieses Tages werden auf die offenen Tage der Woche eingearbeitet, mit Supersets und kürzeren Pausen; bis eine Stunde je Tag, darüber höchstens eine Viertelstunde länger."
                : "Notfall: Kernübungen wandern auf die Tage danach, jeder Muskel bleibt über der Erhaltung, der Rest entfällt."}</span>
            </div>
          )}
          {mods?.skip && !mods.three && !mods.two && lastOpen > 0 && (
            <label className="check small">
              <input type="checkbox" checked={!!mods.grow} onChange={(e) => skip(true, e.target.checked)} />
              <span>Andere Tage bis +15 Min</span>
            </label>
          )}
        </section>
      )}
      {changedToday && (
        <section className="stack adjust-sec">
          <span className="field-label">Zurücksetzen</span>
          <button className="btn small restore-btn" onClick={restoreToday}><span className="dot-changed" aria-hidden /> Heutigen Trainingstag wiederherstellen</button>
        </section>
      )}
    </div>
  ) : null;

  const doneCount = state.sessions.filter((s) => s.done).length;
  const backupAge = state.lastBackup ? daysBetween(state.lastBackup, today) : null;
  const needBackup = doneCount >= 3 && (backupAge == null || backupAge >= 14) && (state.autoBackup ?? "week") === "off";
  // Entlastungswoche: Vorschlag nach Rhythmus oder Signalen, nur für die laufende Woche und nie in Test- oder ohnehin leichten Wochen
  const advice = isCur && !test && !sysReduced && !entlastet ? deloadAdvice(state, block, week, today) : null;
  const ease = (v: "ja" | "nein") => update((st) => setDeload(st, block, week, v));
  // Kurz-Woche nach mindestens zwei Ausfällen (1.51.7)
  const opt = (f: typeof focus | null, d: { role: string }) => ({ role: d.role, optional: !!f?.roles[d.role]?.optional });
  const prevFocus = isCur && week > 1 ? focusFor(state, block, week - 1) : null;
  const swDecision = state.shortWeek?.[`${block.id}:${week}`];
  // Bei „Normal“ nicht mehr fragen; nach „kurz“ bleibt der Wechsel zum Wiedereinstieg möglich (1.51.9)
  const missed = isCur && !test && !sysReduced && !entlastet && swDecision !== "nein"
    ? missedSessions(state, block, week, days.map((d) => opt(focus, d)), prevFocus ? dayRoleMap(state, block, prevFocus, week - 1).map((d) => opt(prevFocus, d)) : []) : null;
  const openRoles = days.filter((d) => !doneRoles.has(d.role) && !focus.roles[d.role]?.skipped && !focus.roles[d.role]?.optional).map((d) => d.role);
  const reWin = reentryWindow(state);
  const reActive = !!reWin && today <= reWin.end;
  const missedTwo = !!missed && (missed.cur >= 2 || missed.prev >= 2) && openRoles.length > 0 && !reActive;
  const offerShort = missedTwo && !swDecision;
  const offerSwitch = missedTwo && swDecision === "ja";
  // Wiedereinstieg (1.51.8): rollend vier Tage ab der ersten Einheit, wie eine Entlastung
  // Wiedereinstieg statt kurzer Woche: die Kurz-Markierungen der offenen Einheiten fallen weg (Entlastung ersetzt sie)
  const startReentry = () => update((st) => {
    const dayAdj = { ...(st.dayAdj ?? {}) };
    if (swDecision === "ja") for (const r of openRoles) { const k = `${block.id}:${week}:${r}`; if (dayAdj[k]?.short) { const { short: _s, ...rest } = dayAdj[k]!; dayAdj[k] = rest; } }
    return unpinBeasts({ ...st, dayAdj, reentry: { from: today }, shortWeek: { ...(st.shortWeek ?? {}), [`${block.id}:${week}`]: "nein" } }, (s) => s.blockId === block.id && s.week === week);
  });
  const stopReentry = () => update((st) => unpinBeasts({ ...st, reentry: st.reentry ? { ...st.reentry, off: true } : undefined }, (s) => s.blockId === block.id && s.week === week));
  const shortWeek = (on: boolean) => update((st) => unpinBeasts(setShortWeek(st, block, week, openRoles, on), (s) => s.blockId === block.id && s.week === week));
  return (
    <div className="stack">
      {isCur && !test && !block.interviewed && baseFocus && slotEligible(baseFocus) && <Interview state={state} block={block} update={update} />}
      {needBackup && (
        <div className="note small row between wrap">
          <span>{backupAge == null ? "Noch keine Sicherung." : `Letzte Sicherung vor ${backupAge} Tagen.`} Deine Daten liegen nur auf diesem Gerät.</span>
          <button className="btn small" onClick={() => { exportState(state); update((st) => ({ ...st, lastBackup: today })); }}>Jetzt sichern</button>
        </div>
      )}
      {state.user.skills == null && state.user.level !== "einsteiger" && (
        <div className="note small">Tipp: Unter Setup › Können angeben, was sitzt – dann passen Übungen und Bestien.</div>
      )}
      {entlastet && isCur && (
        <div className="note small row between wrap">
          <span>Entlastungswoche: halbe Sätze, keine Bestien. Gewichte, Übungen und Tage bleiben, nächste Woche geht es normal weiter.</span>
          <button className="btn small" onClick={() => ease("nein")}>Weiter normal trainieren</button>
        </div>
      )}
      {isCur && reActive && (
        <div className="note small row between wrap">
          <span>Wiedereinstieg {reWin!.first ? `bis ${fmtDate(reWin!.end)}` : "ab der nächsten Einheit, vier Tage"}: halbe Sätze, gleiche Gewichte, keine Bestien.</span>
          <button className="btn small" onClick={stopReentry}>Normal weiter</button>
        </div>
      )}
      {offerSwitch && (
        <div className="note small row between wrap">
          <span>Kurze Woche läuft. Nach Krankheit passt oft ein Wiedereinstieg besser: vier Tage halbe Sätze, gleiche Gewichte, keine Bestien.</span>
          <button className="btn small" onClick={startReentry}>Stattdessen Wiedereinstieg</button>
        </div>
      )}
      {offerShort && (
        <div className="note small row between wrap">
          <span>{missed!.cur >= 2 ? `${missed!.cur} Einheiten fallen diese Woche aus.` : `Letzte Woche sind ${missed!.prev} Einheiten ausgefallen.`} Krank oder viel los? Eine kurze Woche mit weniger Volumen kann sinnvoll sein.</span>
          <span className="row">
            <button className="btn small primary" onClick={startReentry}>Wiedereinstieg</button>
            <button className="btn small" onClick={() => shortWeek(true)}>{missed!.cur >= 2 ? "Rest der Woche kurz" : "Diese Woche kurz"}</button>
            <button className="btn small" onClick={() => shortWeek(false)}>Normal</button>
          </span>
        </div>
      )}
      {advice && (advice.quiet ? (
        <div className="note small row between wrap deload-quiet">
          <span>Entlastung wäre dran. Dir geht es gut: weiter, oder trotzdem entlasten?</span>
          <span className="row">
            <button className="btn small" onClick={() => ease("nein")}>Weiter</button>
            <button className="btn small" onClick={() => ease("ja")}>Entlasten</button>
          </span>
        </div>
      ) : (
        <div className="note small row between wrap">
          <span>
            {`${advice.why === "rhythmus" ? "Entlastung wäre dran" : "Zeit für eine Entlastung"}: ${advice.signals.join(", ")}. `}
            Vorschlag: halbe Sätze, keine Bestien, Gewichte und Übungen bleiben.
          </span>
          <span className="row">
            <button className="btn small primary" onClick={() => ease("ja")}>Diese Woche entlasten</button>
            <button className="btn small" onClick={() => ease("nein")}>Normal weiter</button>
          </span>
        </div>
      ))}
      {/* 1.57: In der letzten Woche eines Ordens genau ein Vorschlag — den nächsten Orden nach Schwachstellen
          planen (der Assistent führt die Defizite mit). Nie automatisch, immer nur dieser Tipp. */}
      {isCur && !test && !extTest && curWeek === total && onOptimize && !state.optimizedFor?.includes(block.id) && (
        <div className="note small row between wrap">
          <span>Nächster Orden: nach Schwachstellen planen{deficitNames && deficitNames.length > 0 ? ` — aktuell ${deficitNames.slice(0, 3).join(", ")}` : ""}?</span>
          <button className="btn small primary" onClick={onOptimize}>Nach Schwachstellen planen</button>
        </div>
      )}
      <div className="card hero">
        <div className="hero-top">
          <div>
            <div className="hero-name">
              <div className="hero-focus">{focusName(baseFocus.id)}</div>
              {ravenOn(state) && <RavenBadge key={`${block.id}:${today}`} state={state} update={update} block={block} today={today} />}
            </div>
            {baseFocus.medley && <div className="muted small">Diese Woche: {focusName(focus.id)}</div>}
            <div className="compass muted small">
              {compass.klammer && <span className="compass-item"><KlammerIcon id={compass.klammer} size={14} />{klammerName(compass.klammer)}</span>}
              {/* Ernährung (1.65): der Kalorienmodus ist ein Link, er öffnet die Tipps für den ganzen Orden; die Tageskarte unter der Einheit entfällt */}
              {compass.kcal && <button className={`compass-item compass-link${nutri ? " on" : ""}`} onClick={() => setNutri((x) => !x)} aria-expanded={nutri} title={`Kalorien: ${KCAL_LABEL[compass.kcal]} – Ernährungstipps`}><Sign kind={compass.kcal} size={13} />{KCAL_LABEL[compass.kcal]}<span className="info-dot" aria-hidden>i</span></button>}
              {compass.load === "high" && <span className="compass-item warn" title="Diese Woche hohe Alltagslast: mehr geführte Übungen, Satzende-Techniken nur an Ergänzungen">Hohe Last</span>}
              {compass.load !== "high" && compass.dauer && <span className="compass-item warn" title="Mittlere Last schon seit Wochen: Dieser Orden läuft mit mehr geführten Übungen">Dauerlast</span>}
            </div>
          </div>
          <div className="week-nav">
            <button onClick={() => go(week - 1)} disabled={week <= 1} aria-label="Vorige Woche">‹</button>
            <div className="hero-week" aria-label={`Woche ${Math.min(week, total)} von ${total}`}><span className="wk-word">Woche </span>{Math.min(week, total)}<span className="muted">/{total}</span></div>
            <button onClick={() => go(week + 1)} disabled={week >= total} aria-label="Nächste Woche">›</button>
          </div>
        </div>
        {nutri && compass.kcal && <div className="nutri-panel"><NutritionList tips={orderTips(baseFocus, compass.kcal, bodyweightOf(state))} /></div>}
        <div className="progress"><div style={{ width: `${Math.min(100, (100 * week) / total)}%` }} /></div>
        {(!isCur || ahead || test || deload || beforeTest || entlastet) && <div className="tags">
          {isCur && ahead && <span className="tag teal">Vorwoche geschafft · weiter ab {fmtDate(weekStart)}</span>}
          {!isCur && <span className="tag amber">{future ? "Vorschau" : "vergangen"} · ab {fmtDate(weekStart)}</span>}
          {test && <span className="tag teal">Testwoche</span>}
          {entlastet && <span className="tag teal">Entlastungswoche</span>}
          {deload && <span className="tag">Entlastung −1 Satz</span>}
          {!deload && beforeTest && !entlastet && <span className="tag">Zuspitzung vor der Testwoche</span>}
        </div>}
        {comeback && <div className="note small">Willkommen zurück. Nach {pauseDays} Tagen Pause läuft diese Woche mit −1 Satz, und Gewichte starten etwas leichter. Ab nächster Woche geht es normal weiter.</div>}
        {!isCur && <button className="btn ghost small back-now" onClick={() => go(curWeek)}>Zur aktuellen Woche</button>}
      </div>


      {(
        <>
          <div className="days">
            {days.map((d) => {
              const r = focus.roles[d.role];
              const p = state.equipment.find((e) => e.id === pidOf(d));
              const done = doneRoles.has(d.role);
              return (
                <button key={d.day} title={r?.name} className={`day-btn ${sel?.day === d.day ? "on" : ""} ${done ? "done" : ""} ${isCur && inWeek && d.day === todayWd ? "today" : ""}`} onClick={() => setPick(d.day)}>
                  <span className="day">{d.day}</span>
                  <span className="day-mark" aria-hidden>{r?.skipped ? "×" : done ? "✓" : "·"}</span>
                  {/* Fokus und Ort stehen in der Zeile unter den Knöpfen; hier nur für Screenreader und Suche */}
                  <span className="sr-only">{r?.name ?? d.role} · {r?.skipped ? "fällt aus" : `${p?.name ?? "?"}${r && weaponTag(r.blocks) ? ` · ${weaponTag(r.blocks)}` : ""}`}</span>
                </button>
              );
            })}
          </div>
          {sel && skipped ? (
            <div className="stack">
              <div className="card stack skip-card">
                <div className="row between wrap"><h2>{role0!.name} fällt aus</h2>{adjustButton}</div>
                {adjustPanel}
                {skipped.moved.length > 0 && <div className="stack"><span className="field-label">Wandert in die Woche</span><ul className="small">{skipped.moved.map((m) => <li key={m}>{m}</li>)}</ul></div>}
                {skipped.dropped.length > 0 && <div className="muted small">Entfällt: {skipped.dropped.join(", ")}</div>}
                {skipped.unresolved.length > 0 && <div className="note small">Reicht nicht ganz: {skipped.unresolved.join(" · ")}</div>}
                {skipped.note && <div className="muted small">{skipped.note}</div>}
                {skipped.by && skipped.by !== sel.role
                  ? <button className="btn small" onClick={() => update((st) => unpinBeasts(setSkip(st, block, week, skipped.by!, false), weekMatch))}>Wieder die normale Woche</button>
                  : <button className="btn small" onClick={() => skip(false)}>Doch trainieren</button>}
              </div>
            </div>
          ) : sel && profile && future ? (
            <SessionPreview state={state} update={update} block={block} focus={focus} week={week} roleKey={sel.role} profile={profile} date={dateFor(sel.day)} dayDate={addDays(weekStart, WEEKDAYS.indexOf(sel.day))} reduced={reduced} modsLabel={modsLabel} titleAction={adjustButton} headPanel={adjustPanel} />
          ) : sel && profile ? (
            <SessionView key={sessionId(block.id, week, sel.role) + profile.id} state={state} update={update} block={block} focus={focus} week={week} roleKey={sel.role} profile={profile} date={dateFor(sel.day)} reduced={reduced} modsLabel={modsLabel} titleAction={adjustButton} headPanel={adjustPanel} />
          ) : (
            <div className="card muted">Kein Trainingstag eingerichtet oder Equipment-Profil fehlt. Unter Setup den Wochenplan prüfen.</div>
          )}
        </>
      )}
    </div>
  );
}
