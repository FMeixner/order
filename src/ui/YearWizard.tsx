/* Jahres-Assistent (1.0): ein Weg durchs Jahr in vier Schritten — Ziel → Klammern → Schwachstellen → Orden.
   Jeder Schritt zeigt den Vorschlag oben und lässt ihn überschreiben; was von Hand gewählt wird, wird gepinnt
   und bleibt beim nächsten Neuplanen stehen. Ein Generator (planYear) statt vier Knöpfen. */
import { useMemo, useState } from "react";
import { FOCI, FOCUS_BY_ID, KLAMMERN, KLAMMER_BY_ID, SHARPEN } from "../data";
import { type AimPrio, aimsOf, shapeDev, type ShapeDev, gymDaysOf, whyCut, bindOf, klammerName, klammernOf, kcalOfKlammer, effectiveLoads, planYear, rankInKlammer } from "../engine/klammer";
import { fmtDate, focusName, isTestBlock } from "../engine/plan";
import { loadOfWindow, travelOfWindow } from "../engine/stack";
import type { Aim, DeficitWeights } from "../engine/sequence";
import { uid } from "../store";
import { type DomainId, domainName, interferes, PURPOSE_LABEL, s2Allowed, slotEligible, yearSlots, type YearSlot } from "../engine/sharpen";
import type { AppState, Focus, Kcal, KlammerId, PlanBlock, Section } from "../types";
import { DEFAULT_TEST_POLICY } from "../types";
import { Modal } from "./common";
import { OrderMark } from "./OrderIcon";
import { SectionList } from "./SectionsCard";
import { NetShape } from "./NetShape";
import { AXIS_META } from "./Axes";
import { aimsFromShape, flatShape, shapeOf, yearNet, type WishShape } from "../engine/yearnet";
import { KlammerIcon, Sign } from "./Signs";
import { YearTimeline } from "./YearPicture";
import { IdeasList } from "./Ideas";
import { unpinBeasts } from "./session/items";

type Update = (fn: (s: AppState) => AppState) => void;
type Policy = "each" | "twice" | "none";
/* 1.66: Schritt „Bereiche“ entfällt — fällige Bereiche steuern still mit (planYear), sichtbar bleiben sie im Stand */
const STEPS = ["Ziel", "Fokus", "Orden"];
const KCAL_OPTS: Kcal[] = ["deficit", "maintenance", "surplus"];

export function YearWizard({ state, update, today, aim: aim0, deficits, steer, onClose, startAt = 0, fromTest }: {
  state: AppState; update: Update; today: string; aim: Aim; deficits: DeficitWeights; steer: DeficitWeights;
  onClose: () => void; startAt?: number;
  /** Aus der Testwoche: Namen der Defizite; der Assistent startet mit „Defizite zuerst“, wenn kein Jahresziel gesetzt ist */
  fromTest?: string[];
}) {
  const [step, setStep] = useState(startAt);
  const [aims, setAims] = useState<AimPrio[]>(state.yearAims ?? (aim0 !== "allround" && aim0 !== "deficits" && aim0 !== "ruhe" ? [{ aim: aim0, prio: 1 }] : []));
  const [mode, setMode] = useState<"allround" | "deficits">(aim0 === "deficits" || (fromTest?.length && !state.yearAims?.length) ? "deficits" : "allround");
  const aim: Aim = aims.find((a) => a.prio === 1)?.aim ?? mode;
  // Wunschform (1.63): ersetzt die Zielauswahl; Ziele entstehen aus der Form, erst wenn du sie änderst
  const [shape, setShape] = useState<WishShape>(() => shapeOf(state.yearShape, state.yearAims));
  const [elan, setElan] = useState(!!state.yearElan);
  // 1.65: Eine neue Form plant die Zukunft neu — sonst hielten alte Pins (Fokus-Art und Orden, etwa aus „Jahr gestalten“)
  // Schritt 2 fest, und die Form änderte nichts. Laufendes bleibt, alles ab morgen wird nach der Form gesetzt.
  const [reshaped, setReshaped] = useState(false);
  const setFromShape = (x: WishShape) => {
    setShape(x); const a = aimsFromShape(x); setAims(a); if (!a.length) setMode("allround");
    if (!reshaped) { setReshaped(true); setBasePlan(state.plan.map((b) => (b.start > today && b.pin ? { ...b, pin: undefined } : b))); setKinds({}); setOrders({}); setKcals({}); }
  };
  // Seit 1.53 keine Testwochen: Messpunkte stecken in den Einheiten
  const policy: Policy = DEFAULT_TEST_POLICY;
  const [pool, setPool] = useState<string[]>(state.user.pool ?? []);
  const [sections, setSections] = useState<Section[]>(state.sections ?? []);
  // Zuordnung: Die Zeichen folgen den Abschnitten, die zuletzt zugeordnet wurden. Ändern sich die Abschnitte oben,
  // erscheint „Zeichen neu setzen“: Dann werden Zeichen, Orden und Kalorien neu nach Zielen und Zeiträumen gesetzt
  // (eigene Wahl aus diesem Assistenten und alte Pins künftiger Phasen fallen weg).
  const [mapped, setMapped] = useState<Section[]>(state.sections ?? []);
  const [basePlan, setBasePlan] = useState<PlanBlock[]>(state.plan);
  const [kinds, setKinds] = useState<Partial<Record<number, KlammerId>>>({});
  const [orders, setOrders] = useState<Record<string, string>>({});
  // Schwerpunkt 1 und 2 von Hand (1.68), je Teil nach Startdatum: Bereich, "off" oder fehlt (automatisch)
  const [slotPick, setSlotPick] = useState<Record<string, { s1?: string; s2?: string }>>({});
  const [kcals, setKcals] = useState<Record<string, Kcal>>({});
  const [open, setOpen] = useState<string | null>(null);
  const dirty = JSON.stringify(sections) !== JSON.stringify(mapped);
  // 1.64: Von Hand gewählte Orden bleiben beim Neusetzen erhalten (sie wandern mit, wenn sie zum neuen Fokus passen);
  // Fokus-Art und Kalorien werden neu gesetzt
  const unpinned = (p: PlanBlock[]) => p.map((b) => (b.start > today && b.pin ? { ...b, pin: b.pin.focus ? { focus: true } : undefined } : b));

  const build = (plan: PlanBlock[], secs: Section[], k: typeof kinds, o: typeof orders, kc: typeof kcals) => {
    let p = planYear(plan, secs, today, () => uid("b"), { aim, aims, deficits, steer, testPolicy: policy, pool, kinds: k, gymDays: gymDaysOf(state), shape, elan: elan ? 1 : 0 });
    p = p.map((b) => {
      if (b.start <= today || isTestBlock(b)) return b;
      let x = b;
      if (o[b.start]) x = { ...x, focusId: o[b.start], pin: { ...x.pin, focus: true } };
      const sp = slotPick[b.start];
      if (sp && "s1" in sp) x = { ...x, sharpen: sp.s1 };
      if (sp && "s2" in sp) x = { ...x, sharpenS2: sp.s2 };
      const mesoStart = b.meso ? p.filter((y) => y.meso === b.meso).map((y) => y.start).sort()[0] : undefined;
      if (mesoStart && kc[mesoStart]) x = { ...x, kcal: kc[mesoStart], pin: { ...x.pin, kcal: true } };
      return x;
    });
    return p;
  };
  // Entwurf: ein Generator, danach die Handänderungen dieses Assistenten (nach Startdatum, damit sie Neuberechnungen überleben)
  const draft = useMemo(() => build(basePlan, mapped, kinds, orders, kcals), // eslint-disable-line react-hooks/exhaustive-deps
    [basePlan, mapped, today, aim, aims, deficits, steer, policy, pool, kinds, orders, kcals, shape, slotPick, elan]);
  const remap = () => { setMapped(sections); setBasePlan(unpinned(state.plan)); setKinds({}); setOrders({}); setKcals({}); };
  const go = (n: number) => { if (dirty) remap(); setStep(n); };
  const future = klammernOf(draft).filter((k) => k.parts[0].start > today);
  // Schwerpunkte des Entwurfs in der Jahresgesamtschau (ein Slot je Orden)
  const slots = useMemo(() => yearSlots({ ...state, plan: draft, yearAims: aims }, today), [state, draft, aims, today]);
  const eff = useMemo(() => effectiveLoads(sections), [sections]);
  const draftNet = useMemo(() => yearNet(state, today, draft), [state, today, draft]);

  const apply = () => {
    const plan = dirty ? build(unpinned(state.plan), sections, {}, {}, {}) : draft;
    update((st) => unpinBeasts({ ...st, plan, sections, sectionsChanged: false, yearAim: aim, yearAims: aims, yearShape: shape, yearElan: elan, testPolicy: policy, user: { ...st.user, pool } }, (s) => s.date > today));
    onClose();
  };

  return (
    <Modal title="Jahr planen" onClose={onClose} wide>
      <div className="stack">
        <div className="stepper" role="tablist">
          {STEPS.map((s, i) => <button key={s} role="tab" aria-selected={step === i} className={step === i ? "on" : i < step ? "done" : ""} onClick={() => go(i)}>{i + 1} · {s}</button>)}
        </div>

        {fromTest && step === 0 && (
          <div className="note small">
            <strong>Neu aus der Testwoche:</strong> {fromTest.length ? `Defizite ${fromTest.join(", ")}. Sie ziehen Fokus, Orden und Schwerpunkt-Slots.` : "keine Defizite gegen die Norm — die Planung bleibt bei deinen Zielen."}
          </div>
        )}
        {step === 0 && (
          <>
            <div className="field-label">Form des Jahres</div>
            <p className="muted small">Zieh oder tipp ins Netz: Je weiter außen, desto mehr Raum bekommt die Achse. Gestrichelt siehst du, was der Plan daraus macht.</p>
            <NetShape shape={shape} onChange={setFromShape} plan={draftNet.planWeeks ? draftNet.plan : null} />
            {reshaped && <p className="muted small">Neue Form: Fokusse und Orden ab morgen werden danach neu gesetzt, auch bisher fest gewählte. Was läuft, bleibt.</p>}
            <div className="row wrap" style={{ gap: 6, alignItems: "center" }}>
              <span className="small">{aims.length ? <>Daraus: {[...aims].sort((a, b) => a.prio - b.prio).map((a) => `${a.prio} ${AXIS_META[a.aim].name}`).join(" · ")}</> : mode === "deficits" ? "Daraus: Defizite zuerst" : "Daraus: Allround"}</span>
              <span className="grow" />
              <button className="btn ghost small" onClick={() => { setFromShape(flatShape()); setMode("allround"); }}>Gleichmäßig</button>
              {deficits.length > 0 && <button className={`btn ${!aims.length && mode === "deficits" ? "" : "ghost "}small`} onClick={() => { setFromShape(flatShape()); setMode("deficits"); }}>Defizite zuerst</button>}
            </div>
            <label className="row" style={{ gap: 8, alignItems: "flex-start" }}>
              <input type="checkbox" checked={elan} onChange={(e) => { setElan(e.target.checked); setFromShape(shape); }} />
              <span><strong>Elan</strong> <span className="muted small">— Orden mit gemischten Trainingsarten, neuen Bewegungen zum Lernen und Ausdauer rücken vor, harte Einheiten zählen mit. Gut für Kopf und Stimmung.</span></span>
            </label>
            <div className="row between"><div className="field-label">Hausorden {pool.length ? `· ${pool.length}` : "· alle"}</div>{pool.length > 0 && <button className="btn ghost small" onClick={() => setPool([])}>Alle</button>}</div>
            <div className="pool-grid" role="group" aria-label="Hausorden">
              {FOCI.map((f) => {
                const on = pool.includes(f.id);
                return <button key={f.id} className={on ? "on" : ""} aria-pressed={on} onClick={() => setPool((p) => (on ? p.filter((x) => x !== f.id) : [...p, f.id]))}><OrderMark id={f.id} />{focusName(f.id)}</button>;
              })}
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="field-label">Lebensabschnitte · führend</div>
            <SectionList sections={sections} onChange={setSections} start={today} compact />
            {dirty && (
              <div className="note row between wrap">
                <span className="small">Abschnitte geändert — die Fokusse passen noch zur alten Einteilung. Erst neu setzen, dann wählen.</span>
                <button className="btn primary small" onClick={remap}>Fokus neu setzen</button>
              </div>
            )}
            <div className="field-label">Fokusse darüber</div>
            <YearTimeline plan={draft} sections={sections} today={today} view={state.yearView ?? "year"} onView={(yearView) => update((s) => ({ ...s, yearView }))} />
            <div className="stack">
              {future.map((k, i) => {
                const wi = i; // Fenster-Index im Generator: künftige Klammern in Reihenfolge
                const kc = kcalOfKlammer(KLAMMER_BY_ID[k.kind], k.start, k.end, eff, loadOfWindow(sections, k.start, k.end), travelOfWindow(sections, k.start, k.end));
                return (
                  <div key={k.meso} className={`kl-card kl-${k.kind}`}>
                    <div className="kl-head"><KlammerIcon id={k.kind} /> {klammerName(k.kind)} {kinds[wi] && <Sign kind="pin" />}<span className="block-dates">{fmtDate(k.start)} – {fmtDate(k.end)}</span></div>
                    <div className="kl-kinds" role="radiogroup" aria-label={`Fokus ${i + 1}`}>
                      {KLAMMERN.map((d) => <button key={d.id} role="radio" disabled={dirty} aria-checked={k.kind === d.id} aria-label={d.name} title={d.name} className={`kl-${d.id} ${k.kind === d.id ? "on" : ""}`} onClick={() => setKinds((x) => ({ ...x, [wi]: d.id }))}><KlammerIcon id={d.id} /></button>)}
                    </div>
                    <div className="row small muted"><Sign kind={k.kcal ?? "maintenance"} /> {kc.why}</div>
                    <div className="small muted">{whyCut(k, sections)}</div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {step === 2 && (
          <div className="stack">
            <div className="legend" aria-hidden>
              <span><Sign kind="bind-lead" size={12} />trägt das Ziel</span><span><Sign kind="bind-accept" size={12} />teilweise</span><span><Sign kind="bind-none" size={12} />nicht</span>
              <span><Sign kind="deficit" size={12} /><Sign kind="maintenance" size={12} /><Sign kind="surplus" size={12} />Kalorien</span><span><Sign kind="pin" size={12} />von Hand</span>
            </div>
            {(state.ideas ?? []).some((x) => !x.done) && <IdeasList ideas={state.ideas!} title={`${state.ideas!.filter((x) => !x.done).length} Ideen warten`} meta="jetzt einplanen" onChange={(ideas) => update((s) => ({ ...s, ideas }))} />}
            <YearTimeline plan={draft} sections={sections} today={today} balance view={state.yearView ?? "year"} onView={(yearView) => update((s) => ({ ...s, yearView }))} />
            {future.map((k) => (
              <div key={k.meso} className={`kl-card kl-${k.kind}`}>
                <div className="kl-head"><KlammerIcon id={k.kind} /> {klammerName(k.kind)}<span className="block-dates">{fmtDate(k.start)} – {fmtDate(k.end)}</span></div>
                <div className="kl-kinds" role="radiogroup" aria-label="Kalorien">
                  {KCAL_OPTS.map((m) => <button key={m} role="radio" aria-checked={k.kcal === m} className={`kl-${k.kind} ${k.kcal === m ? "on" : ""}`} onClick={() => setKcals((x) => ({ ...x, [k.start]: m }))}><Sign kind={m} /></button>)}
                  {k.parts[0].pin?.kcal && <Sign kind="pin" />}
                </div>
                {k.parts.map((p) => <PartRow key={p.id} slot={slots.get(p.id)} plan={draft} p={p} pool={pool} steer={steer} aims={aimsOf(aim, aims)} dev={shapeDev(shape)} elan={elan ? 1 : 0} gymDays={gymDaysOf(state)} open={open === p.start} onToggle={() => setOpen((o) => (o === p.start ? null : p.start))} onPick={(id) => { setOrders((x) => ({ ...x, [p.start]: id })); setOpen(null); }}
                  onSlot={(which, v) => setSlotPick((x) => ({ ...x, [p.start]: { ...x[p.start], [which]: v } }))} />)}
              </div>
            ))}
          </div>
        )}

        <div className="sticky-actions">
          {step > 0 ? <button className="btn ghost" onClick={() => setStep(step - 1)}>Zurück</button> : <button className="btn ghost" onClick={onClose}>Abbrechen</button>}
          {step < STEPS.length - 1 ? <button className="btn primary" onClick={() => go(step + 1)}>Weiter</button> : <button className="btn primary" onClick={apply}>Übernehmen</button>}
        </div>
      </div>
    </Modal>
  );
}

function PartRow({ plan, p, pool, steer, aims, dev, elan, gymDays, open, onToggle, onPick, onSlot, slot }: { plan: PlanBlock[]; p: PlanBlock; pool: string[]; steer: DeficitWeights; aims: AimPrio[]; dev?: ShapeDev; elan: number; gymDays: number; open: boolean; onToggle: () => void; onPick: (id: string) => void; onSlot: (which: "s1" | "s2", v: string | undefined) => void; slot?: YearSlot }) {
  const f = FOCUS_BY_ID[p.focusId];
  const k = KLAMMER_BY_ID[p.klammer!];
  const alts = open ? rankInKlammer(plan, p.id, pool, steer, aims, gymDays, dev, elan).filter((r) => r.f.id !== p.focusId).slice(0, 4) : [];
  return (
    <>
      <button className="kl-part btn ghost small" onClick={onToggle} aria-expanded={open}>
        <OrderMark id={p.focusId} />
        <span className="kl-name">{focusName(p.focusId)}</span>
        {f && <Sign kind={`bind-${bindOf(f, k)}`} />}
        {p.pin?.focus && <Sign kind="pin" />}
        <span className="block-dates">{fmtDate(p.start)} – {fmtDate(p.end)}</span>
      </button>
      <SlotLine f={f} p={p} slot={slot} onSlot={onSlot} />
      {open && (
        <div className="alt-row">
          {alts.map((r) => <button key={r.f.id} onClick={() => onPick(r.f.id)}><Sign kind={`bind-${r.bind}`} size={12} />{focusName(r.f.id)}</button>)}
        </div>
      )}
    </>
  );
}

/** Schwerpunkt 1 und 2 eines Teils (1.68): sichtbar im Schritt „Orden“, der Stift öffnet die Wahl */
function SlotLine({ f, p, slot, onSlot }: { f?: Focus; p: PlanBlock; slot?: YearSlot; onSlot: (which: "s1" | "s2", v: string | undefined) => void }) {
  const [edit, setEdit] = useState(false);
  if (!f || !slotEligible(f)) return null;
  const s1 = p.sharpen === "off" ? null : (p.sharpen as DomainId | undefined) ?? slot?.domain ?? null;
  const s2 = !s1 || p.sharpenS2 === "off" ? null : (p.sharpenS2 as DomainId | undefined) ?? slot?.domain2 ?? null;
  const opts = (which: "s1" | "s2") => (Object.keys(SHARPEN) as DomainId[]).filter((d) => !interferes(f, d) && (which === "s1" || (d !== s1 && s2Allowed(f, p, d))));
  return (
    <div className="kl-slot small muted row wrap" style={{ gap: 6 }}>
      <span>{s1 ? <>S1 {domainName(s1)}{!p.sharpen && slot?.purpose ? ` · ${PURPOSE_LABEL[slot.purpose]}` : ""}</> : "Kein Schwerpunkt"}{s2 ? <> · S2 {domainName(s2)} (kürzer)</> : null}</span>
      <button className="note-btn" onClick={() => setEdit((o) => !o)} aria-label="Schwerpunkte ändern" title="Schwerpunkte ändern">✎</button>
      {edit && (
        <div className="row wrap" style={{ gap: 6, width: "100%" }}>
          <select aria-label="Schwerpunkt 1" value={p.sharpen ?? ""} onChange={(e) => onSlot("s1", e.target.value || undefined)}>
            <option value="">S1 automatisch{slot?.domain ? `: ${domainName(slot.domain)}` : ""}</option>
            {opts("s1").map((d) => <option key={d} value={d}>S1 {domainName(d)}</option>)}
            <option value="off">S1 aus</option>
          </select>
          {s1 && (
            <select aria-label="Schwerpunkt 2" value={p.sharpenS2 ?? ""} onChange={(e) => onSlot("s2", e.target.value || undefined)}>
              <option value="">S2 automatisch{slot?.domain2 ? `: ${domainName(slot.domain2)}` : ""}</option>
              {opts("s2").map((d) => <option key={d} value={d}>S2 {domainName(d)}</option>)}
              <option value="off">S2 aus</option>
            </select>
          )}
        </div>
      )}
    </div>
  );
}

