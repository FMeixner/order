/* Deine Woche: je Wochentag Ort, gemerkte Anpassung und Einheit. In der Ordensübergabe auch den nächsten Orden vorplanen. */
import { useState } from "react";
import { blockWeeks, defaultRoles, focusName, fmtDate, freezeStartedWeek, rolesFor, scheduleFor, trainingDays, weekFrozen, weekInBlock } from "../engine/plan";
import { focusFor } from "../engine/weekplan";
import { dayTargetOf, setDayCount, setWeekPlace, snapshotWeekPlan, weekTransitionWindow } from "../engine/transition";
import type { AppState, Block, PlanBlock, Role, Weekday } from "../types";
import { WEEKDAYS } from "../types";
import { Collapse, Seg } from "./common";
import { unpinBeasts } from "./session/items";

type Update = (fn: (s: AppState) => AppState) => void;

/** Kurzbeschreibung einer Einheit für die Auswahl (1.88): die ersten zwei Kraftübungen, Kernübungen zuerst */
function roleHint(r: Role): string {
  const slots = r.blocks.flatMap((b: Block) => (b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : b.type === "contrast" ? [b.heavy] : []));
  const names = [...slots.filter((x) => x.core), ...slots.filter((x) => !x.core)].map((x) => x.name);
  return [...new Set(names)].slice(0, 2).join(", ");
}

export function WeekCard({ state, update, today }: { state: AppState; update: Update; today: string }) {
  const win = weekTransitionWindow(state, today);
  const [choice, setChoice] = useState<string | null>(null);
  const options = [win.current, win.next].filter((b): b is PlanBlock => !!b);
  const block = (win.show ? options.find((b) => b.id === choice) : null) ?? win.defaultBlock ?? win.current;
  const preview = !!block && !!win.next && block.id === win.next.id && win.current?.id !== win.next.id;
  const week = block ? (block.start > today ? 1 : Math.max(1, weekInBlock(block, today))) : 1;
  // Angebrochene, eingefrorene Woche (1.88): Das Setup zeigt die neue Einteilung, die ab der nächsten Woche gilt
  const frozenNow = !!block && !!weekFrozen(state, block, week);
  const planWeek = frozenNow && block && week < blockWeeks(block) ? week + 1 : week;
  const focus = block ? focusFor(state, block, planWeek) : null;
  const own = !!block?.schedule && Object.values(block.schedule).some(Boolean);
  const schedule = scheduleFor(state, block);
  const days = block ? trainingDays(state, block) : trainingDays(state);
  const roles = block && focus ? rolesFor(state, block, focus) : [];
  const flags = state.dayFlags ?? {};
  const count = days.length;
  const target = block ? dayTargetOf(state, block, win.current) : count;
  const full = count >= target;
  // Jede Umstellung friert eine angebrochene Woche vorher ein (1.88)
  const edit = (fn: (s: AppState) => AppState) => update((st) => fn(freezeStartedWeek(st, win.current, today)));
  // Auswahl nur aus der Form der gewählten Tageszahl; eine eigene Verteilung bleibt wählbar
  const formKeys = focus ? [...new Set([...defaultRoles(focus, count), ...roles])].filter((k) => focus.roles[k]) : [];

  // Schwerpunkt-Tage und Tages-Flags bleiben bewusst global, auch während der Vorplanung.
  const allDays = trainingDays(state);
  // Ohne explizite Liste sind alle Wochentage erlaubt. In der Vorplanung können andere Tage trainieren als global,
  // deshalb wird dort gegen alle sieben Tage geschaltet statt gegen nur die gegenwärtigen globalen Trainingstage.
  const sharpenUniverse = preview ? WEEKDAYS : allDays;
  const shDays = state.sharpenDays ?? sharpenUniverse;
  const toggleSharpen = (d: Weekday) => update((st) => {
    const universe = preview ? WEEKDAYS : trainingDays(st);
    const cur = st.sharpenDays ?? universe;
    const next = cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d];
    return { ...st, sharpenDays: universe.every((x) => next.includes(x)) ? undefined : next };
  });
  const setPlace = (d: Weekday, pid: string) => block && edit((st) => setWeekPlace(st, block, win.current, d, pid));
  // Einheit eines Tages wählen: steht sie schon an einem anderen Tag, tauschen die beiden
  const setRole = (i: number, role: string) => block && edit((st) => {
    const prepared = snapshotWeekPlan(st, block, win.current);
    const r = [...roles];
    const j = r.indexOf(role);
    if (j >= 0) r[j] = r[i];
    r[i] = role;
    return unpinBeasts({ ...prepared, roleOrder: { ...prepared.roleOrder, [block.id]: r } }, (s) => s.blockId === block.id);
  });
  const clearSchedule = () => block && edit((st) => ({ ...st, plan: st.plan.map((b) => b.id === block.id ? { ...b, schedule: undefined } : b) }));
  const meta = [`${count} Tage`, ...WEEKDAYS.filter((d) => flags[d]).map((d) => `${d} ${[flags[d]!.short && "kurz", flags[d]!.quiet && "leise", flags[d]!.tight && "eng"].filter(Boolean).join("+")}`)].join(" · ");

  return (
    <Collapse title="Deine Woche" meta={meta}>
      <div className="stack week-card">
        {win.show && win.current && win.next && block && (
          <Seg value={block.id} options={[
            { value: win.current.id, label: `${focusName(win.current.focusId)} · bis ${fmtDate(win.current.end)}` },
            { value: win.next.id, label: `${focusName(win.next.focusId)} · ab ${fmtDate(win.next.start)}` },
          ]} onChange={setChoice} />
        )}
        {block && (
          <div className="stack">
            <Seg value={String(target)} options={[2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n} Tage` }))}
              onChange={(v) => update((st) => setDayCount(st, block, win.current, Number(v), today))} />
            {count < target && <p className="muted small">Noch {target - count} {target - count === 1 ? "Tag" : "Tage"} mit Ort wählen.</p>}
            {frozenNow && <p className="muted small">Neue Zahl der Tage: Diese Woche bleibt, wie sie geplant war, die neue Einteilung gilt ab nächster Woche.</p>}
          </div>
        )}
        {WEEKDAYS.map((d) => {
          const pid = schedule[d];
          const i = days.indexOf(d);
          return (
            <div key={d} className="week-day">
              <div className="week-row">
                <span className="day">{d}</span>
                <select value={pid ?? ""} onChange={(e) => setPlace(d, e.target.value)} aria-label={`Ort am ${d}`}>
                  <option value="">kein Training</option>
                  {state.equipment.map((p) => <option key={p.id} value={p.id} disabled={!pid && full}>{p.name}</option>)}
                </select>
                {pid && (
                  <button className={`mod-chip small ${shDays.includes(d) ? "on" : ""}`} aria-pressed={shDays.includes(d)} title="Schwerpunkt an diesem Tag erlaubt" onClick={() => toggleSharpen(d)}>Schwerpunkt</button>
                )}
                {pid && (flags[d]?.short || flags[d]?.quiet || flags[d]?.tight) && (
                  <span className="muted small week-fixed" title="Fixiert im Anpassen-Menü der Einheit">{[flags[d]?.short && "kurz", flags[d]?.quiet && "leise", flags[d]?.tight && "eng"].filter(Boolean).join(" · ")}</span>
                )}
              </div>
              {focus && i >= 0 && roles[i] && (
                <select className="week-role" value={roles[i]} onChange={(e) => setRole(i, e.target.value)} aria-label={`Einheit am ${d}`}>
                  {formKeys.map((k) => { const h = roleHint(focus.roles[k]); return <option key={k} value={k}>{focus.roles[k].name}{h ? ` (${h})` : ""}</option>; })}
                </select>
              )}
            </div>
          );
        })}
        <p className="muted small">
          {count < 2 ? "Die Orden brauchen mindestens 2 Trainingstage. " : ""}
          „Schwerpunkt“: an welchen Tagen Schwerpunkt-Karte und „Mehr vom Ordensziel“ landen dürfen (z. B. nicht am kurzen Tag). „kurz“, „leise“ und „eng“ (kein Platz) fixierst du im Anpassen-Menü der Einheit.
          {focus && block ? (preview ? ` Änderungen gelten nur für ${focusName(block.focusId)}.` : ` Einheiten gelten für ${focusName(focus.id)}; wählst du eine doppelt, tauschen die Tage.`) : ""}
          {preview ? " Schwerpunkt-Tage und Tages-Flags gelten allgemein." : ""}
        </p>
        {block && own && (
          <button className="btn ghost small" onClick={clearSchedule}>Wie allgemeiner Wochenplan</button>
        )}
        {block && state.roleOrder[block.id] && (
          <button className="btn ghost small" onClick={() => edit((st) => { const ro = { ...st.roleOrder }; delete ro[block.id]; return unpinBeasts({ ...st, roleOrder: ro }, (s) => s.blockId === block.id); })}>Einheiten wie im Orden verteilen</button>
        )}
      </div>
    </Collapse>
  );
}
