/* Freelancer (2.5, seit 2.9 als Interview; Friedrich 27.12.2026): eine Frage je Schritt, am Ende steht die Woche.
   Erst, wer welchen Tag plant, dann je Quelle von außen: Name, Genauigkeit, Inhalt, Auffüllen. Danach, worauf Order an seinen Tagen achtet.
   Die Übersicht am Ende ist zugleich der Ort zum Ändern: Antippen springt zur Frage zurück. */
import { useEffect, useMemo, useRef, useState } from "react";
import { EXERCISES } from "../data";
import { balanceGoals, fillUnits, FREE_GOALS, freelanceFocus, freelanceRoles, sourcesOf, unitMinutes, unitsOf, withOwn, type Detail, type Source } from "../engine/freelance";
import { registerOwn } from "../engine/own";
import { addDays, blockWeeks, fmtDate, scheduleFor, weekInBlock } from "../engine/plan";
import { fillFor, withFill } from "../engine/pools";
import { resolveSlot } from "../engine/resolve";
import { resizeBlock } from "../engine/stack";
import { uid } from "../store";
import { WEEKDAYS, type AppState, type AxisId, type Block, type Equip, type OwnExercise, type OwnItem, type OwnPlan, type PlanBlock, type Weekday } from "../types";
import { BodyMap } from "./BodyMap";
import { Check, Field, Seg } from "./common";
import { NumInput } from "./NumInput";
import { skillSet } from "./session/ctx";

const DAY: Record<Weekday, string> = { Mo: "Montag", Di: "Dienstag", Mi: "Mittwoch", Do: "Donnerstag", Fr: "Freitag", Sa: "Samstag", So: "Sonntag" };
const EQUIP: [Equip, string][] = [["bodyweight", "Körpergewicht"], ["dumbbell", "Kurzhantel"], ["barbell", "Langhantel"], ["kettlebell", "Kettlebell"], ["cable", "Kabel"], ["machine", "Maschine"], ["band", "Band"]];
/** Muskelkarten zum Antippen (Setzung), alles änderbar */
const FULL = { Brust: 1, Rücken: 1, Schultern: 1, Quadrizeps: 1, Beinbeuger: 1, Gesäß: 1, Rumpf: 1, Bizeps: 0.5, Trizeps: 0.5, Waden: 0.5 };
const MAPS: [string, Record<string, number>][] = [["Ganzer Körper", FULL], ["Oberkörper", { Brust: 1, Rücken: 1, Schultern: 1, Bizeps: 1, Trizeps: 1, Rumpf: 0.5 }], ["Unterkörper", { Quadrizeps: 1, Beinbeuger: 1, Gesäß: 1, Waden: 1, Rumpf: 0.5 }]];
const SPORTS: Record<string, Record<string, number>> = {
  Fußball: { Quadrizeps: 1, Beinbeuger: 1, Waden: 1, Gesäß: 0.5, Rumpf: 0.5 }, Schwimmen: { Rücken: 1, Schultern: 1, Brust: 0.5, Trizeps: 0.5, Rumpf: 0.5 },
  Klettern: { Rücken: 1, Unterarme: 1, Bizeps: 1, Schultern: 0.5, Rumpf: 0.5 }, Tennis: { Schultern: 1, Waden: 1, Quadrizeps: 0.5, Unterarme: 0.5, Rumpf: 0.5 },
  Radfahren: { Quadrizeps: 1, Gesäß: 1, Waden: 0.5 }, Kampfsport: { Schultern: 1, Rumpf: 1, Quadrizeps: 0.5, Waden: 0.5 },
};
const LEVELS: { value: "0" | "1" | "3"; label: string }[] = [{ value: "0", label: "–" }, { value: "1", label: "etwas" }, { value: "3", label: "viel" }];
const EFFORT = [{ value: "1", label: "leicht" }, { value: "2", label: "mittel" }, { value: "3", label: "hart" }];
const DETAIL: [Detail, string, string][] = [
  ["grob", "Grob", "Dauer und Schwerpunkt. Ein Haken je Einheit. Am schnellsten eingerichtet."],
  ["haken", "Mit Übungen, ein Haken", "Order kennt deine Übungen und Sätze. Abgehakt wird nur die ganze Einheit."],
  ["log", "Mit Übungen, alles loggen", "Du hakst jeden Satz in Order ab, mit Gewichten."],
];
const RUNS: Record<string, string> = { hart: "Laufintervall", ruhig: "Ruhiger Lauf" };
const label = (b: Block): string => (b.type === "beast" ? "Bestie" : b.type === "module" ? (b.module === "run" ? RUNS[b.variant] ?? "Lauf" : b.module === "flow" ? "Beweglichkeit" : "Skill-Karte") : "");
const MAX_WEEKS = 26;
const badReps = (x: OwnItem) => !x.hold && !/^\d+(\s*[-–]\s*\d+)?$/.test((x.reps ?? "").trim());
const same = (a: object, b: object) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
/** Stufe einer Achse; ältere Angaben in Prozent zählen im Verhältnis zur größten */
const levelOf = (axes: Source["axes"], a: AxisId): "0" | "1" | "3" => { const v = axes[a] ?? 0, top = Math.max(...Object.values(axes).map((x) => x ?? 0), 0); return !v ? "0" : v >= top * 0.6 && top >= 3 ? "3" : "1"; };
const newSource = (days: Weekday[]): Source => ({ id: uid("q"), name: "", days, detail: "grob", minutes: 45, effort: 2, axes: {}, muscles: { ...FULL }, items: {}, prep: true, ids: {} });

type Who = "" | "order" | "ext";
interface Draft { who: Partial<Record<Weekday, Who>>; place: Partial<Record<Weekday, string>>; list: Source[]; auto: boolean; goals: AxisId[]; weeks: number }
type Step = "woche" | "ziel" | "fertig" | { q: string; at: "was" | "wie" | "inhalt" | "zeit" };
const key = (s: Step) => (typeof s === "string" ? s : `${s.q}:${s.at}`);

const extDays = (d: Draft) => WEEKDAYS.filter((x) => d.who[x] === "ext");
/** Quellen behalten nur Tage, die von außen kommen; Tage ohne Quelle bekommen eine neue */
function settle(d: Draft): Draft {
  const ext = extDays(d), list = d.list.map((s) => ({ ...s, days: s.days.filter((x) => ext.includes(x)) })).filter((s) => s.days.length);
  const open = ext.filter((x) => !list.some((s) => s.days.includes(x)));
  return { ...d, list: open.length ? [...list, newSource(open)] : list };
}
const ready = (s: Source, at: string): boolean =>
  at === "was" ? !!s.name.trim() && s.days.length > 0
    : at !== "inhalt" ? true
      : s.detail === "grob" ? s.minutes > 0 && Object.values(s.axes).some((v) => !!v)
        : s.days.every((d) => !!s.items[d]?.length && s.items[d]!.every((x) => x.sets > 0 && !badReps(x)));
const AT = ["was", "wie", "inhalt", "zeit"] as const;

type Props = { state: AppState; update: (fn: (s: AppState) => AppState) => void; block: PlanBlock; today: string; onClose: () => void };
export function Freelance({ state, update, block, today, onClose }: Props) {
  const sch = scheduleFor(state, block), home = state.equipment[0]?.id ?? "";
  const now = blockWeeks(block), least = block.start <= today ? Math.min(now, weekInBlock(block, today)) : 1;
  const [d, setD] = useState<Draft>(() => {
    // Beim ersten Mal die Angaben der letzten Freelancer-Phase übernehmen
    const own = block.own ?? [...state.plan].filter((b) => b.own).sort((a, b) => b.start.localeCompare(a.start))[0]?.own;
    const list = sourcesOf(own?.units ?? []);
    return {
      who: Object.fromEntries(WEEKDAYS.map((x) => [x, list.some((s) => s.days.includes(x)) ? "ext" : sch[x] ? "order" : ""])),
      place: Object.fromEntries(WEEKDAYS.map((x) => [x, sch[x] || home])), list, auto: own ? !!own.auto : true, goals: own?.goals ?? [], weeks: now,
    };
  });
  const [step, setStep] = useState<Step>(block.own ? "fertig" : "woche");
  /** Aus der Übersicht geöffnet: Nach dieser Quelle oder Frage geht es dorthin zurück */
  const [back, setBack] = useState(false);
  const [defs, setDefs] = useState<Record<string, OwnExercise>>({});
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { top.current?.scrollIntoView?.({ block: "start" }); }, [step]);

  const days = WEEKDAYS.filter((x) => d.who[x]), orderDays = days.filter((x) => d.who[x] === "order");
  const units = useMemo(() => unitsOf(d.list), [d.list]);
  const needsGoal = orderDays.length > 0 || d.list.some((s) => s.fill);
  const auto = useMemo(() => balanceGoals(units), [units]);
  const goals = d.auto || !d.goals.length ? auto : d.goals;
  const own: OwnPlan = useMemo(() => ({ units, goals, days, ...(d.auto ? { auto: true as const } : {}) }), [units, goals.join(), days.join(), d.auto]); // eslint-disable-line react-hooks/exhaustive-deps
  const steps: Step[] = ["woche", ...d.list.flatMap((s) => AT.map((at) => ({ q: s.id, at }))), ...(needsGoal ? ["ziel" as const] : []), "fertig"];
  const at = steps.findIndex((s) => key(s) === key(step));
  const src = typeof step === "object" ? d.list.find((s) => s.id === step.q) : undefined;
  const setSrc = (x: Partial<Source>) => setD({ ...d, list: d.list.map((s) => (s.id === src!.id ? { ...s, ...x } : s)) });

  const next = () => {
    const n = settle(d);
    setD(n);
    const order: Step[] = ["woche", ...n.list.flatMap((s) => AT.map((a) => ({ q: s.id, at: a }))), ...(WEEKDAYS.some((x) => n.who[x] === "order") || n.list.some((s) => s.fill) ? ["ziel" as const] : []), "fertig"];
    // Etwas Neues ist noch offen: dorthin, auch wenn man aus der Übersicht kommt
    const open = order.find((s) => typeof s === "object" && !ready(n.list.find((q) => q.id === s.q)!, s.at));
    if (back) { const done = typeof step === "string" || step.at === "zeit"; if (done) { setStep(open ?? "fertig"); setBack(!!open); return; } }
    setStep(order[Math.min(order.length - 1, order.findIndex((s) => key(s) === key(step)) + 1)]);
  };
  const prev = () => { if (back && (typeof step === "string" || step.at === "was")) { setBack(false); setStep("fertig"); } else setStep(steps[Math.max(0, at - 1)]); };
  const jump = (s: Step) => { setBack(true); setStep(s); };
  const ok = step === "woche" ? days.length > 0 : step === "ziel" ? d.auto || d.goals.length > 0 : src && typeof step === "object" ? ready(src, step.at) : true;

  const save = () => {
    update((s) => {
      const { [block.id]: _o, ...roleOrder } = s.roleOrder; void _o;
      const weekFreeze = Object.fromEntries(Object.entries(s.weekFreeze ?? {}).filter(([k]) => !k.startsWith(`${block.id}:`)));
      const mine = Object.fromEntries(WEEKDAYS.map((x) => [x, d.who[x] ? d.place[x] || home : null])) as AppState["schedule"];
      const plain = WEEKDAYS.every((x) => (s.schedule[x] || null) === mine[x]);
      const shift = Math.max(least, Math.min(MAX_WEEKS, d.weeks)) - now;
      return { ...s, roleOrder, weekFreeze, ownExercises: { ...(s.ownExercises ?? {}), ...defs },
        plan: resizeBlock(s.plan, block.id, shift, today).map((b) => (b.id === block.id ? { ...withOwn(b, own, s), schedule: plain ? undefined : mine, interviewed: true } : b)) };
    });
    onClose();
  };

  return (
    <div className="stack freelance" ref={top}>
      {step !== "fertig" && <div className="iv-bar" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={at + 1} aria-label="Fortschritt"><div style={{ width: `${(100 * (at + 1)) / steps.length}%` }} /></div>}
      {step === "woche" && <WeekStep d={d} setD={setD} state={state} />}
      {src && typeof step === "object" && step.at === "was" && <NameStep s={src} days={extDays(d).filter((x) => !d.list.some((q) => q.id !== src.id && q.days.includes(x)))} set={setSrc} />}
      {src && typeof step === "object" && step.at === "wie" && (
        <>
          <h3>Wie genau soll Order „{src.name.trim()}“ kennen?</h3>
          <div className="stack tight" role="radiogroup" aria-label="Genauigkeit">
            {DETAIL.map(([v, name, text]) => (
              <button key={v} role="radio" aria-checked={src.detail === v} className={`iv-card${src.detail === v ? " on" : ""}`} onClick={() => setSrc({ detail: v })}><strong>{name}</strong><span className="muted small">{text}</span></button>
            ))}
          </div>
          <p className="muted small">Je genauer, desto besser ergänzt Order den Rest der Woche und den Orden danach.</p>
        </>
      )}
      {src && typeof step === "object" && step.at === "inhalt" && (src.detail === "grob" ? <RoughStep key={src.id} s={src} set={setSrc} /> : <ExerciseStep key={src.id} s={src} set={setSrc} onDefine={(x) => { registerOwn(x); setDefs({ ...defs, ...x }); }} />)}
      {src && typeof step === "object" && step.at === "zeit" && <TimeStep s={src} set={setSrc} own={own} places={state.equipment.map((e) => ({ id: e.id, name: e.name }))} place={d.place[src.days[0]] ?? home} setPlace={(p) => setD({ ...d, place: { ...d.place, ...Object.fromEntries(src.days.map((x) => [x, p])) } })} />}
      {step === "ziel" && <GoalStep d={d} setD={setD} auto={auto} outside={units.length > 0} orderDays={orderDays} />}
      {step === "fertig" && (
        <>
          <h3>So sieht deine Woche aus</h3>
          <Preview state={state} block={block} own={own} place={d.place} onTap={(x) => { const q = d.list.find((s) => s.days.includes(x)); jump(q ? { q: q.id, at: "was" } : "ziel"); }} />
          <div className="iv-rows">
            <button className="iv-row" onClick={() => jump("woche")}><span className="muted small">Tage</span><span>{units.length ? `${units.length} von außen, ` : ""}{orderDays.length} von Order</span><span aria-hidden>›</span></button>
            {needsGoal && <button className="iv-row" onClick={() => jump("ziel")}><span className="muted small">Order achtet auf</span><span>{goals.map((g) => FREE_GOALS.find((x) => x.id === g)!.name).join(" und ")}</span><span aria-hidden>›</span></button>}
            <div className="iv-row still"><span className="muted small">Dauer</span>
              <span className="row"><button className="btn ghost small" disabled={d.weeks <= least} onClick={() => setD({ ...d, weeks: d.weeks - 1 })} aria-label="Eine Woche kürzer">−</button><span aria-live="polite">{d.weeks} {d.weeks === 1 ? "Woche" : "Wochen"}</span><button className="btn ghost small" disabled={d.weeks >= MAX_WEEKS} onClick={() => setD({ ...d, weeks: d.weeks + 1 })} aria-label="Eine Woche länger">+</button></span>
            </div>
          </div>
          <p className="muted small">Endet am {fmtDate(addDays(block.end, 7 * (d.weeks - now)))}.{d.weeks !== now && state.plan.some((b) => b.start > block.end) ? ` Alles danach rückt ${Math.abs(d.weeks - now) === 1 ? "eine Woche" : `${Math.abs(d.weeks - now)} Wochen`} ${d.weeks > now ? "nach hinten" : "nach vorn"}.` : ""}</p>
        </>
      )}
      <div className="sticky-actions">
        {step === "fertig" || step === "woche" ? <button className="btn ghost" onClick={step === "woche" && back ? prev : onClose}>{step === "woche" && back ? "Zurück" : "Abbrechen"}</button> : <button className="btn ghost" onClick={prev}>Zurück</button>}
        {step === "fertig" ? <button className="btn primary" onClick={save}>{block.start <= today ? "Ab jetzt so trainieren" : "Speichern"}</button> : <button className="btn primary" disabled={!ok} onClick={next}>Weiter</button>}
      </div>
    </div>
  );
}

function WeekStep({ d, setD, state }: { d: Draft; setD: (d: Draft) => void; state: AppState }) {
  const many = state.equipment.length > 1, ext = extDays(d).length;
  return (
    <>
      <h3>Wer plant welchen Tag?</h3>
      <p className="muted small">„Extern“ ist alles, was nicht von Order kommt: eine andere App, Trainer, Verein, Reha. Den Rest plant Order drum herum.</p>
      <div className="stack tight">
        {WEEKDAYS.map((x) => (
          <div key={x} className="iv-day">
            <span aria-hidden>{x}</span>
            <div className="seg" role="radiogroup" aria-label={DAY[x]}>
              {([["", "frei"], ["order", "Order"], ["ext", "Extern"]] as [Who, string][]).map(([v, t]) => <button key={v} role="radio" aria-checked={(d.who[x] ?? "") === v} className={(d.who[x] ?? "") === v ? "on" : ""} onClick={() => setD({ ...d, who: { ...d.who, [x]: v } })}>{t}</button>)}
            </div>
            {many && d.who[x] === "order" && <select value={d.place[x]} aria-label={`Ort ${DAY[x]}`} onChange={(e) => setD({ ...d, place: { ...d.place, [x]: e.target.value } })}>{state.equipment.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>}
          </div>
        ))}
      </div>
      <p className="muted small">{ext === 1 ? "Eine Einheit" : `${ext} Einheiten`} von außen, {WEEKDAYS.filter((x) => d.who[x] === "order").length} von Order. Gilt nur für diese Phase.</p>
    </>
  );
}

function NameStep({ s, days, set }: { s: Source; days: Weekday[]; set: (x: Partial<Source>) => void }) {
  const list = WEEKDAYS.filter((x) => s.days.includes(x) || days.includes(x));
  return (
    <>
      <h3>Was steht {list.length > 1 ? "an diesen Tagen" : `am ${DAY[list[0]]}`} an?</h3>
      <Field label="Name"><input type="text" value={s.name} placeholder="z. B. der Name des Plans" onChange={(e) => set({ name: e.target.value })} /></Field>
      <div className="chips">
        <button className={s.name === "Personal Training" ? "on" : ""} onClick={() => set({ name: "Personal Training", detail: "log" })}>Personal Training</button>
        {Object.keys(SPORTS).map((n) => <button key={n} className={s.name === n ? "on" : ""} onClick={() => set({ name: n, detail: "grob", minutes: 60, axes: { ausdauer: 3, kondition: 1 }, muscles: { ...SPORTS[n] } })}>{n}</button>)}
      </div>
      {list.length > 1 && (
        <>
          <div className="stack tight"><span className="field-label">An welchen Tagen?</span>
            <div className="chips">{list.map((x) => { const on = s.days.includes(x); return <button key={x} className={on ? "on" : ""} aria-pressed={on} onClick={() => set({ days: WEEKDAYS.filter((y) => (y === x ? !on : s.days.includes(y))) })}>{DAY[x]}</button>; })}</div>
          </div>
          <p className="muted small">Steht an einem Tag etwas anderes an, wähl ihn hier ab. Order fragt danach extra.</p>
        </>
      )}
    </>
  );
}

function RoughStep({ s, set }: { s: Source; set: (x: Partial<Source>) => void }) {
  const [map, setMap] = useState(!MAPS.some(([, m]) => same(m, s.muscles)));
  const put = (a: AxisId, v: "0" | "1" | "3") => { const axes: Source["axes"] = {}; for (const g of FREE_GOALS) { const n = g.id === a ? Number(v) : Number(levelOf(s.axes, g.id)); if (n) axes[g.id] = n; } set({ axes }); };
  const lifts = levelOf(s.axes, "muskel") !== "0" || levelOf(s.axes, "kraft") !== "0";
  return (
    <>
      <h3>Was trainiert „{s.name.trim()}“?</h3>
      <div className="stack tight iv-axes">
        {FREE_GOALS.map((g) => (
          <div key={g.id} className="row between"><span>{g.name}</span>
            <div className="seg" role="radiogroup" aria-label={g.name}>{LEVELS.map((o) => { const on = levelOf(s.axes, g.id) === o.value; return <button key={o.value} role="radio" aria-checked={on} aria-label={o.value === "0" ? "nicht" : o.label} className={on ? "on" : ""} onClick={() => put(g.id, o.value)}>{o.label}</button>; })}</div>
          </div>
        ))}
      </div>
      <div className="row two">
        <Field label="Minuten je Einheit"><NumInput value={s.minutes} int max={300} onChange={(v) => set({ minutes: v ?? 0 })} aria-label="Minuten je Einheit" /></Field>
        <div className="stack tight iv-effort"><span className="field-label">Anstrengung</span><Seg value={String(s.effort)} options={EFFORT} onChange={(v) => set({ effort: Number(v) as 1 | 2 | 3 })} /></div>
      </div>
      <div className="stack tight"><span className="field-label">Welche Muskeln?</span>
        <div className="chips">{MAPS.map(([n, m]) => { const on = !map && same(m, s.muscles); return <button key={n} className={on ? "on" : ""} aria-pressed={on} onClick={() => { setMap(false); set({ muscles: { ...m } }); }}>{n}</button>; })}<button className={map ? "on" : ""} aria-pressed={map} onClick={() => setMap(true)}>Genauer</button></div>
      </div>
      {map && <><span className="muted small">Antippen: einmal stark, zweimal etwas, dreimal aus.</span><BodyMap value={s.muscles} onChange={(muscles) => set({ muscles })} /></>}
      {lifts && <p className="muted small">Order schätzt daraus Sätze je Muskel, eher vorsichtig. So startet der Orden danach nicht bei null.</p>}
    </>
  );
}

function TimeStep({ s, set, own, places, place, setPlace }: { s: Source; set: (x: Partial<Source>) => void; own: OwnPlan; places: { id: string; name: string }[]; place: string; setPlace: (id: string) => void }) {
  const mine = own.units.filter((u) => u.group === s.id), base = Math.max(...mine.map(unitMinutes)), fills = useMemo(() => fillUnits(own), [own]);
  const opts = [...new Set([30, 45, 60, 75, 90, ...(s.fill ? [s.fill] : [])])].filter((m) => m >= Math.min(...mine.map(unitMinutes)) + 8).sort((a, b) => a - b).slice(0, 5);
  const names = [...new Set(mine.flatMap((u) => (fills[u.id] ?? []).map((x) => x.name)))];
  return (
    <>
      <h3>Soll Order diese Einheiten auffüllen?</h3>
      <p className="muted small">{s.detail === "grob" ? "Sie dauern" : "Deine Übungen brauchen"} {mine.length > 1 && Math.min(...mine.map(unitMinutes)) !== base ? `${Math.min(...mine.map(unitMinutes))} bis ${base}` : `etwa ${base}`} Minuten. Order hängt höchstens zwei Übungen an, die der Woche noch fehlen.</p>
      <div className="chips">
        <button className={s.fill ? "" : "on"} aria-pressed={!s.fill} onClick={() => set({ fill: undefined })}>Nein, so lassen</button>
        {opts.map((m) => <button key={m} className={s.fill === m ? "on" : ""} aria-pressed={s.fill === m} onClick={() => set({ fill: m })}>Bis {m} Min</button>)}
      </div>
      {s.fill && <p className="muted small">{names.length ? `Vorschlag: ${names.join(", ")}.` : "Gerade fehlt der Woche nichts, oder die Zeit reicht nicht."}</p>}
      {s.fill && places.length > 1 && <Field label="Wo trainierst du da?"><select value={place} onChange={(e) => setPlace(e.target.value)}>{places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>}
      {s.detail === "log" && <Check checked={s.prep} onChange={(prep) => set({ prep })} label="Warm-up und Cool-down der App dazu" />}
    </>
  );
}

function GoalStep({ d, setD, auto, outside, orderDays }: { d: Draft; setD: (d: Draft) => void; auto: AxisId[]; outside: boolean; orderDays: Weekday[] }) {
  const name = (a: AxisId) => FREE_GOALS.find((g) => g.id === a)!.name;
  const toggle = (g: AxisId) => setD({ ...d, auto: false, goals: d.goals.includes(g) ? d.goals.filter((x) => x !== g) : [...d.goals, g].slice(-2) });
  return (
    <>
      <h3>Worauf soll Order {orderDays.length ? `am ${orderDays.map((x) => DAY[x]).join(", ").replace(/, ([^,]*)$/, " und $1")}` : "beim Auffüllen"} achten?</h3>
      <div className="stack tight" role="radiogroup" aria-label="Ziel">
        <button role="radio" aria-checked={d.auto} className={`iv-card${d.auto ? " on" : ""}`} onClick={() => setD({ ...d, auto: true })}><strong>{outside ? "Ausgleichen" : "Ausgewogen"}</strong><span className="muted small">{outside ? "Was neben deinen Einheiten von außen zu kurz kommt: " : ""}{auto.map(name).join(" und ")}.</span></button>
        <button role="radio" aria-checked={!d.auto} className={`iv-card${d.auto ? "" : " on"}`} onClick={() => setD({ ...d, auto: false })}><strong>Selbst wählen</strong><span className="muted small">Ein oder zwei Ziele. Das erste zählt mehr.</span></button>
      </div>
      {!d.auto && <div className="chips">{FREE_GOALS.map((g) => { const i = d.goals.indexOf(g.id); return <button key={g.id} className={i >= 0 ? "on" : ""} aria-pressed={i >= 0} onClick={() => toggle(g.id)}>{i >= 0 && d.goals.length > 1 ? `${i + 1}. ` : ""}{g.name}</button>; })}</div>}
      <p className="muted small">„Skill“ übt Calisthenics und, wo ein Schwert liegt, auch das Schwert.</p>
    </>
  );
}

function Preview({ state, block, own, place, onTap }: { state: AppState; block: PlanBlock; own: OwnPlan; place: Draft["place"]; onTap: (d: Weekday) => void }) {
  const rows = useMemo(() => {
    const raw = freelanceFocus(own), f = withFill(raw, fillFor(raw, state, block.start)), sk = skillSet(state);
    const out: { days: Weekday[]; name: string; fixed: boolean; names: string }[] = [];
    freelanceRoles(raw, own, own.days).forEach((k, i) => {
      const day = own.days[i], r = f.roles[k], p = state.equipment.find((e) => e.id === place[day]), u = own.units.find((x) => x.day === day);
      const names = r.blocks.map((b) => (b.type === "single" && b.slot.kind === "timer" ? `${b.slot.minutes} Min` : b.type === "single" ? (p ? resolveSlot(b.slot, p, false, undefined, sk)?.name : b.slot.name) : label(b))).filter(Boolean);
      if (!u && own.goals.includes("skill") && p?.has.sword && !out.some((x) => !x.fixed)) names.push("Schwert");
      const text = [...new Set(names)].join(", "), name = u?.name ?? r.name;
      // Gleiche Einheiten derselben Quelle stehen in einer Zeile
      const twin = u && out.find((x) => x.fixed && x.name === name && x.names === text);
      if (twin) twin.days.push(day); else out.push({ days: [day], name, fixed: !!u, names: text });
    });
    return out;
  }, [state, block, own, place]);
  return (
    <div className="stack tight">
      {rows.map((r) => (
        <button key={r.days[0]} className="list-row" onClick={() => onTap(r.days[0])}>
          <strong>{r.days.length > 1 ? r.days.join(", ") : DAY[r.days[0]]} · {r.name}{r.fixed && <span className="tag teal">extern</span>}</strong>
          <span className="muted small">{r.names}</span>
        </button>
      ))}
      <p className="muted small">Antippen zum Ändern.{rows.some((r) => !r.fixed) ? " An Orders Tagen kommt noch dazu, was der Woche sonst fehlt, etwa Sprünge, Schwert oder ein Grundmuster. Jede Übung dort kannst du im Training tauschen." : ""}</p>
    </div>
  );
}

function ExerciseStep({ s, set, onDefine }: { s: Source; set: (x: Partial<Source>) => void; onDefine: (d: Record<string, OwnExercise>) => void }) {
  const [day, setDay] = useState<Weekday>(s.days.find((x) => !s.items[x]?.length) ?? s.days[0]);
  const filled = s.days.filter((x) => x !== day && s.items[x]?.length);
  return (
    <>
      <h3>Welche Übungen {s.days.length > 1 ? "an welchem Tag" : "stehen an"}?</h3>
      {s.days.length > 1 && <Seg value={day} options={s.days.map((x) => ({ value: x, label: `${x}${s.items[x]?.length ? " ✓" : ""}` }))} onChange={setDay} />}
      {!s.items[day]?.length && filled.length > 0 && <div className="row wrap">{filled.map((x) => <button key={x} className="btn small" onClick={() => set({ items: { ...s.items, [day]: s.items[x]!.map((y) => ({ ...y, id: uid("x") })) } })}>Wie {DAY[x]}</button>)}</div>}
      <Items key={day} items={s.items[day] ?? []} onChange={(xs) => set({ items: { ...s.items, [day]: xs } })} onDefine={onDefine} log={s.detail === "log"} />
    </>
  );
}

function Items({ items, onChange, onDefine, log }: { items: OwnItem[]; onChange: (x: OwnItem[]) => void; onDefine: (d: Record<string, OwnExercise>) => void; log: boolean }) {
  const [q, setQ] = useState("");
  const [make, setMake] = useState<{ name: string; equip: Equip; muscles: Record<string, number> } | null>(null);
  const hits = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t.length < 2 ? [] : Object.keys(EXERCISES).filter((n) => n.toLowerCase().includes(t) && EXERCISES[n].equip !== "none").sort((a, b) => a.toLowerCase().indexOf(t) - b.toLowerCase().indexOf(t) || a.length - b.length).slice(0, 8);
  }, [q]);
  const set = (i: number, x: Partial<OwnItem>) => onChange(items.map((y, j) => (j === i ? { ...y, ...x } : y)));
  const add = (name: string) => { onChange([...items, { id: uid("x"), name, sets: 3, reps: "8-12", rest: 90 }]); setQ(""); };
  const move = (i: number, by: number) => { const a = [...items]; [a[i], a[i + by]] = [a[i + by], a[i]]; onChange(a); };
  return (
    <>
      {items.map((x, i) => (
        <div key={x.id ?? i} className="card stack tight own-item">
          <div className="row between"><strong>{x.name}</strong>
            <span className="row">
              <button className="btn ghost small" disabled={!i} onClick={() => move(i, -1)} aria-label={`${x.name} nach oben`}>↑</button>
              <button className="btn ghost small" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label={`${x.name} nach unten`}>↓</button>
              <button className="btn ghost small" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={`${x.name} entfernen`}>✕</button>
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
          {log && <Check checked={!!x.progress} onChange={(v) => set(i, { progress: v || undefined })} label="Steigerung durch die App vorschlagen" />}
        </div>
      ))}
      {make ? (
        <div className="card stack tight">
          <strong>Eigene Übung: {make.name}</strong>
          <Field label="Gerät"><select value={make.equip} onChange={(e) => setMake({ ...make, equip: e.target.value as Equip })}>{EQUIP.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
          <span className="muted small">Muskeln antippen: einmal Hauptmuskel, zweimal mitbeteiligt, dreimal aus.</span>
          <BodyMap value={make.muscles} onChange={(muscles) => setMake({ ...make, muscles })} />
          <div className="row"><button className="btn ghost small" onClick={() => setMake(null)}>Abbrechen</button>
            <button className="btn primary small" disabled={!Object.keys(make.muscles).length} onClick={() => { const d = { [make.name]: { equip: make.equip, muscles: make.muscles } }; onDefine(d); add(make.name); setMake(null); }}>Übung anlegen</button></div>
        </div>
      ) : (
        <div className="stack tight">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Übung hinzufügen: Name suchen" aria-label="Übung suchen" />
          {hits.map((n) => <button key={n} className="list-row" onClick={() => add(n)}>{n}</button>)}
          {q.trim().length >= 2 && !EXERCISES[q.trim()] && <button className="list-row" onClick={() => setMake({ name: q.trim(), equip: "bodyweight", muscles: {} })}>„{q.trim()}“ als eigene Übung anlegen</button>}
        </div>
      )}
    </>
  );
}
