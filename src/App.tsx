import { skillsToAdd } from "./engine/stars";
import { pinAutoSlots, unpinAutoSlots } from "./engine/sharpen";
import { fillKlammern, gymDaysOf } from "./engine/klammer";
import { useEffect, useRef, useState } from "react";
import { autoBackup } from "./backup";
import { isoDate } from "./engine/plan";
import { seasonOf } from "./engine/season";
import { useAppState } from "./store";
import { dropFutureTests } from "./engine/stack";
import { applyTransitionDecision, pendingTransition } from "./engine/transition";
import { Almanac } from "./ui/Almanac";
import { Onboarding } from "./ui/Onboarding";
import { PlanList } from "./ui/PlanEditor";
import { yearAimOf } from "./ui/SectionsCard";
import { YearWizard } from "./ui/YearWizard";
import { addDays, freezePlan, setOrderNames, trainingDays } from "./engine/plan";
import { deficitsBefore, deficitWeights, slotsFor } from "./engine/sharpen";
import { residualClocks } from "./engine/residual";
import { steerWeights } from "./engine/steer";
import { Setup } from "./ui/Setup";
import { TimerBar, TimerProvider } from "./ui/Timer";
import { Today } from "./ui/Today";
import { unlockAudio } from "./audio";
import { Help } from "./ui/Help";
import { Dashboard } from "./ui/Dashboard";
import { YearNetCard } from "./ui/YearNet";
import { TabIcon } from "./ui/Signs";
import { Modal } from "./ui/common";
import { TransitionDialog } from "./ui/TransitionDialog";

type Tab = "heute" | "plan" | "stand" | "almanach" | "setup";
const TABS: { k: Tab; l: string }[] = [
  { k: "heute", l: "Heute" }, { k: "plan", l: "Jahr" }, { k: "stand", l: "Stand" }, { k: "almanach", l: "Almanach" },
];

export default function App() {
  const [state, update, replace] = useAppState();
  setOrderNames(state.user);
  useEffect(() => {
    const t = state.theme ?? "auto";
    if (t === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
  }, [state.theme]);
  // Jahreszeit des Designs (1.69): Winter oder Sommer, Wechsel an der Ordensgrenze nahe Frühlings- und Herbstanfang
  const season = seasonOf(state.plan, isoDate(new Date()));
  useEffect(() => { document.documentElement.dataset.season = season; }, [season]);
  // Einmalig: festgeschriebene Schwerpunkte, die „Automatisch“ entsprechen, wieder automatisch
  useEffect(() => { if (!state.autoSlots) update((s) => unpinAutoSlots(s)); }, [state.autoSlots]); // eslint-disable-line react-hooks/exhaustive-deps
  // Laufende Phase: automatische Schwerpunkt-Wahl festhalten (1.47), damit sie nicht mitten in der Phase springt
  useEffect(() => { const next = pinAutoSlots(state); if (next) update((s) => pinAutoSlots(s) ?? s); }, [state.plan, state.checkpoints]);
  // Phasen ohne Fokus bekommen ihn aus der Hauptachse ihres Ordens (1.71.4)
  useEffect(() => { if (fillKlammern(state.plan)) update((s) => { const p = fillKlammern(s.plan); return p ? { ...s, plan: p } : s; }); }, [state.plan]); // eslint-disable-line react-hooks/exhaustive-deps
  // Skill-Sterne (1.51): Was das Log neu verdient, setzt die passenden Können-Häkchen (nie entfernt)
  useEffect(() => { if (skillsToAdd(state)) update((s) => { const add = skillsToAdd(s); return add ? { ...s, user: { ...s.user, skills: [...(s.user.skills ?? []), ...add] } } : s; }); }, [state.sessions]); // eslint-disable-line react-hooks/exhaustive-deps
  // Browser bitten, die Daten nicht von sich aus zu löschen (schützt nicht vor manuellem Löschen)
  useEffect(() => { navigator.storage?.persist?.().catch(() => undefined); }, []);
  // Automatische Sicherung, sobald eine Einheit abgeschlossen wurde
  const doneCount = state.sessions.filter((s) => s.done).length;
  const lastDone = useRef(doneCount);
  useEffect(() => {
    if (doneCount > lastDone.current) {
      autoBackup(state, isoDate(new Date())).then((r) => { if (r) update((s) => ({ ...s, lastBackup: isoDate(new Date()) })); });
    }
    lastDone.current = doneCount;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doneCount]);
  // Gestartete Phasen behalten den Stand ihres Ordens; spätere Änderungen an den Orden-Daten gelten erst nach „übernehmen“
  const todayIso = isoDate(new Date());
  useEffect(() => {
    if (freezePlan(state.plan, todayIso)) update((s) => ({ ...s, plan: freezePlan(s.plan, todayIso) ?? s.plan }));
  }, [state.plan, todayIso, update]);
  // 1.53: keine Testwochen mehr — künftige Testwochen gehen an die Phase davor zurück
  useEffect(() => {
    if (dropFutureTests(state.plan, todayIso)) update((s) => ({ ...s, plan: dropFutureTests(s.plan, todayIso) ?? s.plan }));
  }, [state.plan, todayIso, update]);
  const [tab, setTab] = useState<Tab>("heute");
  const [help, setHelp] = useState(false);
  const [wizard, setWizard] = useState<number | null>(null);
  // Aus der Testwoche geöffnet: Assistent startet mit „Defizite zuerst“ und zeigt, was die Tests ergeben haben
  const [fromTest, setFromTest] = useState(false);
  const today = isoDate(new Date());
  const transition = pendingTransition(state, today);
  const [transitionDismissed, setTransitionDismissed] = useState<string | null>(null);
  // Allrounder: Defizite der letzten Testwoche für Blockfolge und Schwerpunkt-Slot
  const src = deficitsBefore(state, addDays(today, 1)); // 1.76: Allrounder/Spezialist entfällt, Testdefizite zählen immer
  const deficits = src ? deficitWeights(src.list) : [];
  const deficitNames = src?.list.map((d) => d.name) ?? [];
  // Residual-Uhren: Tage seit dem letzten wirksamen Reiz je Bereich, für Karte und Plan-Stapel
  const clocks = residualClocks(state, today);
  // Domänen-Bilanz: effektive Wochen je Bereich, für Karte und Plan-Stapel
  // Lenkung: rote Uhren als Gewichte für Blockfolge und Meso-Wizard (Vorschlag, nie Einplanung)
  const steer = steerWeights(clocks);

  if (!state.onboarded) {
    return <div className="app" onPointerDown={unlockAudio}><Onboarding state={state} update={update} replace={replace} today={today} /></div>;
  }
  return (
    <TimerProvider>
      <div className="app" onPointerDown={unlockAudio}>
        <header className="topbar">
          <div className="brand">Order</div>
          <div className="topbar-right">
            {state.user.name && <div className="muted small">{state.user.name}</div>}
            <button className="help" onClick={() => setHelp(true)} aria-label="Anleitung">?</button>
            <button className={`help ${tab === "setup" ? "on" : ""}`} onClick={() => setTab(tab === "setup" ? "heute" : "setup")} aria-label="Setup" title="Setup"><TabIcon k="setup" /></button>
          </div>
        </header>
        <main className="main">
          {tab === "heute" && <Today state={state} update={update} today={today} goPlan={() => setTab("plan")} onOptimize={() => { setFromTest(true); setWizard(0); }} deficitNames={deficitNames} transition={transition} onTransition={() => setTransitionDismissed(null)} />}
          {tab === "plan" && (
            <div className="stack">
              <div className="plan-head">
                <button className="btn primary" onClick={() => setWizard(0)}>Jahr planen</button>
              </div>
              <PlanList plan={state.plan} profiles={state.equipment} days={trainingDays(state).length} user={state.user} sections={state.sections} today={today}
                deficits={deficits} deficitNames={deficitNames} slotInfo={(b) => slotsFor(state, b)} aim={yearAimOf(state, deficits)} aims={state.yearAims} gymDays={gymDaysOf(state)} steer={steer}
                net={<YearNetCard state={state} today={today} compact />}
                onKlammer={() => setWizard(2)} yearView={state.yearView ?? "year"} onYearView={(yearView) => update((s) => ({ ...s, yearView }))}
                ideas={state.ideas ?? []} onIdeas={(ideas) => update((s) => ({ ...s, ideas }))}
                onChange={(plan) => update((s) => ({ ...s, plan }))} />
            </div>
          )}
          {wizard !== null && (
            <YearWizard state={state} update={update} today={today} aim={yearAimOf(state, deficits)} deficits={deficits} steer={steer} startAt={wizard} fromTest={fromTest ? deficitNames : undefined} onClose={() => {
              // Hinweis „Nach Schwachstellen planen“: erledigt, sobald der Assistent von dort aus durchlaufen wurde (1.75.1).
              // Vorher zählte nur eine Planänderung – und der Vergleich lief gegen den Stand vor dem Übernehmen, sodass der Hinweis blieb.
              if (fromTest) update((s) => {
                const cur = s.plan.find((b) => b.start <= today && b.end >= today);
                return cur ? { ...s, optimizedFor: [...new Set([...(s.optimizedFor ?? []), cur.id])] } : s;
              });
              setWizard(null); setFromTest(false);
            }} />
          )}
          {tab === "stand" && <Dashboard state={state} update={update} today={today} clocks={clocks} />}
          {tab === "almanach" && <Almanac state={state} update={update} today={today} />}
          {tab === "setup" && <Setup state={state} update={update} replace={replace} restartOnboarding={() => update((s) => ({ ...s, onboarded: false }))} />}
        </main>
        <TimerBar />
        {transition && transitionDismissed !== transition.key && (
          <TransitionDialog info={transition} onClose={() => setTransitionDismissed(transition.key)} onDecision={(decision) => {
            update((st) => {
              const current = pendingTransition(st, today);
              return current?.key === transition.key ? applyTransitionDecision(st, current, decision, today) : st;
            });
            setTransitionDismissed(transition.key);
          }} />
        )}
        {help && <Modal title="How-to & FAQ" onClose={() => setHelp(false)} wide><Help /></Modal>}
        <nav className="tabbar">
          {TABS.map((t) => <button key={t.k} className={tab === t.k ? "on" : ""} aria-current={tab === t.k ? "page" : undefined} onClick={() => setTab(t.k)}><TabIcon k={t.k} /><span>{t.l}</span></button>)}
        </nav>
      </div>
    </TimerProvider>
  );
}
