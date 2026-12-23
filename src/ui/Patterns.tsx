/* Sätze je Bewegungsmuster (1.99, Friedrich): die Woche in der Sprache des Trainings — erledigt von geplant, ohne Bänder und Ampel. */
import { useMemo } from "react";
import { BASE_PATTERNS, doneSets, EXTRA_PATTERNS, PATTERN_NAME, plannedSets, type PatternId, type PatternSets } from "../engine/patterns";
import { addDays, blockAt, dayRoleMap, isTestBlock, mondayOf, weekInBlock } from "../engine/plan";
import { focusFor } from "../engine/weekplan";
import type { AppState, Block } from "../types";
import { Collapse } from "./common";

const num = (n: number | undefined) => (n ?? 0).toLocaleString("de-DE");
export function PatternRows({ planned, done }: { planned: PatternSets; done?: PatternSets }) {
  const row = (p: PatternId) => (planned[p] || done?.[p] ? (
    <div key={p} className="preview-row"><span>{PATTERN_NAME[p]}</span><span className="mono muted">{done ? `${num(done[p])} von ${num(planned[p])}` : num(planned[p])}</span></div>
  ) : null);
  return <><div>{BASE_PATTERNS.map(row)}</div>{EXTRA_PATTERNS.some((p) => planned[p] || done?.[p]) && <div><div className="field-label sub">Ergänzung</div>{EXTRA_PATTERNS.map(row)}</div>}</>;
}

export function PatternCard({ state, today }: { state: AppState; today: string }) {
  const x = useMemo(() => {
    const b = blockAt(state.plan, today);
    if (!b || isTestBlock(b)) return null;
    const w = weekInBlock(b, today), f = focusFor(state, b, w);
    if (!f) return null;
    const blocks: Block[] = dayRoleMap(state, b, f, w).flatMap((d) => f.roles[d.role]?.blocks ?? []);
    const mo = mondayOf(today);
    return { planned: plannedSets(blocks), done: doneSets(state, mo, addDays(mo, 6)) };
  }, [state, today]);
  if (!x) return null;
  const n = BASE_PATTERNS.filter((p) => x.done[p]).length;
  return (
    <Collapse title="Sätze diese Woche" meta={`${n} von ${BASE_PATTERNS.length} Grundmustern`}>
      <div className="stack">
        <PatternRows planned={x.planned} done={x.done} />
        <p className="muted small">Harte Sätze je Bewegungsmuster aus deinen Übungen. Übungen mit zwei Aufgaben zählen im zweiten Muster halb. Sprünge, Bestien und Schwert zählen extra. Jedes Grundmuster hat mindestens einen Platz in der Woche.</p>
      </div>
    </Collapse>
  );
}
