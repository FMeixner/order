/* Eine Einheit: Ansicht der laufenden Woche und Vorschau künftiger Wochen. */
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { FLOWS, FOCUS_BY_ID, SHARPEN } from "../data";
import type { BeastResult, Block, Role, Session, WeaponModule } from "../types";
import { contrastRest, estimateRole } from "../engine/duration";
import { swapRunBeast } from "../engine/cardio";
import { asWeaponBlock, isWeaponModule, MODULE_LABEL, moduleDrills, pathLevel, runFormat, pathNext, PATHS, sternContent, coolDrills, roleAt, roleDrills, shortSwordDrills, weekdayOf, isTestWeek } from "../engine/plan";
import { dayMods } from "../engine/dayadj";
import { advance, bodyweightOf, estimateEnv, sharedState, suggest } from "../engine/progression";
import type { Resolved } from "../engine/resolve";
import { allRuns } from "../engine/runs";
import { warmupKeys } from "../engine/warmup";
import { fmt, useTimer } from "./Timer";
import { Collapse, Seg } from "./common";
import { paceFor } from "../engine/pace";
import { BeastCard } from "./session/BeastCard";
import { CallCard } from "./session/CallCard";
import { SpeedCard } from "./session/SpeedCard";
import { completeSpeedRotation } from "../engine/speed";
import { allDrillsDone, drillDose, DrillFold, DrillList, DrillSection, toggleDrill } from "./session/Drills";
import { doseText, SlotCard, slotSuggestion, WarmCtx } from "./session/SlotCard";
import { boostOf, type SessionCtx, sessionId } from "./session/ctx";
import { collectItems, cooperKey, dropToday, hasTime, type Item, itemKey, pinBeasts, pulseKey, withoutDrops } from "./session/items";
import { applyOrder, DragList } from "./session/DragList";
import { useTrash } from "./session/Trash";
import { dayGear } from "./session/gear";
import { Messpunkt } from "./session/Messpunkt";
import { AxisChips } from "./Axes";
import { roleMainAxes } from "../engine/axes";
import { messFor, MESSPUNKTE, PULSE, pulseDue } from "../engine/messpunkte";
import { kinLater, MESS_KIN } from "../engine/messkin";
import { isDeloaded } from "../engine/deload";
import { saveDueLinkedCheckpoints } from "../engine/fitness";
import { who5Due } from "../engine/who5";
import { Who5 } from "./Who5";
import { addPairEdit, joinCards, pairKey } from "../engine/pairs";
import { mobilityState } from "../engine/mobility";
import { messMinutes } from "../engine/messpunkte";
import { Part, Pen } from "./session/Part";
import { RftCard } from "./session/RftCard";
import { TechRate } from "./session/TechRate";
import { blockReady, levelUps } from "../engine/technique";
import { callProof, swordStarLine } from "../engine/swordstars";
import { MobilityCheck } from "./session/MobilityCheck";

/** Geschätzte Minuten dieser Einheit in dieser Woche, auf 5 gerundet */
// Dein Tempo (1.51.7): geschätzt aus deinen Häkchen-Uhrzeiten, je Übungsart und Ausrichtung des Ordens
/** Messpunkte der Einheit (1.53): am Anfang frisch nach dem Warm-up, am Ende vor dem Cool-down, Beweglichkeit seit 1.70 ebenfalls vor dem Cool-down; nicht am Kurztag, in Entlastung oder alter Testwoche */
function sessionMess(ctx: SessionCtx, skip?: string[]) {
  const { state, block, week, roleKey, focus } = ctx;
  const session = state.sessions.find((s) => s.id === sessionId(block.id, week, roleKey));
  if (session?.done && session.date < ctx.date) return {};
  if (focus.roles[roleKey]?.own) return {}; // feste Einheit (2.5): nichts dazu
  const noEnd = dayMods(state, block, week, roleKey, weekdayOf(ctx.date)).short || isDeloaded(state, block, week) || isTestWeek(focus, block, week);
  // Vorschau eines späteren Tags (1.60): fällig nach dem geplanten Datum, nicht nach heute
  const at = ctx.dayDate && ctx.dayDate > ctx.date ? ctx.dayDate : ctx.date;
  // Pulstest (1.67): nie von selbst, nur als Tausch auf der Bestienkarte (mit Brustgurt)
  const sid = sessionId(block.id, week, roleKey);
  const elsewhere = state.sessions.some((s) => s.id !== sid && s.date === at && (s.done || Object.keys(s.entries ?? {}).length > 0));
  // Sichtbare verknüpfte Slots sind die einzige Eingabe; die separate Messpunktkarte wird unterdrückt.
  const its = collectItems(ctx);
  const linked = skip ?? its.flatMap((it) => it.resolved).map((r) => r.checkpoint).filter((x): x is string => !!x);
  // Testen, ohne zu testen (1.97): Läuft der Test als erster Satz einer Übung mit, heute oder später in der Woche, entfällt die eigene Karte
  const hosted = its.find((it) => it.messFor)?.mess;
  const wait = Object.keys(MESS_KIN).filter((t) => t === hosted || kinLater(state, block, focus, week, ctx.date, t, roleKey));
  const m = messFor(state, ctx.profile, at, { noEnd, sid, elsewhere, skip: [...linked, ...wait] });
  // Höchstens ein Test je Stelle: der mitlaufende belegt seine
  const pos0 = MESSPUNKTE.find((d) => d.id === hosted)?.pos;
  if (pos0) delete m[pos0];
  // „Nicht heute“ (1.62): bleibt weg, solange der Tag gilt, und zählt nicht in die Dauer — die Position bleibt leer, kein Ersatztest
  for (const pos of Object.keys(m) as (keyof typeof m)[]) if (state.messLater?.[m[pos]!.id] === ctx.date) delete m[pos];
  return m;
}
/** Dauer (1.60.1): Übungen, Warm-up und Cool-down wie gezeigt (eigene Änderungen, engere Seite) plus fällige Messpunkte */
const minutesFor = (ctx: SessionCtx) => Math.max(5, Math.round((estimateRole(withoutDrops(roleAt(ctx.focus.roles[ctx.roleKey], ctx.profile), ctx.state, sessionId(ctx.block.id, ctx.week, ctx.roleKey)), ctx.profile, ctx.state.user, ctx.week, ctx.reduced, boostOf(ctx), paceFor(ctx.state, (ctx.focus.class ?? FOCUS_BY_ID[ctx.focus.id]?.class)?.primary), mobilityState(ctx.state)).total + messMinutes(sessionMess(ctx)) + (collectItems(ctx).some((it) => it.rft) ? 4 : 0)) / 5) * 5);

/* ---------- Hauptansicht ---------- */
/** Befinden (1.65) nach der Einheit */
function Feeling({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  return (
    <div className="stack fs">
      <div className="small">Wie hat sich die Einheit angefühlt?</div>
      <div className="fs-scale" role="radiogroup" aria-label="Befinden">
        {[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((v) => (
          <button key={v} role="radio" aria-checked={value === v} className={value === v ? "on" : ""} onClick={() => onChange(value === v ? null : v)}>{v > 0 ? `+${v}` : v}</button>
        ))}
      </div>
      <div className="fs-ends muted" aria-hidden><span>sehr schlecht</span><span>neutral</span><span>sehr gut</span></div>
    </div>
  );
}

export function SessionView(ctx: SessionCtx) {
  const { state, update, focus, roleKey, week, block } = ctx;
  const role = roleAt(focus.roles[roleKey], ctx.profile);
  const id = sessionId(block.id, week, roleKey);
  const session = state.sessions.find((s) => s.id === id);
  const tick = !!role.own?.tick;
  // Nur als Ganzes abgehakt (2.9): Was von außen kommt, steht als Text oben; Karten gibt es nur für das, was Order ergänzt
  const items = useMemo(() => collectItems(ctx).filter((it) => (!it.sword || it.drills || it.resolved.length) && !(tick && it.block.type === "single" && it.block.slot.fixed)), [ctx, tick]);
  const mess = useMemo(() => sessionMess(ctx), [ctx]);
  const env = useMemo(() => estimateEnv(state, ctx.date), [state, ctx.date]);
  // Aufwärmsätze nach Last und Risiko (erste schwere Übung je Körperhälfte), Gewicht aus dem Vorschlag
  const warmMap = useMemo(() => warmupKeys(items.flatMap((it) => it.resolved), (r) => { const x = r as Resolved; return suggest(x, sharedState(state.slots, x, env), week, ctx.profile).weight ?? null; }), [items, state.slots, week, ctx.profile, env]);
  const mob = useMemo(() => mobilityState(state), [state]);
  const warm = roleDrills(role, "wu", ctx.profile, state.user, week, mob);
  const cool = coolDrills(role, ctx.profile, state.user, week, dayMods(state, block, week, roleKey, weekdayOf(ctx.date)).short, mob);
  const [feeling, setFeeling] = useState<number | null>(null);
  // Eingeklappte Übungen (1.54; 1.55): alle Karten starten komplett zugeklappt, Antippen öffnet
  const prog = items.map((it) => it.mess ? messProgress(it.mess, state, ctx.date) : itemProgress(it, session));
  const [manual, setManual] = useState<Record<string, boolean>>({});
  // Supersets bearbeiten (1.59.2): Koppeln und Lösen nur im Bearbeiten-Modus, wie beim Warm-up
  const [editPairs, setEditPairs] = useState(false);
  // Erledigtes zeigt die Karte selbst als Zeile (SlotCard/BeastCard), solange sie zugeklappt ist
  const isOpen = (k: string, done: boolean) => done || (manual[k] ?? false);
  const toggle = (k: string, done: boolean) => setManual((m) => ({ ...m, [k]: !isOpen(k, done) }));
  // Messpunkte (1.53): am Anfang frisch nach dem Warm-up, am Ende vor dem Cool-down; nicht am Kurztag, in Entlastung oder alter Testwoche

  // Teile der Einheit (1.60): Warm-up und Cool-down starten zu, alles andere offen. Langschwert, Schwerpunkt und
  // Training sind eigene Teile in der Reihenfolge des Ordens.
  const [parts, setParts] = useState<Record<string, boolean>>({});
  const flip = (k: string, defOpen = false) => setParts((m) => ({ ...m, [k]: !(m[k] ?? defOpen) }));
  const runs = useMemo(() => partRuns(items, `Skill · ${swordStarLine(ctx.state.user.skills)}`), [items, ctx.state.user.skills]);
  const swordMeta = (idx: number[]) => {
    const ds = idx.flatMap((i) => (items[i].drills ?? []).map((d) => ({ d, p: items[i].block.type === "module" && (items[i].block as { module: string }).module === "longsword" ? "ls" : (items[i].block as { module: string }).module === "stab" ? "sb" : "dm" })));
    const calls = idx.filter((i) => items[i].call);
    return ds.length ? `${ds.filter(({ d, p }) => allDrillsDone([d], session?.drills ?? {}, p)).length + calls.filter((i) => { const c = items[i].call!; return (session?.drills?.[`ca:${c.variant}`] ?? []).filter(Boolean).length >= c.rounds; }).length}/${ds.length + calls.length}` : `${idx.length}`;
  };
  const renderItem = (i: number, below?: Item) => {
    const it = items[i];
    // Zwei Bestien in einer Serie (1.55): je Bestie eine eigene Karte mit eigener Zeile, keine geteilte Karte
    // Pulstest statt Bestie (1.67): Messpunkt-Karte an ihrer Stelle, mit Weg zurück zur Bestie
    if (it.pulse && it.block.type === "beast") {
      const bid = it.block.id;
      const def = MESSPUNKTE.find((d) => d.id === PULSE)!;
      return (
        <div key={i} className="stack" style={{ gap: 6 }}>
          <Messpunkt ctx={ctx} def={def} noTrash />
          <button className="btn ghost small pulse-back" onClick={() => update((st) => { const m = { ...(st.beastMess ?? {}) }; delete m[pulseKey(id, bid)]; return { ...st, beastMess: m }; })}>Doch die Bestie</button>
        </div>
      );
    }
    // Messpunkt an einer Sonderstelle (1.95): Cooper-Test statt Grundlage (mit Weg zurück), 500 m Rudern vor der Bestie
    if (it.mess) {
      const def = MESSPUNKTE.find((d) => d.id === it.mess)!;
      const blk = it.block;
      const back = def.pos === "endurance";
      return (
        <div key={i} className="stack" style={{ gap: 6 }}>
          <Messpunkt ctx={ctx} def={def} noTrash={back} setOf={it.messFor} free={it.messFree} />
          {back && <button className="btn ghost small pulse-back" onClick={() => update((st) => ({ ...st, beastMess: { ...(st.beastMess ?? {}), [cooperKey(id, blk)]: true } }))}>Heute ohne Test</button>}
        </div>
      );
    }
    const bst = it.beast;
    if (it.block.type === "beast" && !it.alt && bst?.parts?.length) {
      const blk = it.block;
      const run = session?.beastRuns?.[blk.id];
      const next = items.slice(i + 1).find((x) => x.beast)?.beast?.name;
      return bst.parts.map((pt, u) => {
        const sec = run?.parts?.[u]?.id === pt.id ? run.parts[u].seconds ?? null : null;
        const p = { n: sec != null ? 1 : 0, of: 1, done: sec != null };
        const k = `${i}:${u}`;
        return (
          <ExFold key={k} ctx={ctx} it={{ ...it, beast: { ...bst, name: pt.name } }} p={p} open={isOpen(k, p.done)} onToggle={() => toggle(k, p.done)}>
            <BeastCard blockId={blk.id} beast={bst} only={u} cardio={it.cardio} ctx={ctx} session={session} mut={mut} easy={blk.pace === "easy"} keep={!!blk.cardioKeep} nextBeast={next} watchBase={sessionId(ctx.block.id, ctx.week, ctx.roleKey)} />
          </ExFold>
        );
      });
    }
    // Waffen-Block (1.61): je Hieb eine eigene Karte mit Haken und Technikabfrage, Beschreibung hinter dem i
    if (it.block.type === "module" && isWeaponModule(it.block.module) && it.drills && !it.sword) {
      const m = it.block.module;
      const prefix = m === "longsword" ? "ls" : m === "stab" ? "sb" : "dm";
      const nx = pathNext(m, ctx.state.user.skills);
      const next = nx ? { label: `Stufe „${nx.level}“`, skill: nx.skill } : null;
      const ready = blockReady(ctx.state, it.drills.map((d) => `drill:${d.id}`), ctx.date, sternAll(it, ctx.state.user.skills));
      return it.drills.map((d) => (
        <DrillFold key={`${i}:${d.id}`} d={d} prefix={prefix} done={session?.drills ?? {}} onToggle={(k, j) => mut((s) => toggleDrill(s, k, j))}
          extra={<TechRate k={`drill:${d.id}`} ctx={ctx} next={next} ready={ready} />} />
      ));
    }
    // Skill-Schwerpunkt (1.61): Technikabfrage je Übung unter der Karte
    const skill = !!it.fill?.startsWith("Skill · ");
    // 1.67: die Technikabfrage steht in der Karte, direkt unter den Sätzen
    const card = skill ? (
      <ItemCard it={it} ctx={ctx} session={session} mut={mut} tech={(r) => <TechRate k={`slot:${r.key}`} ctx={ctx} regress="eine Stufe leichter oder weniger Wiederholungen, dafür sauber." />} />
    ) : <ItemCard it={it} ctx={ctx} session={session} mut={mut} nextBeast={items.slice(i + 1).find((x) => x.beast)?.beast?.name} />;
    if (!foldable(it)) return <div key={i}>{card}</div>;
    const fold = <ExFold key={String(i)} ctx={ctx} it={it} p={prog[i]} open={isOpen(String(i), prog[i].done)} onToggle={() => toggle(String(i), prog[i].done)}>{card}</ExFold>;
    return editPairs ? <div key={String(i)} className="ex-wrap">{fold}<PairBar it={it} next={below} ctx={ctx} /></div> : fold;
  };

  const mut = (fn: (s: Session) => Session) =>
    update((st) => {
      const cur = st.sessions.find((s) => s.id === id) ?? {
        id, date: ctx.date, blockId: block.id, focusId: focus.id, week, role: roleKey, profileId: ctx.profile.id,
        entries: {}, drills: {}, done: false,
      };
      const next = pinBeasts(fn({ ...cur, date: cur.done ? cur.date : ctx.date, profileId: cur.done ? cur.profileId : ctx.profile.id, startedAt: cur.startedAt ?? new Date().toISOString() }), items);
      return { ...st, sessions: [...st.sessions.filter((s) => s.id !== id), next] };
    });

  const finish = () => {
    update((st) => {
      const cur = st.sessions.find((s) => s.id === id);
      if (!cur) return st;
      const slots = { ...st.slots };
      for (const it of items) for (const r of it.resolved) {
        const e = cur.entries[r.key];
        if (!e || !e.sets.some((x) => x.done)) continue;
        slots[r.key] = advance(r, sharedState(slots, r, estimateEnv(st, ctx.date)), e, ctx.profile, ctx.date, bodyweightOf(st));
      }
      const beastTimes = { ...st.beastTimes };
      const load = (r: BeastResult) => ({ ...(r.kg != null ? { kg: r.kg } : {}), ...(r.band ? { band: r.band } : {}), ...(r.tech ? { tech: r.tech } : {}), ...(r.adj ? { adj: r.adj } : {}) });
      for (const r of allRuns(cur)) if (r.seconds && !r.easy) beastTimes[r.id] = [...(beastTimes[r.id] ?? []), { date: ctx.date, seconds: r.seconds, ...load(r) }];
      const feelingLog = feeling != null ? [...st.feeling, { date: ctx.date, sessionId: id, value: feeling }] : st.feeling;
      // Jede gezeigte Bestie merken, auch ohne Zeit: zählt für die Rotation
      const runs = { ...(cur.beastRuns ?? {}) };
      for (const it of items) if (it.beast && it.block.type === "beast" && !it.pulse && !runs[it.block.id]) {
        const legacy = !cur.beastRuns && (cur.beast?.id === it.beast.id || cur.beastParts?.length) ? { beast: cur.beast, parts: cur.beastParts } : null;
        runs[it.block.id] = legacy ?? (it.beast.parts ? { parts: it.beast.parts.map((p) => ({ id: p.id, seconds: null })) } : { beast: { id: it.beast.id, seconds: null } });
      }
      // Auto-Progression (1.62): Waffenblöcke, deren Hiebe alle zweimal in Folge perfekt waren, schalten die nächste Stufe frei
      const ups = st.user.skills == null ? [] : levelUps(st, items.flatMap((it) => (it.block.type === "module" && isWeaponModule(it.block.module) && it.drills && !it.sword
        ? [{ module: it.block.module, keys: it.drills.map((d) => `drill:${d.id}`), next: pathNext(it.block.module, st.user.skills)?.skill ?? null, all: sternAll(it, st.user.skills) }] : [])), ctx.date).concat(items.some((it) => it.call?.star) ? callProof(st, ctx.date) : []);
      const user = ups.length ? { ...st.user, skills: [...new Set([...(st.user.skills ?? []), ...ups])] } : st.user;
      let next = { ...st, user, slots, beastTimes, feeling: feelingLog, sessions: st.sessions.map((s) => (s.id === id ? { ...s, done: true, date: ctx.date, finishedAt: new Date().toISOString(), beastRuns: runs, beast: undefined, beastParts: undefined, plan: ctx.focus.roles[ctx.roleKey] } : s)) };
      // Speed-Rotation (1.83): erst ein vollständiger Nachweis in einer tatsächlich abgeschlossenen Einheit schaltet weiter.
      const speedView = items.find((it) => it.speed)?.speed;
      if (speedView) {
        const done = speedView.callKey ? cur.drills?.[speedView.callKey] ?? [] : [];
        next = completeSpeedRotation(next, st.speedRotation?.results?.[id], speedView, done);
      }
      // Dual Use: Der Wochenwert bleibt immer im Session-Log. Nur der nach der bestehenden Logik fällige
      // Messpunkt bekommt zusätzlich einen Checkpoint; die Karte wurde oben bereits unterdrückt.
      const linked = items.flatMap((it) => it.resolved).flatMap((r) => {
        if (!r.checkpoint) return [];
        const set = cur.entries[r.key]?.sets.find((x) => x.done && x.reps != null);
        return [{ testId: r.checkpoint, blockId: block.id, value: set?.reps, raw: set?.reps != null ? String(set.reps) : undefined }];
      });
      const dueMess = linked.length ? sessionMess({ ...ctx, state: st }, []) : {};
      const due = new Set(Object.values(dueMess).flatMap((d) => d ? [d.id] : []));
      next = saveDueLinkedCheckpoints(next, linked, due, ctx.date, id);
      return next;
    });
  };

  const outside = tick ? role.blocks.flatMap((b) => (b.type === "single" && b.slot.fixed ? [b.slot] : [])) : [];
  const outsideList = outside.some((s) => s.kind !== "timer") && (
    <ul className="outside-list small">{outside.map((s) => <li key={s.id}><span>{s.name}</span><span className="muted">{s.sets} × {s.kind === "hold" ? `${s.hold} s` : s.reps}</span></li>)}</ul>
  );
  // Einheit von außen ohne Zusatz (2.8): nur abhaken, Befinden freiwillig
  if (tick && !items.length) return (
    <div className="stack session">
      <div className="card stack external-unit">
        <div className="row between"><strong>{role.name}</strong><span className="row"><span className="muted">{role.minutes} Min</span>{ctx.headAction}</span></div>
        {ctx.headPanel}
        {outsideList}
        {session?.done
          ? <><p className="note ok">Abgehakt am {session.date.split("-").reverse().join(".")}.</p>
            <button className="btn ghost wide" onClick={() => update((st) => ({ ...st, feeling: st.feeling.filter((x) => x.sessionId !== id), sessions: st.sessions.map((s) => (s.id === id ? { ...s, done: false } : s)) }))}>Haken zurücknehmen</button></>
          : <><Feeling value={feeling} onChange={setFeeling} />
            <button className="btn primary wide" onClick={() => { if (!session) mut((s) => s); finish(); }}>Einheit erledigt</button></>}
      </div>
      {session?.done && who5Due(state, block, week) && <Who5 update={update} block={block} week={week} today={ctx.date} />}
    </div>
  );

  return (
    <div className="stack session">
      <div className="session-head">
        <FocusLine role={role} ctx={ctx} items={items} />
        {ctx.headAction && <div className="session-title end">{ctx.headAction}</div>}
        {ctx.headPanel}
        {role.note && <p className="note">{role.note}</p>}
        {session?.done && <p className="note ok">Abgeschlossen am {session.date.split("-").reverse().join(".")}. Änderungen sind noch möglich, die Progression ist aber schon fortgeschrieben.</p>}
      </div>

      {tick && <div className="card stack tight"><div className="row between"><strong>Von außen</strong>{outside[0]?.kind === "timer" && <span className="muted">{outside[0].minutes} Min</span>}</div>{outsideList}<span className="muted small">Danach ergänzt Order:</span></div>}

      {!tick && <DrillSection kind="wu" drills={warm} ctx={ctx} session={session} mut={mut} open={!!parts.wu} onToggle={() => flip("wu")} />}

      {mess.start && (
        <Part title="Messpunkt" tone="mess" open={parts.ms !== false} onToggle={() => flip("ms", true)}>
          <Messpunkt ctx={ctx} def={mess.start} />
        </Part>
      )}

      <WarmCtx.Provider value={warmMap}>
        {runs.map((run, ri) => {
          const k = `p${ri}`;
          const open = parts[k] !== false;
          const train = run.cat === "train";
          return (
            <Part key={k} title={run.title} tone={run.cat} open={open || (train && editPairs)} onToggle={() => flip(k, true)}
              meta={run.cat === "sword" ? swordMeta(run.idx) : `${run.idx.filter((i) => prog[i]?.done).length}/${run.idx.length}`}
              pen={train ? <Pen on={editPairs} onClick={() => { setEditPairs((o) => !o); setParts((m) => ({ ...m, [k]: true })); }} label="Supersets und Reihenfolge bearbeiten" /> : undefined}>
              {train && editPairs && <PairHead ctx={ctx} />}
              {train ? (() => {
                // Reihenfolge per Ziehen (1.89): gilt nur für diese Einheit
                const byKey = new Map(run.idx.map((i) => [itemKey(items[i], i), i]));
                const keys = applyOrder([...byKey.keys()], state.dayOrder?.[id]);
                // Die nächste Übung ist die, die darunter steht, nicht die im Orden folgende (2.1)
                return <DragList keys={keys} edit={editPairs} render={(k) => renderItem(byKey.get(k)!, keys.slice(keys.indexOf(k) + 1).map((x) => items[byKey.get(x)!]).find(foldable))}
                  onOrder={(next) => update((st) => ({ ...st, dayOrder: { ...(st.dayOrder ?? {}), [id]: next } }))} />;
              })() : run.idx.map((i) => renderItem(i))}
            </Part>
          );
        })}
      </WarmCtx.Provider>

      {/* Späte Messpunkte (1.70): Test und Beweglichkeit gemeinsam vor dem Cool-down — warm, aber noch nicht gedehnt */}
      {(mess.end || mess.close) && (
        <Part title="Messpunkt" tone="mess" open={parts.me !== false} onToggle={() => flip("me", true)}>
          {mess.end && <Messpunkt ctx={ctx} def={mess.end} />}
          {mess.close && <MobilityCheck ctx={ctx} />}
        </Part>
      )}

      {/* Befinden (1.65): im Cool-down, also erst am Ende der Einheit sichtbar; die Notiz zur Einheit entfällt */}
      {tick ? !session?.done && <Feeling value={feeling} onChange={setFeeling} /> : <DrillSection kind="cd" drills={cool} ctx={ctx} session={session} mut={mut} open={!!parts.cd} onToggle={() => flip("cd")}
        footer={!session?.done && (
          <Feeling value={feeling} onChange={setFeeling} />
        )} />}


      <div className="card finish">
        {!session?.done
          ? <button className="btn primary wide" onClick={() => { if (!session) mut((s) => s); finish(); }}>Einheit abschließen</button>
          : <button className="btn ghost wide" onClick={() => update((st) => ({ ...st, sessions: st.sessions.map((s) => (s.id === id ? { ...s, done: false } : s)) }))}>Wieder öffnen</button>}
      </div>
      {session?.done && who5Due(state, block, week) && <Who5 update={update} block={block} week={week} today={ctx.date} />}
    </div>
  );
}


/** Stufe im Lernweg eines Waffen-Moduls; der nächste Test öffnet die nächste Stufe (abhaken unter Setup › Können) */
function PathLevel({ module, skills }: { module: WeaponModule; skills: string[] | null | undefined }) {
  const i = pathLevel(module, skills);
  const next = pathNext(module, skills);
  return (
    <div className="muted small">
      Stufe {i + 1} von {PATHS[module].levels.length}: {PATHS[module].levels[i].name}
      {next && <> · Weiter zu {next.level}, wenn das sitzt: {next.test}. Abhaken unter Setup › Können.</>}
    </div>
  );
}

/** Schwerpunkt oder „Mehr vom Ordensziel“ für heute löschen (1.67): nur diese Einheit. Dauerhaft: Plan › Phase › Schwerpunkt. */
const dropSlot = (ctx: SessionCtx) => () => ctx.update((st) => dropToday(st, sessionId(ctx.block.id, ctx.week, ctx.roleKey), "slot"));
const SLOT_HINT = "Nur heute; nächste Woche steht es wieder da.";

/** Überschrift eines auslaufenden Schwerpunkts (1.99) */
const sharpenTitle = (variant: string) => `Schwerpunkt: ${SHARPEN[variant]?.name ?? variant}`;

/** Schwert-, Flow- und Schwerpunkt-Block: aufklappbare Karte wie das Warm-up —
    ist alles abgehakt, klappt sie nach kurzer Zeit ein wie eine Übungskarte */
function ModuleCard({ it, ctx, session, mut }: { it: Item; ctx: SessionCtx; session?: Session; mut: (fn: (s: Session) => Session) => void }) {
  // Aufrufer (ItemCard) stellt module-Block mit drills sicher
  const b = it.block as Extract<Block, { type: "module" }>;
  const drills = it.drills ?? [];
  const prefix = b.module === "run" ? "rn" : b.module === "flow" ? "fl" : b.module === "sharpen" ? "sh" : b.module === "longsword" ? "ls" : b.module === "stab" ? "sb" : "dm";
  const run = b.module === "run" ? runFormat(b.variant, ctx.week) : null;
  const title = it.fill ?? (run ? `Lauf · ${run.f.name}` : b.module === "flow" ? FLOWS[b.variant]?.name ?? "Flow" : b.module === "sharpen" ? sharpenTitle(b.variant) : isWeaponModule(b.module) ? MODULE_LABEL[b.module] : "");
  const allDone = allDrillsDone(drills, session?.drills ?? {}, prefix);
  const [open, setOpen] = useState(false);
  const slot = b.module === "sharpen" || !!it.fill;
  const trash = useTrash(dropSlot(ctx), SLOT_HINT);
  useEffect(() => {
    if (!allDone) return;
    const id = setTimeout(() => setOpen(false), 2500);
    return () => clearTimeout(id);
  }, [allDone]); // eslint-disable-line react-hooks/exhaustive-deps
  // Schwerpunkt wie ein Messpunkt (1.71.3): Haken vorn, kurzer Name (die Überschrift sagt schon „Schwerpunkt“),
  // Dauer rechts, Mülleimer in der aufgeklappten Karte
  if (slot) {
    const secs = drills.every((d) => d.mode === "hold") ? drills.reduce((a, d) => a + d.groups.reduce((x, g) => x + g.value * g.sets, 0), 0) : 0;
    const short = it.fill ?? (b.module === "sharpen" ? SHARPEN[b.variant]?.name ?? b.variant : title);
    return (
      <Collapse className={`messpunkt focus-mod${allDone ? " done" : ""}`} open={open || trash.ask} onOpenChange={setOpen}
        title={<span className="row" style={{ gap: 8, alignItems: "center" }}><span className="ex-dot" aria-hidden>{allDone ? "✓" : ""}</span>{short}</span>}
        meta={secs ? `${Math.round(secs / 60)} Min` : `${drills.length} Übungen`}>
        {trash.dialog}
        {b.module === "sharpen" && <div className="muted small">{SHARPEN[b.variant]?.why}</div>}
        <DrillList drills={drills} done={session?.drills ?? {}} prefix={prefix} onToggle={(k, i) => mut((s) => toggleDrill(s, k, i))} />
        <div className="row wrap">{trash.btn}</div>
      </Collapse>
    );
  }
  return (
    <Collapse title={title} meta={run ? `${drills.length} Abschnitte` : `${drills.length} Übungen`} tone={isWeaponModule(b.module) ? "teal" : "amber"} open={open || trash.ask} onOpenChange={setOpen}>
      {trash.dialog}
      {run && <div className="muted small">{run.f.how} Tempo nach Sprechtest: ruhig = ganze Sätze, zügig = kurze Sätze, hart = einzelne Wörter. Ohne Laufstrecke: gleiche Abschnitte auf Ruderer oder Rad.</div>}
      {it.sword && <div className="muted small">Statt {MODULE_LABEL[it.sword.module]}: „{ctx.profile.name}“ hat kein Schwert und keinen Stock. Mit Stock kommt hier dein {MODULE_LABEL[it.sword.module]}-Block.</div>}
      {b.module === "flow" && <div className="muted small">Jede Zeile ist eine Kette: einmal durch ist eine Wiederholung. Erst alle Wiederholungen einer Seite, dann die andere.</div>}
      {b.module === "sharpen" && <div className="muted small">{SHARPEN[b.variant]?.why}</div>}
      {isWeaponModule(b.module) && PATHS[b.module].leveled.includes(b.variant) && <PathLevel module={b.module} skills={ctx.state.user.skills} />}
      <DrillList drills={drills} done={session?.drills ?? {}} prefix={prefix} onToggle={(k, i) => mut((s) => toggleDrill(s, k, i))} />
    </Collapse>
  );
}


const Dropped = ({ it }: { it: Item }) => (it.dropped?.length ? <div className="muted small">{it.dropped.join(", ")} entfällt (keine verfügbare Übung im Katalog).</div> : null);

/** Bestie oder ruhige Alternative (1.51): Wahl je Einheit, gilt bis zur nächsten Änderung */
function AltPick({ it, ctx }: { it: Item; ctx: SessionCtx }) {
  const a = it.alt!;
  const key = `${sessionId(ctx.block.id, ctx.week, ctx.roleKey)}|${a.blockId}`;
  return (
    <div className="row wrap small" style={{ gap: 8, alignItems: "center" }}>
      <span className="muted">Heute:</span>
      <Seg value={a.on ? "alt" : "beast"} options={[{ value: "beast", label: "Bestie" }, { value: "alt", label: a.label }]}
        onChange={(v) => ctx.update((st) => {
          const m = { ...(st.beastAlt ?? {}) };
          if (v === "alt") m[key] = true; else delete m[key];
          return { ...st, beastAlt: m };
        })} />
    </div>
  );
}

/** Pulstest statt Bestie (1.67): nur mit Brustgurt und Rudergerät, wenn der Test fällig ist und die Bestie noch nicht läuft */
function PulseOffer({ blockId, ctx, session }: { blockId: string; ctx: SessionCtx; session?: Session }) {
  const sid = sessionId(ctx.block.id, ctx.week, ctx.roleKey);
  if (session?.done || hasTime(session?.beastRuns?.[blockId]) || !pulseDue(ctx.state, ctx.profile, ctx.date)) return null;
  return (
    <button className="btn ghost small pulse-offer" onClick={() => ctx.update((st) => ({ ...st, beastMess: { ...(st.beastMess ?? {}), [pulseKey(sid, blockId)]: true } }))}>
      Heutige Bestie durch Ausdauer-Messpunkt ersetzen?
    </button>
  );
}

function ItemCard({ it, ctx, session, mut, nextBeast, tech }: { it: Item; ctx: SessionCtx; session?: Session; mut: (fn: (s: Session) => Session) => void; nextBeast?: string; tech?: (r: Resolved) => ReactNode }) {
  const b = it.block;
  const t = useTimer();
  // Für heute löschen (1.67): Mülleimer neben dem Stift der ersten Übung, nur bei Schwerpunkt und „Mehr vom Ordensziel“
  const trash = (i: number) => (it.fill && i === 0 ? { onTrash: dropSlot(ctx), trashHint: SLOT_HINT } : {});
  if (!it.resolved.length && it.dropped?.length && !it.beast && !it.drills && !it.call && !it.speed) return <section className="card"><Dropped it={it} /></section>;
  if (it.alt) return (
    <>
      <AltPick it={it} ctx={ctx} />
      <ItemCard it={{ ...it, alt: undefined }} ctx={ctx} session={session} mut={mut} nextBeast={nextBeast} />
    </>
  );
  if (it.rft) return <RftCard rft={it.rft} ctx={ctx} session={session} mut={mut} />;
  if (b.type === "beast") return (
    <>
      <BeastCard blockId={b.id} beast={it.beast ?? null} cardio={it.cardio} ctx={ctx} session={session} mut={mut} note={b.note || undefined} easy={b.pace === "easy"} keep={!!b.cardioKeep} nextBeast={nextBeast} watchBase={sessionId(ctx.block.id, ctx.week, ctx.roleKey)} />
      <PulseOffer blockId={b.id} ctx={ctx} session={session} />
    </>
  );
  if (it.speed) return <SpeedCard view={it.speed} ctx={ctx} session={session} mut={mut} />;
  if (b.type === "module" && it.call) return <CallCard call={it.call} ctx={ctx} session={session} mut={mut} />;
  if (b.type === "module" && it.drills) return <ModuleCard it={it} ctx={ctx} session={session} mut={mut} />;
  if (b.type === "contrast") {
    const [heavy, expl] = it.resolved;
    const transfer = b.transfer ?? 30, rest = contrastRest(b.rest, b.heavy.name, heavy?.name);
    return (
      <section className="card contrast">
        <div className="block-label amber">Kontrastpaar</div>
        {heavy && <SlotCard r={heavy} ctx={ctx} session={session} mut={mut} onSetDone={() => expl && t.rest(`Gleich: ${expl.name}`, transfer)} />}
        <div className="arrow muted small">↓ dann explosiv</div>
        {expl && <SlotCard r={expl} ctx={ctx} session={session} mut={mut} onSetDone={(last) => { if (!last) t.rest("Pause bis zum nächsten Paar", rest); }} />}
      </section>
    );
  }
  if (b.type === "superset") {
    const last = it.resolved[it.resolved.length - 1];
    return (
      <section className="card superset">
        {it.fill && <div className="block-label amber">{it.fill}</div>}
        <div className="block-label teal">{b.keep === "skill" ? "Skill-Erhalt · je ein Satz" : b.keep === "base" ? "Grundmuster · im Wechsel" : b.between ? `Im Wechsel · ${b.between} s dazwischen` : "Im Wechsel"}{b.sameStation && b.label && it.resolved.every((r) => r.equip === "cable") ? ` · ${b.label}` : ""}</div>
        {it.resolved.map((r, i) => <SlotCard key={r.key} r={r} ctx={ctx} session={session} mut={mut} extra={tech?.(r)} keepOpen={tech ? ctx.state.tech?.[`slot:${r.key}`]?.date !== ctx.date : undefined} {...trash(i)} onSetDone={(lastSet) => { if (r === last) { if (!lastSet) t.rest("Pause, dann nächste Runde", b.rest ?? 60); } else if (b.between) t.rest(`Gleich: ${it.resolved[i + 1]?.name ?? "nächste Übung"}`, b.between); }} />)}
        <Dropped it={it} />
      </section>
    );
  }
  if (b.type === "module") {
    return <section className="card">{it.resolved.map((r) => <SlotCard key={r.key} r={r} ctx={ctx} session={session} mut={mut} onSetDone={() => {}} />)}</section>;
  }
  return <section className="card">{it.fill && <div className="block-label amber">{it.fill}</div>}{it.resolved.map((r, i) => <SlotCard key={r.key} r={r} ctx={ctx} session={session} mut={mut} extra={tech?.(r)} keepOpen={tech ? ctx.state.tech?.[`slot:${r.key}`]?.date !== ctx.date : undefined} {...trash(i)} onSetDone={(last, shown) => { if (!last) t.rest(`Pause nach ${shown}`, r.rest); }} />)}<Dropped it={it} /></section>;
}


/* ---------- Eingeklappte Übungskarten (1.54) ---------- */
/** Titel in offenen Karten, die beim Antippen einklappen */
export const FOLD_TITLE = ".slot-name, .drill-name, .beast-name, .block-label, .mob-title";
const foldable = (it: Item) => it.block.type === "single" || it.block.type === "superset" || it.block.type === "contrast" || (it.block.type === "beast" && !it.alt);

/** Sätze erledigt / geplant; Bestie: Zeit eingetragen */
/** Messpunkt im Trainingsteil: erledigt, sobald heute ein Wert steht */
function messProgress(test: string, state: SessionCtx["state"], date: string): { n: number; of: number; done: boolean } {
  const done = (state.checkpoints?.[test] ?? []).some((r) => r.date === date);
  return { n: done ? 1 : 0, of: 1, done };
}

function itemProgress(it: Item, session?: Session): { n: number; of: number; done: boolean } {
  if (it.rft) return { n: session?.rft ? 1 : 0, of: 1, done: !!session?.rft };
  if (it.block.type === "beast") {
    const run = session?.beastRuns?.[it.block.id];
    const ok = !!(run?.beast?.seconds || run?.parts?.some((x) => x.seconds));
    return { n: ok ? 1 : 0, of: 1, done: ok };
  }
  const of = it.resolved.reduce((t, r) => t + (r.kind === "timer" ? 1 : r.kind === "interval" ? 1 : r.sets), 0);
  const n = it.resolved.reduce((t, r) => t + (session?.entries[r.key]?.sets.filter((x) => x.done).length ?? 0), 0);
  return { n: Math.min(n, of), of, done: of > 0 && n >= of };
}

/** Eingeklappte Zeile (1.69.1): das heutige Ziel wie in der offenen Karte („3 × 11 · 40 kg“), im Superset je Zeile.
    Wird eine Zeile zu lang, fällt das Gewicht weg, die Wiederholungen bleiben. */
const ROW_MAX = 34;
function rowDose(r: Resolved, ctx: SessionCtx): { name: string; dose: string } {
  const { sug, band } = slotSuggestion(r, ctx);
  const name = sug.name || r.name;
  const full = doseText(r, sug, { short: true, band });
  return { name, dose: name.length + full.length > ROW_MAX ? doseText(r, sug, { weight: false, short: true }) : full };
}
function ExFold({ it, ctx, p, open, onToggle, children }: { it: Item; ctx: SessionCtx; p: { n: number; of: number; done: boolean }; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  const exact = it.block.type !== "beast" && it.block.type !== "contrast" && it.resolved.length > 0;
  const rows = exact ? it.resolved.map((r) => rowDose(r, ctx)) : [];
  const list = it.rft ? [`${it.rft.reps} ${it.rft.name}`] : it.block.type === "beast" ? [it.beast ? `${it.beast.name}` : "Bestie"] : exact ? rows.map((x) => x.name) : it.resolved.map((r) => r.name);
  const names = list.join(" // ");
  const dose = it.rft ? "auf Zeit" : it.block.type === "beast" ? "Bestie" : it.resolved.length === 1 ? rows[0]?.dose ?? previewDose(it.resolved[0]) : it.block.type === "contrast" ? "Kontrast" : "";
  if (open) return p.done ? <>{children}</> : (
    // Einklappen (1.61.1): Antippen des Titels in der offenen Karte, kein eigener Pfeil (die Karte springt sonst)
    <div className="ex-open" onClick={(e) => { if ((e.target as HTMLElement).closest(FOLD_TITLE)) onToggle(); }}>
      {children}
    </div>
  );
  // Superset (1.59): eine Übung je Zeile, „//“ statt „+“; der Kreis sitzt mittig vor dem Block
  return (
    <button className={`ex-row${p.done ? " done" : ""}${list.length > 1 ? " multi" : ""}`} onClick={onToggle} aria-expanded={false} aria-label={names}>
      <span className="ex-dot" aria-hidden>{p.done ? "✓" : ""}</span>
      <span className="ex-name">{list.length > 1 ? list.map((n, k) => <span key={k} className="ex-line"><span className="ex-lname">{n}{k < list.length - 1 ? " //" : ""}</span>{rows[k] && <span className="ex-ldose">{rows[k].dose}</span>}</span>) : names}</span>
      <span className="ex-dose">{p.n > 0 && !p.done ? `${p.n}/${p.of}${dose ? " · " : ""}` : ""}{dose}</span>
    </button>
  );
}

/** Hinweis im Bearbeiten-Modus des Trainings (1.59.2): Supersets gelten dauerhaft; „Ordensfassung“ setzt den Tag zurück */
function PairHead({ ctx }: { ctx: SessionCtx }) {
  const key = pairKey(ctx.focus.id, ctx.roleKey);
  const edited = !!ctx.state.pairEdits?.[key]?.length;
  const reset = () => ctx.update((st) => { const pe = { ...(st.pairEdits ?? {}) }; delete pe[key]; return { ...st, pairEdits: pe }; });
  return (
    <div className="row between wrap small">
      <span className="muted">Supersets gelten dauerhaft für {ctx.focus.roles[ctx.roleKey]?.name ?? "diesen Tag"}, die Reihenfolge (⠿ ziehen) nur heute.</span>
      {edited && <button className="btn ghost small" onClick={reset} title="Supersets wie im Orden">Ordensfassung</button>}
    </div>
  );
}

/** Teile des Trainings in Ordensreihenfolge: Langschwert (Waffen-Module), Schwerpunkt, sonst Training */
type RunCat = "sword" | "sharpen" | "train";
/** Skill-Karte Schwert zeigt nur einen Teil der Stufe; für den Aufstieg zählen alle Übungen der Stufe */
const sternAll = (it: Item, skills: string[] | null | undefined): string[] | undefined => (it.block.type === "module" && it.block.variant === "stern" ? sternContent(skills).map((d) => `drill:${d.id}`) : undefined);
function partRuns(items: Item[], star: string): { cat: RunCat; title: string; idx: number[] }[] {
  const catOf = (it: Item): [RunCat, string] => {
    const b = it.block;
    if (b.type === "module" && isWeaponModule(b.module)) return ["sword", b.variant === "stern" ? star : MODULE_LABEL[b.module] ?? "Schwert"];
    if (it.fill) return ["sharpen", "Skill"];
    if (b.type === "module" && b.module === "sharpen") return ["sharpen", "Schwerpunkt"];
    return ["train", "Training"];
  };
  const out: { cat: RunCat; title: string; idx: number[] }[] = [];
  items.forEach((it, i) => {
    const last = out[out.length - 1];
    // Die Ansage direkt nach dem Schwertblock gehört dazu (2.4)
    const [cat, title]: [RunCat, string] = last?.cat === "sword" && it.call?.variant === "klinge" ? ["sword", last.title] : catOf(it);
    if (last && last.cat === cat && last.title === title) last.idx.push(i);
    else out.push({ cat, title, idx: [i] });
  });
  return out;
}

/** Eigene Supersets (1.59): im Bearbeiten-Modus unter jeder Übung koppeln (mit der nächsten) oder lösen; gilt für den ganzen Orden */
const pairSlots = (b: Block) => (b.type === "single" ? [b.slot] : b.type === "superset" ? b.slots : null);
function PairBar({ it, next, ctx }: { it: Item; next?: Item; ctx: SessionCtx }) {
  const own = pairSlots(it.block);
  if (!own || it.fill || it.alt || it.rft) return null;
  const key = pairKey(ctx.focus.id, ctx.roleKey);
  const nextSlots = next && !next.fill && !next.alt && !next.rft ? pairSlots(next.block) : null;
  const canJoin = !!nextSlots && (it.block.rotation ?? null) === (next!.block.rotation ?? null);
  const push = (e: Parameters<typeof addPairEdit>[1]) => ctx.update((st) => ({ ...st, pairEdits: { ...(st.pairEdits ?? {}), [key]: addPairEdit(st.pairEdits?.[key], e) } }));
  const join = () => ctx.update((st) => ({ ...st, pairEdits: { ...(st.pairEdits ?? {}), [key]: joinCards(st.pairEdits?.[key], own.map((x) => x.id), nextSlots!.map((x) => x.id)) } }));
  const nameOf = (id: string) => it.resolved.find((r) => r.slotId === id)?.name ?? own.find((x) => x.id === id)?.name ?? id;
  if (!canJoin && own.length < 2) return null;
  return (
    <div className="pair-bar row wrap small">
      {own.length > 1 && own.slice(1).map((x) => <button key={x.id} className="btn ghost small" onClick={() => push({ op: "split", id: x.id })}>{nameOf(x.id)} lösen</button>)}
      {canJoin && <button className="btn ghost small" onClick={join}>⇣ Mit nächster als Superset</button>}
    </div>
  );
}

/* ---------- Vorschau einer künftigen Woche: nur Übungen und Dosis, keine Eingaben ---------- */
function previewDose(r: Resolved): string {
  if (r.kind === "timer") return `${r.minutes ?? 10} Min`;
  if (r.kind === "interval" && r.interval) return `${r.interval.rounds} × ${fmt(r.interval.work)} / ${fmt(r.interval.rest)}`;
  if (r.kind === "hold") return `${r.sets} × ${r.hold ?? 20} s`;
  return `${r.sets} × ${r.reps}`;
}
const BLOCK_TITLE: Partial<Record<Block["type"], string>> = { superset: "Superset", contrast: "Kontrastpaar" };

/** Fokus der Einheit und was der Tag an Ausrüstung braucht (zwischen Tagesknöpfen und Warm-up) */
function FocusLine({ role, ctx, items }: { role: { name: string }; ctx: SessionCtx; items: Item[] }) {
  const gear = dayGear(items);
  const n = items.filter((it) => it.resolved.length || it.beast).length;
  // 1.54: eine Zeile wie im Mockup — Ort · Dauer · Übungen; Ausrüstung im Tooltip
  return (
    <div className="session-focus">
      <div className="row between"><strong className="session-name">{role.name}</strong><span className="row session-title-end"><AxisChips axes={roleMainAxes(ctx.focus.roles[ctx.roleKey] ?? (role as Role))} />{ctx.titleAction}</span></div>
      <span className="muted small" title={gear.length ? `Ausrüstung: ${gear.join(", ")}` : "nur Körpergewicht"}>{ctx.profile.name} · etwa {minutesFor(ctx)} Min · {n} {n === 1 ? "Übung" : "Übungen"}{ctx.modsLabel ? ` · ${ctx.modsLabel}` : ""}</span>
    </div>
  );
}

export function SessionPreview(ctx: SessionCtx) {
  const role = roleAt(ctx.focus.roles[ctx.roleKey], ctx.profile);
  const items = collectItems(ctx);
  const mob = mobilityState(ctx.state);
  const warm = roleDrills(role, "wu", ctx.profile, ctx.state.user, ctx.week, mob);
  const cool = coolDrills(role, ctx.profile, ctx.state.user, ctx.week, dayMods(ctx.state, ctx.block, ctx.week, ctx.roleKey, weekdayOf(ctx.date)).short, mob);
  return (
    <div className="stack session">
      <div className="session-head">
        <FocusLine role={role} ctx={ctx} items={items} />
        {ctx.headAction && <div className="session-title end">{ctx.headAction}</div>}
        {ctx.headPanel}
      </div>
      <section className="card preview">
        <div className="preview-row muted"><span>Warm-up</span><span>{warm.length} Übungen</span></div>
        {items.map((it, i) => {
          const title = it.fill ?? BLOCK_TITLE[it.block.type];
          if (it.beast !== undefined) {
            const bst = it.beast ? swapRunBeast(it.beast, it.cardio) : it.beast;
            const parts = bst?.parts ?? (bst ? [{ id: bst.id, name: bst.name, rounds: bst.rounds, work: bst.work, times: bst.repeat ?? 1 }] : []);
            return (
              <div key={i} className="preview-group">
                {!parts.length && <div className="block-label amber">Bestie: passend zum Equipment</div>}
                {parts.map((pt, k) => (
                  <div key={k}>
                    <div className="block-label amber">{it.beast?.parts ? `${k + 1}. ` : "Bestie: "}{pt.name} · {pt.times > 1 ? `${pt.times}-mal am Stück, je ${pt.rounds / pt.times} Runden` : `${pt.rounds} ${pt.rounds === 1 ? "Durchgang" : "Runden"}`}</div>
                    {pt.work.split(" · ").map((w, j) => <div key={j} className="preview-row"><span>{w}</span></div>)}
                  </div>
                ))}
              </div>
            );
          }
          if (it.rft) return <div key={i} className="preview-row"><span>{it.rft.reps} {it.rft.name}</span><span className="mono muted">auf Zeit</span></div>;
          if (it.speed) return (
            <div key={i} className="preview-group">
              <div className="block-label amber">Schnelligkeit · {it.speed.title}</div>
              <div className="preview-row"><span>{it.speed.dose}</span></div>
              <div className="preview-row muted"><span>{it.speed.note}</span></div>
            </div>
          );
          if (it.call) return (
            <div key={i} className="preview-group">
              <div className="block-label amber">{it.call.def.name} · Stufe {it.call.levelName}</div>
              <div className="preview-row"><span>{it.call.rounds} Runden à {it.call.def.work} s, {it.call.def.rest} s Pause</span><span className="mono muted">{it.call.pool.filter((c, j, a) => a.indexOf(c) === j).slice(0, 4).join(" · ")} …</span></div>
              {it.call.replaced && <div className="preview-row muted"><span>Statt „{it.call.replaced}“ (ohne Schwert und Stock)</span></div>}
            </div>
          );
          if (it.sword && !ctx.profile.has.sword) {
            // Sonderrolle Waffe: die Vorschau zeigt den Waffenblock auch für ein Profil ohne Schwert und Stock, darunter den Ersatz
            const sw = it.sword;
            const lv = PATHS[sw.module].leveled.includes(sw.variant) ? PATHS[sw.module].levels[pathLevel(sw.module, ctx.state.user.skills)].name : null;
            const alt = it.block.type === "module" && it.block.module === "flow" ? FLOWS[it.block.variant]?.name : it.resolved.map((r) => `${r.name} · ${previewDose(r)}`).join(", ");
            return (
              <div key={i} className="preview-group">
                <div className="block-label amber">{MODULE_LABEL[sw.module]}{lv ? ` · Stufe ${lv}` : ""}</div>
                {(sw.short ? shortSwordDrills(moduleDrills(sw.variant, ctx.state.user, ctx.week, sw.module)) : moduleDrills(sw.variant, ctx.state.user, ctx.week, sw.module)).map((d) => <div key={d.id} className="preview-row"><span>{d.name}</span><span className="mono muted">{d.mode === "reps" ? `${d.sets && d.sets > 1 ? `${d.sets} × ` : ""}${d.value}` : fmt(d.value * (d.sets ?? 1))}{d.sides ? " je Seite" : ""}</span></div>)}
                <div className="preview-row muted"><span>Ohne Schwert und Stock („{ctx.profile.name}“): {alt || "entfällt"}</span></div>
              </div>
            );
          }
          if (it.drills) {
            if (it.block.type === "module" && !isWeaponModule(it.block.module)) return (
              <div key={i} className="preview-group">
                <div className="block-label amber">{it.fill ?? (it.block.module === "run" ? `Lauf · ${runFormat(it.block.variant, ctx.week)?.f.name ?? ""}` : it.block.module === "flow" ? FLOWS[it.block.variant]?.name : sharpenTitle(it.block.variant))}</div>
                {it.drills.map((d) => <div key={d.id} className="preview-row"><span>{d.name}</span><span className="mono muted">{drillDose(d, it.block.type === "module" && it.block.module === "run")}</span></div>)}
              </div>
            );
            let w: (Extract<Block, { type: "module" }> & { module: WeaponModule }) | null = null;
            if (it.block.type === "module" && isWeaponModule(it.block.module)) w = asWeaponBlock(it.block);
            const lv = w && PATHS[w.module].leveled.includes(w.variant) ? PATHS[w.module].levels[pathLevel(w.module, ctx.state.user.skills)].name : null;
            return (
              <div key={i} className="preview-group">
                <div className="block-label amber">{w ? MODULE_LABEL[w.module] : ""}{lv ? ` · Stufe ${lv}` : ""}</div>
                {it.drills.map((d) => <div key={d.id} className="preview-row"><span>{d.name}</span><span className="mono muted">{drillDose(d, it.block.type === "module" && it.block.module === "run")}</span></div>)}
              </div>
            );
          }
          return (
            <div key={i} className={title ? "preview-group" : ""}>
              {title && <div className="block-label teal">{title}</div>}
              {it.resolved.map((r) => (
                <div key={r.key} className="preview-row">
                  <span>{r.name}{r.guided ? <span className="tag teal">geführt</span> : null}{r.swapped ? <span className="tag amber">getauscht</span> : null}</span>
                  <span className="mono muted">{previewDose(r)}</span>
                </div>
              ))}
              {it.dropped?.map((n) => <div key={n} className="preview-row muted"><span>{n} entfällt (keine verfügbare Übung im Katalog)</span></div>)}
            </div>
          );
        })}
        <div className="preview-row muted"><span>Cool-down</span><span>{cool.length} Übungen</span></div>
      </section>
      <p className="muted small">Gewichte rechnet die App erst, wenn die Woche dran ist, aus deinen Einheiten bis dahin.</p>
    </div>
  );
}
