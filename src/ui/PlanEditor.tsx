import { useState } from "react";
import { OrderMark } from "./OrderIcon";
import { FOCI, FOCUS_BY_ID, SHARPEN } from "../data";
import { coveredBy, domainName, interferes, PURPOSE_LABEL, s2Allowed, slotEligible, type DomainId, type SlotPlan, type SlotsPlan } from "../engine/sharpen";
import type { DeficitWeights } from "../engine/sequence";
import { timeBias } from "../engine/sequence";
import { KCAL_LABEL } from "../engine/kcal";
import { orderTips } from "../engine/nutrition";
import { NutritionList } from "./Nutrition";
import type { Kcal, KlammerDef, Section } from "../types";
import { addDays, blockFocus, blockWeeks, fitScore, fmtDate, focusName, isoDate, isTestBlock, mondayOf } from "../engine/plan";
import { uid } from "../store";
import type { EquipmentProfile, Focus, Load, PlanBlock, UserProfile, Weekday } from "../types";
import { WEEKDAYS } from "../types";
import { Check, Collapse, Field, Modal, Seg } from "./common";
import { FocusDetail } from "./FociBrowser";
import { PlanStack } from "./PlanStack";
import { rankFor, type Aim } from "../engine/sequence";
import { aimsOf, bindOf, FLAG_TEXT, flagsOf, rankInKlammer, klammerName, type AimPrio, type KlammerView } from "../engine/klammer";
import { YearTimeline } from "./YearPicture";
import { IdeaNote, IdeasList, type Idea } from "./Ideas";
import type { YearView } from "../engine/yearview";
import { KlammerIcon, Sign } from "./Signs";
import { KLAMMER_BY_ID } from "../data";
import { mergeNext, nextOf, setTestWeek, splitBlock, testAfter } from "../engine/stack";

export const LOAD_LABEL: Record<Load, string> = { high: "hoch", medium: "mittel", low: "niedrig" };
/** Wie viel Alltagslast ein Orden verträgt, als kurzer Text */
export const LOAD_FIT_LABEL: Record<Load, string> = { high: "auch bei viel Alltagslast", medium: "bei mittlerer Alltagslast", low: "nur bei wenig Alltagslast" };
export function levelLabel(l: string): string {
  return l.replace("beginner", "Einsteiger").replace("intermediate", "Fortgeschrittene").replace("advanced", "Erfahrene");
}
export const GOAL_LABEL: Record<string, string> = {
  hypertrophy: "Muskelaufbau", strength: "Kraft", power: "Sprungkraft", speed: "Schnelligkeit", conditioning: "Kondition",
  endurance: "Ausdauer", fatloss: "Fett verlieren", skill: "Skill", mobility: "Beweglichkeit", wellbeing: "Wohlbefinden", test: "Testen",
};

export function WeekEditor({ schedule, profiles, onChange, allowEmpty }: { schedule: Partial<Record<Weekday, string | null>>; profiles: EquipmentProfile[]; onChange: (s: Partial<Record<Weekday, string | null>>) => void; allowEmpty?: boolean }) {
  const count = WEEKDAYS.filter((d) => schedule[d]).length;
  return (
    <div className="stack">
      {WEEKDAYS.map((d) => (
        <div key={d} className="week-row">
          <span className="day">{d}</span>
          <select value={schedule[d] ?? ""} onChange={(e) => onChange({ ...schedule, [d]: e.target.value || null })}>
            <option value="">kein Training</option>
            {profiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      ))}
      <div className={`muted small ${!allowEmpty && count < 3 ? "warn" : ""}`}>
        {count === 0 && allowEmpty ? "Kein eigener Wochenplan: Es gilt der allgemeine." : `${count} Trainingstage. ${count < 3 ? "Die Orden brauchen mindestens 3." : count > 4 ? "Ab dem fünften Tag kommen optionale Einheiten dazu, falls der Orden welche hat." : ""}`}
      </div>
    </div>
  );
}

const GOAL_GROUPS: { label: string; goals: string[] }[] = [
  { label: "Alle", goals: [] },
  { label: "Muskeln", goals: ["hypertrophy"] },
  { label: "Kraft & Schnelligkeit", goals: ["strength", "power", "speed"] },
  { label: "Ausdauer & Kondition", goals: ["endurance", "conditioning", "fatloss"] },
  { label: "Ruhe & Beweglichkeit", goals: ["wellbeing", "mobility"] },
  { label: "Skill", goals: ["skill"] },
];

export function FocusPicker({ load, value, onPick, profile, days, restrict, klammer }: { load: Load; value?: string; onPick: (id: string) => void; profile?: EquipmentProfile; days?: number; restrict?: string[]; klammer?: KlammerDef }) {
  const [detail, setDetail] = useState<Focus | null>(null);
  const [group, setGroup] = useState(0);
  const goals = GOAL_GROUPS[group].goals;
  const ranked = [...FOCI]
    .map((f) => ({ f, ...fitScore(f, load) }))
    .filter(({ f }) => (!goals.length || goals.includes(f.goals.primary) || f.id === value) && (!restrict || restrict.includes(f.id) || f.id === value))
    .sort((a, b) => (b.score >= 0 ? 1 : 0) - (a.score >= 0 ? 1 : 0));
  return (
    <div className="stack">
      <div className="chips" role="radiogroup" aria-label="Nach Ziel filtern">
        {GOAL_GROUPS.map((g, i) => (
          <button key={g.label} role="radio" aria-checked={group === i} className={group === i ? "on" : ""} onClick={() => setGroup(i)}>{g.label}</button>
        ))}
      </div>
      {ranked.map(({ f, score, reasons }) => (
        <div key={f.id} className={`focus-card ${value === f.id ? "on" : ""} ${score < 0 ? "dim" : ""}`}>
          <OrderMark id={f.id} />
          <button className="focus-main" onClick={() => onPick(f.id)} aria-pressed={value === f.id}>
            <div className="focus-name row">{klammer && <Sign kind={`bind-${bindOf(f, klammer)}`} />}{focusName(f.id)}{value === f.id && <Sign kind="ok" label="gewählt" />}{score < 0 && <Sign kind="off" label={`passt nicht: ${reasons.filter((r) => /braucht|keine/.test(r)).join(", ")}`} />}</div>
            <div className="focus-tag">{f.tagline}</div>
            <div className="focus-meta">{GOAL_LABEL[f.goals.primary]}{f.weeks.min === f.weeks.max ? ` · fest ${f.weeks.min} Wochen` : ""} · {f.session_min} Min</div>
          </button>
          <button className="btn ghost small" onClick={() => setDetail(f)}>Details</button>
        </div>
      ))}
      {detail && <Modal title={detail.name} onClose={() => setDetail(null)} wide><FocusDetail f={detail} profile={profile} days={days} /></Modal>}
    </div>
  );
}

/** Bearbeitungsseite einer Phase: erst die Phase (Name, Last), dann der Orden (Empfehlung zuerst),
    dann Aufteilen (Teilen, Verbinden), zuletzt Feinheiten (Zeitraum, eigener Wochenplan, Schwerpunkt-Slot). */
export function BlockForm({ block, profiles, days, user, slotInfo, onSave, onCancel, onDelete, plan, aim = "allround", deficits = [], steer = [], onStructure, today, aims, gymDays }: {
  block: PlanBlock; profiles: EquipmentProfile[]; days?: number; user?: UserProfile; slotInfo?: (b: PlanBlock) => SlotsPlan;
  onSave: (b: PlanBlock, opts?: { test?: boolean }) => void; onCancel: () => void; onDelete?: () => void;
  plan?: PlanBlock[]; aim?: Aim; deficits?: DeficitWeights; steer?: DeficitWeights; onStructure?: (p: PlanBlock[]) => void; today?: string; aims?: AimPrio[]; gymDays?: number;
}) {
  const [b, setB] = useState<PlanBlock>(block);
  const [ownWeek, setOwnWeek] = useState(!!block.schedule && Object.values(block.schedule).some(Boolean));
  const [all, setAll] = useState(false);
  // Testwoche am Ende: die letzte Woche der Phase wird Testwoche (ab 3 Wochen)
  const test = !!(plan && testAfter(plan, block));
  const f = blockFocus(b);
  const weeks = blockWeeks(b);
  const valid = b.start <= b.end && (!!f || isTestBlock(b));
  const day = today ?? isoDate(new Date());
  if (isTestBlock(b)) return (
    <div className="stack">
      <p className="muted">Eine eigene Woche nur für Tests: vier Cups an bis zu drei Tagen (Park, Studio, Zuhause), jeder frisch. Die Woche davor spitzt zu: weniger Sätze, gleiche Gewichte. Die Auswertung schlägt danach einen Schwerpunkt vor.</p>
      <div className="row two">
        <Field label="Beginn"><input type="date" value={b.start} onChange={(e) => setB({ ...b, start: e.target.value, end: addDays(e.target.value, 6) })} /></Field>
        <Field label="Ende"><input type="date" value={b.end} onChange={(e) => setB({ ...b, end: e.target.value })} /></Field>
      </div>
      <div className="sticky-actions">
        {onDelete && <button className="btn danger" onClick={onDelete}>Löschen</button>}
        <button className="btn ghost" onClick={onCancel}>Abbrechen</button>
        <button className="btn primary" disabled={!valid} onClick={() => onSave(b)}>Speichern</button>
      </div>
    </div>
  );
  // Empfehlung mit den Einstellungen dieser Seite (Last), Rest des Plans wie er ist
  const draftPlan = plan ? (plan.some((x) => x.id === b.id) ? plan.map((x) => (x.id === b.id ? b : x)) : [...plan, b]) : [b];
  const k = b.klammer ? KLAMMER_BY_ID[b.klammer] : undefined;
  const parts = b.meso && plan ? plan.filter((x) => x.meso === b.meso && !isTestBlock(x)).sort((x, y) => x.start.localeCompare(y.start)) : [];
  // In einer Klammer: Zielbindung, Variation, Verlauf (rankInKlammer); sonst die Empfehlung wie bisher
  const ranked: { id: string; bind?: "lead" | "accept" | "none"; why?: string }[] = k
    ? rankInKlammer(draftPlan, b.id, user?.pool, steer, aimsOf(aim, aims), gymDays).slice(0, 5).map((r) => ({ id: r.f.id, bind: r.bind }))
    : rankFor(draftPlan, b.id, aim, deficits, steer).map((r) => ({ ...r, score: r.score + timeBias(b, r.f) })).sort((x, y) => y.score - x.score).slice(0, 5).map((r) => ({ id: r.f.id, why: r.reasons.slice(0, 2).join(", ") }));
  const locked = b.start <= day; // laufende Phase: Orden nicht hier wechseln (eingefroren)
  const inPlan = !!plan?.some((x) => x.id === b.id);
  const nx = plan && inPlan ? nextOf(plan, b) : undefined;
  const flags = flagsOf(b);
  const save = () => {
    const pin = { ...b.pin };
    if (b.focusId !== block.focusId) pin.focus = true;
    if (b.kcal !== block.kcal) pin.kcal = true;
    onSave(Object.keys(pin).length ? { ...b, pin } : b, { test });
  };
  return (
    <div className="stack">
      {k && (
        <div className={`kl-card kl-${k.id}`}>
          <div className="kl-head"><KlammerIcon id={k.id} /> {klammerName(k.id)}{b.pin?.klammer && <Sign kind="pin" />}<span className="block-dates">Teil {parts.findIndex((x) => x.id === b.id) + 1} von {parts.length}</span></div>
        </div>
      )}
      <div className="label teal"><span className="bar" />Orden · {weeks} Wochen</div>
      {flags.length > 0 && (
        <div className="stack">
          {flags.map((x) => <div key={x} className="row small"><Sign kind={x === "off-goal" ? "off" : "warn"} /> {FLAG_TEXT[x]}</div>)}
        </div>
      )}
      {locked ? (
        <p className="muted small">{f ? focusName(f.id) : "–"} läuft schon. Einen anderen Orden wählst du für die nächste Phase.</p>
      ) : (
        <div className="sc-alts">
          {ranked.map((r, i) => (
            <button key={r.id} className={`sc-alt ${r.id === b.focusId ? "on" : ""}`} aria-pressed={r.id === b.focusId} onClick={() => setB({ ...b, focusId: r.id })}>
              <span className="row">{r.bind && <Sign kind={`bind-${r.bind}`} />}<strong>{focusName(r.id)}</strong>{i === 0 && <span className="tag rec">empfohlen</span>}{r.id === b.focusId && b.pin?.focus && <Sign kind="pin" />}</span>
              <span className="muted small">{FOCUS_BY_ID[r.id]?.tagline}{r.why ? ` · ${r.why}` : ""}</span>
            </button>
          ))}
          <button className="sc-alt muted" aria-expanded={all} onClick={() => setAll((x) => !x)}>{all ? "Weniger" : "Alle Orden …"}</button>
          {all && <FocusPicker load={b.load} value={b.focusId} onPick={(focusId) => setB({ ...b, focusId })} profile={profiles[0]} days={b.schedule && Object.values(b.schedule).some(Boolean) ? Object.values(b.schedule).filter(Boolean).length : days} klammer={k} />}
        </div>
      )}

      {user?.level !== "einsteiger" && (
        <Field label={<span className="row">Kalorien{b.pin?.kcal && <Sign kind="pin" />}</span>}>
          <div className="kl-kinds" role="radiogroup" aria-label="Kalorien">
            {(["deficit", "maintenance", "surplus"] as Kcal[]).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={b.kcal === m} aria-label={KCAL_LABEL[m]} title={KCAL_LABEL[m]} className={`${k ? `kl-${k.id}` : "kl-gpp"} ${b.kcal === m ? "on" : ""}`} onClick={() => setB({ ...b, kcal: b.kcal === m ? undefined : m })}><Sign kind={m} /></button>
            ))}
          </div>
          {f && b.kcal && <NutritionList tips={orderTips(f, b.kcal, user?.bodyweight ?? null)} />}
        </Field>
      )}

      {f && !f.medley?.length && b.end >= day && (<>
        <SlotField f={f} label="Schwerpunkt" value={b.sharpen} auto={slotInfo?.({ ...b, sharpen: undefined }).s1} hint="Ein Slot je Orden, im Jahr verteilt: Testdefizit, Erhalt, Double down oder Sekundärziel." onChange={(sharpen) => setB({ ...b, sharpen })} />
        {slotEligible(f) && b.sharpen !== "off" && (
          <Field label="Schwerpunkt 2" hint={b.sharpenS2 === "off" ? "Nur ein Schwerpunkt." : "Kürzer als Schwerpunkt 1 (etwa 8–10 statt 12–15 Minuten), an einem eigenen Tag. Nicht bei Skill-Orden; Explosiv ohne Ausdauer, Erneuerung nur Leichtes."}>
            <select value={b.sharpenS2 ?? ""} onChange={(e) => setB({ ...b, sharpenS2: e.target.value || undefined })}>
              <option value="">Automatisch{(() => { const s2 = slotInfo?.({ ...b, sharpenS2: undefined }).s2; return s2?.domain ? `: ${domainName(s2.domain)}${s2.purpose ? ` · ${PURPOSE_LABEL[s2.purpose]}` : ""}` : " (derzeit keiner)"; })()}</option>
              {Object.keys(SHARPEN).filter((d) => !interferes(f, d as DomainId) && s2Allowed(f, b, d as DomainId) && d !== b.sharpen).map((d) => <option key={d} value={d}>{domainName(d as DomainId)}</option>)}
              <option value="off">Aus</option>
            </select>
          </Field>
        )}
        <label className="row small" style={{ gap: 8 }}><input type="checkbox" checked={!!b.unilateral} onChange={(e) => setB({ ...b, unilateral: e.target.checked || undefined })} /> Seiten ausgleichen: je Einheit eine Nebenübung für Oberkörper und Beine einseitig</label>
      </>)}


      {onStructure && inPlan && b.end >= day && (weeks >= 2 || nx) && (
        <div className="row wrap">
          {weeks >= 2 && <button className="btn ghost small" onClick={() => onStructure(splitBlock(plan!, b.id, uid("b"), day))}>In zwei Phasen teilen</button>}
          {nx && nx.start > day && <button className="btn ghost small" onClick={() => onStructure(mergeNext(plan!, b.id, day))}>Mit {focusName(nx.focusId)} verbinden</button>}
        </div>
      )}

      <Collapse title="Mehr" meta="Name, Last, Zeitraum, Wochenplan">
        <div className="stack">
          <Field label="Name" hint="z. B. Wintersemester, Ferien, Projektphase">
            <input type="text" value={b.label} onChange={(e) => setB({ ...b, label: e.target.value })} />
          </Field>
          <Field label="Alltagslast" hint="Kommt aus den Lebensabschnitten; hier nur für diese Phase überschreiben.">
            <Seg value={b.load} options={[{ value: "low", label: "niedrig" }, { value: "medium", label: "mittel" }, { value: "high", label: "hoch" }]} onChange={(load) => setB({ ...b, load })} />
          </Field>
          <div className="row two">
            <Field label="Beginn"><input type="date" value={b.start} onChange={(e) => setB({ ...b, start: e.target.value })} /></Field>
            <Field label="Ende"><input type="date" value={b.end} onChange={(e) => setB({ ...b, end: e.target.value })} /></Field>
          </div>
          {b.start !== mondayOf(b.start) && (
            <div className="muted small">Beginn mittendrin — Woche 1 wird die Anlaufwoche: gezählt werden nur die Tage ab {fmtDate(b.start)}, der Orden endet wie geplant.</div>
          )}
          <Check checked={ownWeek} onChange={(v) => { setOwnWeek(v); if (!v) setB({ ...b, schedule: undefined }); }} label="Eigener Wochenplan für diese Phase" />
          {ownWeek && <WeekEditor schedule={b.schedule ?? {}} profiles={profiles} onChange={(schedule) => setB({ ...b, schedule })} allowEmpty />}
        </div>
      </Collapse>
      <div className="sticky-actions">
        {onDelete && <button className="btn danger" onClick={onDelete}>Löschen</button>}
        <button className="btn ghost" onClick={onCancel}>Abbrechen</button>
        <button className="btn primary" disabled={!valid} onClick={save}>{f ? "Speichern" : "Erst Orden wählen"}</button>
      </div>
    </div>
  );
}

/** Schwerpunkt-Slot einer Phase: automatisch (Testwoche bzw. Sekundärziel), fester Bereich oder aus */
function SlotField({ f, label, hint, value, auto, onChange }: { f: Focus; label: string; hint: string; value?: string; auto?: SlotPlan; onChange: (v: string | undefined) => void }) {
  return (
    <Field label={label} hint={value ? (value === "off" ? "Kein Schwerpunkt; an einem Tag mehr vom Ordensziel, wenn es kein Junk-Volumen wäre." : SHARPEN[value]?.why) : !slotEligible(f) ? "Kurzer Orden ohne Slot: an einem Tag mehr vom Ordensziel, wenn es kein Junk-Volumen wäre." : auto?.reason || hint}>
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value || undefined)}>
        <option value="">Automatisch{auto?.domain ? `: ${domainName(auto.domain)}${auto.purpose ? ` · ${PURPOSE_LABEL[auto.purpose]}` : ""}` : slotEligible(f) ? ": mehr vom Ordensziel" : " (derzeit keiner)"}</option>
        {/* Kurze Orden (unter 45 Min) haben keinen Slot: nur Automatisch (mehr vom Ordensziel) oder Aus */}
        {slotEligible(f) && Object.entries(SHARPEN).map(([id, d]) => <option key={id} value={id} disabled={interferes(f, id as DomainId) || coveredBy(f, id as DomainId)}>{d.name}{interferes(f, id as DomainId) ? " (widerspricht dem Ziel des Ordens)" : coveredBy(f, id as DomainId) ? " (trainiert der Orden schon)" : ""}</option>)}
        <option value="off">Aus</option>
      </select>
    </Field>
  );
}

export function newBlock(plan: PlanBlock[]): PlanBlock {
  const last = [...plan].sort((a, c) => a.end.localeCompare(c.end)).pop();
  const start = last ? addDays(last.end, 1) : mondayOf(isoDate(new Date()));
  return { id: uid("b"), focusId: "", label: "", start, end: addDays(start, 7 * 10 - 1), load: "medium", travel: false };
}

export function PlanList({ net, plan, profiles, days, user, sections, deficits, slotInfo, onChange, today, aim: aimIn, steer, onKlammer, aims, gymDays, yearView, onYearView, ideas, onIdeas }: { net?: React.ReactNode; ideas?: Idea[]; onIdeas?: (x: Idea[]) => void; yearView?: YearView; onYearView?: (v: YearView) => void; plan: PlanBlock[]; profiles: EquipmentProfile[]; days?: number; user?: UserProfile; sections?: Section[]; deficits?: DeficitWeights; deficitNames?: string[]; slotInfo?: (b: PlanBlock) => SlotsPlan; onChange: (p: PlanBlock[]) => void; today: string; aim?: Aim; steer?: DeficitWeights; testPolicy?: "each" | "twice" | "none"; onKlammer?: (k: KlammerView) => void; aims?: AimPrio[]; gymDays?: number }) {
  const aim: Aim = aimIn ?? (deficits?.length ? "deficits" : "allround");
  const [edit, setEdit] = useState<PlanBlock | null>(null);
  // Antippen zeigt erst, was der Orden abbildet; Bearbeiten ist der zweite Schritt
  const [view, setView] = useState<PlanBlock | null>(null);
  const [testView, setTestView] = useState<PlanBlock | null>(null);
  const sorted = [...plan].sort((a, b) => a.start.localeCompare(b.start));
  const open = (b: PlanBlock) => (blockFocus(b) ? setView(b) : setEdit(b));
  // Zeitstrahl › Detailstreifen: zur Karte der Phase springen und sie kurz hervorheben (die Liste bleibt der Ort zum Bearbeiten)
  const jump = (b: PlanBlock) => {
    const el = document.querySelector<HTMLElement>(`[data-block="${b.id}"]`);
    if (!el) { open(b); return; }
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
    window.setTimeout(() => el.classList.remove("flash"), 1500);
  };
  const gaps: string[] = [];
  for (let i = 1; i < sorted.length; i++) if (addDays(sorted[i - 1].end, 1) < sorted[i].start) gaps.push(`${fmtDate(addDays(sorted[i - 1].end, 1))}–${fmtDate(addDays(sorted[i].start, -1))}`);
  for (let i = 1; i < sorted.length; i++) if (sorted[i].start <= sorted[i - 1].end) gaps.push(`Überschneidung bei ${fmtDate(sorted[i].start)}`);
  return (
    <div className="stack">
      {/* Seit 1.57 steht die Jahresbilanz hier im Jahr-Reiter (vorher im Stand, der das Jahr doppelt zeigte) */}
      <YearTimeline plan={plan} sections={sections} today={today} balance view={yearView} onView={onYearView} onBlock={open} onJump={jump} onKlammer={onKlammer} onTest={(b) => setTestView(b)} />
      {/* 1.63: Netz unter der Draufsicht des Jahres */}
      {net}
      <PlanStack plan={plan} today={today} sections={sections} onChange={onChange} onKlammer={onKlammer}
        onView={(b) => setView(b)} onEdit={(b) => setEdit(b)} testView={testView} setTestView={setTestView} />
      {gaps.length > 0 && <div className="note warn row"><Sign kind="warn" /> {gaps.join("; ")}</div>}
      <div className="row wrap">
        <button className="btn ghost small" onClick={() => { const nb = newBlock(plan); const p = [...plan, nb]; const top = rankFor(p, nb.id, aim, deficits ?? [], steer)[0]; onChange(top ? p.map((x) => (x.id === nb.id ? { ...x, focusId: top.f.id } : x)) : p); }}>+ Phase anhängen</button>
        {onIdeas && <IdeaNote onAdd={(t) => onIdeas([...(ideas ?? []), { date: isoDate(new Date()), text: t }])} />}
      </div>
      {onIdeas && ideas && <IdeasList ideas={ideas} onChange={onIdeas} />}
      {view && blockFocus(view) && (
        <Modal title={focusName(view.focusId)} onClose={() => setView(null)} wide>
          <div className="stack">
            <div className="row between wrap">
              <span className="muted small">{fmtDate(view.start)} – {fmtDate(view.end)} · {view.label || "–"} · Last {LOAD_LABEL[view.load]} · {blockWeeks(view)} Wochen</span>
              <button className="btn small" onClick={() => { setEdit(view); setView(null); }}>Phase bearbeiten</button>
            </div>
            <FocusDetail f={blockFocus(view)!} profile={profiles[0]} days={days} skills={user?.skills ? new Set(user.skills) : null} />
          </div>
        </Modal>
      )}
      {edit && (
        <Modal title={plan.some((x) => x.id === edit.id) ? "Phase bearbeiten" : "Neue Phase"} onClose={() => setEdit(null)} wide>
          <BlockForm block={edit} profiles={profiles} days={days} user={user} slotInfo={slotInfo} plan={plan} today={today}
            aim={aim} aims={aims} gymDays={gymDays} deficits={deficits ?? []} steer={steer} onStructure={(p) => { onChange(p); setEdit(null); }}
            onCancel={() => setEdit(null)}
            onDelete={plan.some((x) => x.id === edit.id) ? () => { if (!confirm(`Phase ${fmtDate(edit.start)}–${fmtDate(edit.end)} löschen? Einträge im Log bleiben erhalten.`)) return; onChange(plan.filter((x) => x.id !== edit.id)); setEdit(null); } : undefined}
            onSave={(nb, o) => {
              const p = plan.some((x) => x.id === nb.id) ? plan.map((x) => (x.id === nb.id ? nb : x)) : [...plan, nb];
              onChange(o?.test === undefined || isTestBlock(nb) ? p : setTestWeek(p, nb.id, o.test, uid("b")));
              setEdit(null);
            }} />
        </Modal>
      )}
    </div>
  );
}
