/* Freelancer einrichten (2.5): feste Einheiten eintragen, ein oder zwei Ziele wählen, Vorschlag für die freien Tage ansehen. */
import { useMemo, useState } from "react";
import { EXERCISES } from "../data";
import { fillUnits, fixedSets, FREE_GOALS, freelanceFocus, freelanceRoles, unitMinutes, withOwn } from "../engine/freelance";
import { musclesOf } from "../engine/muscles";
import { isOwnExercise, registerOwn } from "../engine/own";
import { scheduleFor, trainingDays } from "../engine/plan";
import { fillFor, withFill } from "../engine/pools";
import { resolveSlot } from "../engine/resolve";
import { uid } from "../store";
import type { AppState, AxisId, Block, Equip, OwnExercise, OwnItem, OwnPlan, OwnUnit, PlanBlock, Weekday } from "../types";
import { BodyMap } from "./BodyMap";
import { Check, Field, Seg } from "./common";
import { ExternalForm } from "./ExternalPlan";
import { NumInput } from "./NumInput";
import { skillSet } from "./session/ctx";

const DAY: Record<Weekday, string> = { Mo: "Montag", Di: "Dienstag", Mi: "Mittwoch", Do: "Donnerstag", Fr: "Freitag", Sa: "Samstag", So: "Sonntag" };
const EQUIP: [Equip, string][] = [["bodyweight", "Körpergewicht"], ["dumbbell", "Kurzhantel"], ["barbell", "Langhantel"], ["kettlebell", "Kettlebell"], ["cable", "Kabel"], ["machine", "Maschine"], ["band", "Band"]];
/** Vorschläge für die Körperkarte (Setzung), alles änderbar */
const SPORTS: Record<string, Record<string, number>> = {
  Fußball: { Quadrizeps: 1, Beinbeuger: 1, Waden: 1, Gesäß: 0.5, Rumpf: 0.5 }, Schwimmen: { Rücken: 1, Schultern: 1, Brust: 0.5, Trizeps: 0.5, Rumpf: 0.5 },
  Klettern: { Rücken: 1, Unterarme: 1, Bizeps: 1, Schultern: 0.5, Rumpf: 0.5 }, Tennis: { Schultern: 1, Waden: 1, Quadrizeps: 0.5, Unterarme: 0.5, Rumpf: 0.5 },
  Radfahren: { Quadrizeps: 1, Gesäß: 1, Waden: 0.5 }, Kampfsport: { Schultern: 1, Rumpf: 1, Quadrizeps: 0.5, Waden: 0.5 },
};
const EFFORT = [{ value: "1", label: "leicht" }, { value: "2", label: "mittel" }, { value: "3", label: "hart" }];
const RUNS: Record<string, string> = { hart: "Laufintervall", ruhig: "Ruhiger Lauf" };
const label = (b: Block): string => (b.type === "beast" ? "Bestie" : b.type === "module" ? (b.module === "run" ? RUNS[b.variant] ?? "Lauf" : b.module === "flow" ? "Beweglichkeit" : "Skill-Karte") : "");
const newUnit = (kind: OwnUnit["kind"], day: Weekday): OwnUnit => ({ id: uid("u"), name: kind === "sport" ? "" : "Personal Training", day, kind, items: [], ...(kind === "sport" ? { minutes: 60, effort: 2 as const, prep: false } : { prep: true }) });

type Props = { state: AppState; update: (fn: (s: AppState) => AppState) => void; block: PlanBlock; today: string; onClose: () => void };
/** Eigene feste Einheiten oder ein fremder Plan (2.8) */
export function Freelance(props: Props) {
  const [mode, setMode] = useState<"units" | "plan">(props.block.own?.external ? "plan" : "units");
  return (
    <div className="stack">
      <Seg value={mode} options={[{ value: "units", label: "Feste Einheiten" }, { value: "plan", label: "Fremder Plan" }]} onChange={(v) => setMode(v as "units" | "plan")} />
      {mode === "plan" ? <ExternalForm {...props} /> : <Units {...props} />}
    </div>
  );
}

function Units({ state, update, block, today, onClose }: { state: AppState; update: (fn: (s: AppState) => AppState) => void; block: PlanBlock; today: string; onClose: () => void }) {
  const days = trainingDays(state, block);
  // Beim ersten Mal die Angaben der letzten Freelancer-Phase übernehmen
  const start = block.own ?? [...state.plan].filter((b) => b.own).sort((a, b) => b.start.localeCompare(a.start))[0]?.own;
  const [units, setUnits] = useState<OwnUnit[]>(start?.units ?? []);
  const [goals, setGoals] = useState<AxisId[]>(start?.goals ?? []);
  const [extra, setExtra] = useState<Record<string, OwnExercise>>({});
  const [edit, setEdit] = useState<OwnUnit | null>(null);
  const free = days.filter((d) => !units.some((u) => u.day === d));
  const own: OwnPlan = useMemo(() => ({ units, goals, days }), [units, goals, days.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const fills = useMemo(() => fillUnits(own), [own]);
  const homeless = units.filter((u) => !days.includes(u.day));
  const save = () => {
    update((s) => {
      const { [block.id]: _o, ...roleOrder } = s.roleOrder; void _o;
      return { ...s, roleOrder, ownExercises: { ...(s.ownExercises ?? {}), ...extra }, plan: s.plan.map((b) => (b.id === block.id ? withOwn(b, own, s) : b)) };
    });
    onClose();
  };
  if (edit) return <UnitEditor unit={edit} days={days.filter((d) => d === edit.day || free.includes(d))} onCancel={() => setEdit(null)}
    onDelete={units.some((u) => u.id === edit.id) ? () => { setUnits(units.filter((u) => u.id !== edit.id)); setEdit(null); } : undefined}
    onSave={(u, defs) => { registerOwn(defs); setExtra({ ...extra, ...defs }); setUnits(units.some((x) => x.id === u.id) ? units.map((x) => (x.id === u.id ? u : x)) : [...units, u]); setEdit(null); }} />;
  const toggle = (g: AxisId) => setGoals(goals.includes(g) ? goals.filter((x) => x !== g) : [...goals, g].slice(-2));
  const cover = fixedSets(units), sport = units.filter((u) => u.kind === "sport");
  const heat: Record<string, number> = Object.fromEntries(Object.entries(cover).map(([m, n]) => [m, Math.min(1, n / 9)]));
  for (const u of sport) for (const [m, v] of Object.entries(musclesOf(u.name))) heat[m] = Math.min(1, (heat[m] ?? 0) + v * 0.5);
  return (
    <div className="stack freelance">
      <div className="block-label teal">1 · Feste Einheiten</div>
      <p className="muted small">Personal Training, Reha, Verein: Die App ändert daran nichts und plant drum herum. Bleibt in einer Einheit Zeit, kann sie auffüllen.</p>
      {[...units].sort((a, b) => days.indexOf(a.day) - days.indexOf(b.day)).map((u) => (
        <button key={u.id} className="list-row" onClick={() => setEdit(u)}>
          <strong>{DAY[u.day]} · {u.name}</strong>
          <span className="muted small">{u.kind === "sport" ? `${u.minutes} Min, ${EFFORT[(u.effort ?? 2) - 1].label}` : u.items.map((x) => x.name).join(", ") || "noch keine Übungen"}</span>
          {u.fill ? <span className="muted small">{fills[u.id]?.length ? `Ergänzt: ${fills[u.id].map((s) => s.name).join(", ")}` : `Auffüllen bis ${u.fill} Min: ${u.fill - unitMinutes(u) < 5 ? "keine Restzeit" : "die Woche ist schon gedeckt"}`}</span> : null}
        </button>
      ))}
      {homeless.length > 0 && <div className="note small">{homeless.map((u) => DAY[u.day]).join(", ")} ist gerade kein Trainingstag. Die Einheit rückt auf den nächsten freien Tag. Trainingstage stellst du unter Setup › Deine Woche ein.</div>}
      {free.length > 0
        ? <div className="row wrap"><button className="btn small" onClick={() => setEdit(newUnit("training", free[0]))}>+ Einheit mit Übungen</button><button className="btn small" onClick={() => setEdit(newUnit("sport", free[0]))}>+ Sporttermin</button></div>
        : <p className="muted small">Alle Trainingstage sind belegt. Mehr Tage stellst du unter Setup › Deine Woche ein.</p>}
      {units.length > 0 && <><BodyMap value={heat} /><p className="muted small">So stark belasten deine festen Einheiten die Muskeln.</p></>}

      <div className="block-label teal">2 · Ziele für freie Tage und Restzeit</div>
      <div className="chips">
        {FREE_GOALS.map((g) => { const i = goals.indexOf(g.id); return <button key={g.id} className={i >= 0 ? "on" : ""} aria-pressed={i >= 0} onClick={() => toggle(g.id)}>{i >= 0 && goals.length > 1 ? `${i + 1}. ` : ""}{g.name}</button>; })}
      </div>
      <p className="muted small">Ein oder zwei Ziele. Das erste zählt mehr. Ausdauer, Beweglichkeit und alle Grundmuster hält die App ohnehin.</p>

      <div className="block-label teal">3 · Deine Woche</div>
      {goals.length ? <Preview state={state} block={block} own={own} /> : <p className="muted small">Wähl ein Ziel, dann steht hier der Vorschlag.</p>}
      <div className="sticky-actions">
        <button className="btn ghost" onClick={onClose}>Abbrechen</button>
        <button className="btn primary" disabled={!goals.length} onClick={save}>{block.start <= today ? "Ab jetzt so trainieren" : "Speichern"}</button>
      </div>
    </div>
  );
}

function Preview({ state, block, own }: { state: AppState; block: PlanBlock; own: OwnPlan }) {
  const rows = useMemo(() => {
    const raw = freelanceFocus(own), f = withFill(raw, fillFor(raw, state, block.start)), sch = scheduleFor(state, block), sk = skillSet(state);
    return freelanceRoles(raw, own, own.days).map((k, i) => {
      const r = f.roles[k], p = state.equipment.find((e) => e.id === sch[own.days[i]]);
      const names = r.blocks.map((b) => (b.type === "single" && b.slot.kind === "timer" ? `${b.slot.minutes} Min` : b.type === "single" ? (p ? resolveSlot(b.slot, p, false, undefined, sk)?.name : b.slot.name) : label(b))).filter(Boolean);
      return { day: own.days[i], name: r.name, fixed: !!r.own, names: [...new Set(names)], place: p?.name };
    });
  }, [state, block, own]);
  return (
    <div className="stack tight">
      {rows.map((r) => (
        <div key={r.day} className="list-row still">
          <strong>{DAY[r.day]} · {r.name}{r.fixed && <span className="tag teal">fest</span>}</strong>
          <span className="muted small">{r.names.join(", ")}</span>
        </div>
      ))}
      {rows.some((r) => !r.fixed) && <p className="muted small">In der Woche kommt noch der Sockel dazu, etwa Ausdauer oder ein fehlendes Grundmuster. Jede Übung der freien Tage kannst du im Training tauschen.</p>}
    </div>
  );
}

function UnitEditor({ unit, days, onSave, onCancel, onDelete }: { unit: OwnUnit; days: Weekday[]; onSave: (u: OwnUnit, defs: Record<string, OwnExercise>) => void; onCancel: () => void; onDelete?: () => void }) {
  const [u, setU] = useState(unit);
  const [defs, setDefs] = useState<Record<string, OwnExercise>>({});
  const [body, setBody] = useState<Record<string, number>>(unit.kind === "sport" && unit.name ? { ...musclesOf(unit.name) } : {});
  const [q, setQ] = useState("");
  const [make, setMake] = useState<{ name: string; equip: Equip; muscles: Record<string, number> } | null>(null);
  const sport = u.kind === "sport";
  const hits = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t.length < 2 ? [] : Object.keys(EXERCISES).filter((n) => n.toLowerCase().includes(t) && EXERCISES[n].equip !== "none").sort((a, b) => a.toLowerCase().indexOf(t) - b.toLowerCase().indexOf(t) || a.length - b.length).slice(0, 8);
  }, [q]);
  const set = (i: number, x: Partial<OwnItem>) => setU({ ...u, items: u.items.map((y, j) => (j === i ? { ...y, ...x } : y)) });
  const add = (name: string) => { setU({ ...u, items: [...u.items, { id: uid("x"), name, sets: 3, reps: "8-12", rest: 90 }] }); setQ(""); };
  const move = (i: number, d: number) => { const a = [...u.items]; [a[i], a[i + d]] = [a[i + d], a[i]]; setU({ ...u, items: a }); };
  const badReps = (x: OwnItem) => !x.hold && !/^\d+(\s*[-–]\s*\d+)?$/.test((x.reps ?? "").trim());
  const ready = u.name.trim() && (sport ? Object.keys(body).length > 0 && (u.minutes ?? 0) > 0 : u.items.length > 0 && u.items.every((x) => x.sets > 0 && !badReps(x)));
  const done = () => {
    let name = u.name.trim(); const d = { ...defs };
    if (sport) { if (EXERCISES[name] && !isOwnExercise(name)) name += " (Termin)"; d[name] = { equip: "none", muscles: body, sport: u.effort ?? 2 }; }
    onSave({ ...u, name, items: u.items.map((x) => (x.hold ? { ...x, reps: undefined } : { ...x, reps: x.reps!.replace(/\s/g, "").replace("–", "-") })) }, d);
  };
  return (
    <div className="stack freelance">
      {sport && (
        <div className="chips">{Object.keys(SPORTS).map((n) => <button key={n} className={u.name === n ? "on" : ""} onClick={() => { setU({ ...u, name: n }); setBody({ ...SPORTS[n] }); }}>{n}</button>)}</div>
      )}
      <Field label={sport ? "Sportart" : "Name"}><input type="text" value={u.name} placeholder={sport ? "z. B. Handball" : "z. B. Personal Training"} onChange={(e) => setU({ ...u, name: e.target.value })} /></Field>
      <Field label="Tag"><Seg value={u.day} options={[...new Set([u.day, ...days])].map((d) => ({ value: d, label: d }))} onChange={(day) => setU({ ...u, day })} /></Field>
      {sport ? (
        <>
          <Field label="Minuten"><NumInput value={u.minutes} onChange={(v) => setU({ ...u, minutes: v ?? undefined })} aria-label="Minuten" /></Field>
          <Field label="Anstrengung"><Seg value={String(u.effort ?? 2)} options={EFFORT} onChange={(v) => setU({ ...u, effort: Number(v) as 1 | 2 | 3 })} /></Field>
          <div className="stack tight"><span className="field-label">Was wird belastet?</span><span className="muted small">Antippen: einmal stark, zweimal etwas, dreimal aus.</span></div>
          <BodyMap value={body} onChange={setBody} />
        </>
      ) : (
        <>
          {u.items.map((x, i) => (
            <div key={x.id ?? i} className="card stack tight own-item">
              <div className="row between"><strong>{x.name}</strong>
                <span className="row">
                  <button className="btn ghost small" disabled={!i} onClick={() => move(i, -1)} aria-label={`${x.name} nach oben`}>↑</button>
                  <button className="btn ghost small" disabled={i === u.items.length - 1} onClick={() => move(i, 1)} aria-label={`${x.name} nach unten`}>↓</button>
                  <button className="btn ghost small" onClick={() => setU({ ...u, items: u.items.filter((_, j) => j !== i) })} aria-label={`${x.name} entfernen`}>✕</button>
                </span>
              </div>
              <Seg value={x.hold ? "hold" : "reps"} options={[{ value: "reps", label: "Wiederholungen" }, { value: "hold", label: "Halten" }]} onChange={(v) => set(i, v === "hold" ? { hold: 30 } : { hold: undefined, reps: x.reps ?? "8-12" })} />
              <div className="own-dose">
                <Field label="Sätze"><NumInput value={x.sets} onChange={(v) => set(i, { sets: Math.max(0, Math.min(10, Math.round(v ?? 0))) })} aria-label={`Sätze ${x.name}`} /></Field>
                {x.hold ? <Field label="Sekunden"><NumInput value={x.hold} onChange={(v) => set(i, { hold: Math.max(1, Math.round(v ?? 1)) })} aria-label={`Sekunden ${x.name}`} /></Field>
                  : <Field label="Wdh"><input type="text" inputMode="text" value={x.reps ?? ""} placeholder="8-12" aria-label={`Wiederholungen ${x.name}`} aria-invalid={badReps(x)} onChange={(e) => set(i, { reps: e.target.value })} /></Field>}
                <Field label="Pause (s)"><NumInput value={x.rest ?? 90} onChange={(v) => set(i, { rest: Math.max(0, Math.round(v ?? 0)) })} aria-label={`Pause ${x.name}`} /></Field>
              </div>
              {badReps(x) && <span className="muted small warn">Eine Zahl oder ein Bereich, etwa 10 oder 8-12.</span>}
              <Check checked={!!x.progress} onChange={(v) => set(i, { progress: v || undefined })} label="Steigerung durch die App vorschlagen" />
            </div>
          ))}
          {make ? (
            <div className="card stack tight">
              <strong>Eigene Übung: {make.name}</strong>
              <Field label="Gerät"><select value={make.equip} onChange={(e) => setMake({ ...make, equip: e.target.value as Equip })}>{EQUIP.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
              <span className="muted small">Muskeln antippen: einmal Hauptmuskel, zweimal mitbeteiligt, dreimal aus.</span>
              <BodyMap value={make.muscles} onChange={(muscles) => setMake({ ...make, muscles })} />
              <div className="row"><button className="btn ghost small" onClick={() => setMake(null)}>Abbrechen</button>
                <button className="btn primary small" disabled={!Object.keys(make.muscles).length} onClick={() => { const d = { [make.name]: { equip: make.equip, muscles: make.muscles } }; registerOwn(d); setDefs({ ...defs, ...d }); add(make.name); setMake(null); }}>Übung anlegen</button></div>
            </div>
          ) : (
            <div className="stack tight">
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Übung hinzufügen: Name suchen" aria-label="Übung suchen" />
              {hits.map((n) => <button key={n} className="list-row" onClick={() => add(n)}>{n}</button>)}
              {q.trim().length >= 2 && !EXERCISES[q.trim()] && <button className="list-row" onClick={() => setMake({ name: q.trim(), equip: "bodyweight", muscles: {} })}>„{q.trim()}“ als eigene Übung anlegen</button>}
            </div>
          )}
        </>
      )}
      <Check checked={u.prep ?? !sport} onChange={(prep) => setU({ ...u, prep })} label="Warm-up und Cool-down der App dazu" />
      {!sport && <Check checked={u.fill != null} onChange={(on) => setU({ ...u, fill: on ? Math.max(60, unitMinutes(u) + 15) : undefined })} label="Restzeit auffüllen" />}
      {!sport && u.fill != null && (
        <div className="stack tight">
          <Field label="Bis zu Minuten"><NumInput value={u.fill} onChange={(v) => setU({ ...u, fill: Math.max(0, Math.min(180, Math.round(v ?? 0))) })} aria-label="Auffüllen bis Minuten" /></Field>
          <span className="muted small">Deine Übungen brauchen etwa {unitMinutes(u)} Min. Die App hängt höchstens zwei Übungen an: was der Woche für deine Ziele noch fehlt.</span>
        </div>
      )}
      {!make && <div className="sticky-actions">
        {onDelete && <button className="btn danger" onClick={onDelete}>Löschen</button>}
        <button className="btn ghost" onClick={onCancel}>Zurück</button>
        <button className="btn primary" disabled={!ready} onClick={done}>Fertig</button>
      </div>}
    </div>
  );
}
