/* Warm-up und Cool-down: Listen zum Abhaken, eigene Änderungen je Tag. */
import { useEffect, useState } from "react";
import type { Session } from "../../types";
import { drillPool, type DrillView } from "../../engine/plan";
import { fmt, useTimer } from "../Timer";
import { Desc, Seg } from "../common";
import { Part, Pen } from "./Part";
import type { SessionCtx } from "./ctx";

export function toggleDrill(s: Session, key: string, i: number): Session {
  const arr = [...(s.drills[key] ?? [])];
  arr[i] = !arr[i];
  return { ...s, drills: { ...s.drills, [key]: arr } };
}

/** Fertig: alle Sätze aller Übungen abgehakt. Die Länge muss mitzählen —
    ein kurzes oder leeres Häkchen-Array wäre sonst schon „fertig“ (slice .every über weniger Einträge ist true). */
export function allDrillsDone(drills: DrillView[], done: Record<string, boolean[]>, prefix: string): boolean {
  return drills.length > 0 && drills.every((d) => {
    const n = d.groups.reduce((x, g) => x + g.sets, 0);
    const arr = done[`${prefix}:${d.id}`] ?? [];
    return arr.length >= n && arr.slice(0, n).every((x) => x === true);
  });
}

/* ---------- Warm-up, Cool-down, Module ---------- */
/** Warm-up oder Cool-down (1.60): ein Teil der Einheit mit Überschrift und Stift, jede Übung eine eigene Karte mit Haken,
    die sich nach dem Abhaken einklappt und ausgraut. Eigene Änderungen gelten dauerhaft für diesen Tag des Ordens. */
export function DrillSection({ kind, drills, ctx, session, mut, open, onToggle, footer }: { kind: "wu" | "cd"; drills: DrillView[]; ctx: SessionCtx; session?: Session; mut: (fn: (s: Session) => Session) => void; open: boolean; onToggle: () => void; /** Am Ende des Teils (1.65: Befinden im Cool-down) */ footer?: React.ReactNode }) {
  const [edit, setEdit] = useState(false);
  const key = `${ctx.focus.id}:${ctx.roleKey}`;
  const ed = ctx.state.drillEdits?.[key]?.[kind];
  const changed = !!ed && (ed.off.length > 0 || ed.add.length > 0);
  const setEd = (fn: (e: { off: string[]; add: string[] }) => { off: string[]; add: string[] } | null) =>
    ctx.update((st) => {
      const all = { ...(st.drillEdits ?? {}) };
      const cur = { ...(all[key] ?? {}) };
      const next = fn(cur[kind] ?? { off: [], add: [] });
      if (next && (next.off.length || next.add.length)) cur[kind] = next; else delete cur[kind];
      if (cur.wu || cur.cd) all[key] = cur; else delete all[key];
      return { ...st, drillEdits: all };
    });
  const remove = (id: string) => setEd((e) => (e.add.includes(id) ? { ...e, add: e.add.filter((x) => x !== id) } : { ...e, off: [...e.off, id] }));
  const add = (id: string) => setEd((e) => (e.off.includes(id) ? { ...e, off: e.off.filter((x) => x !== id) } : { ...e, add: [...e.add, id] }));
  const shown = new Set(drills.map((d) => d.id));
  const pool = drillPool(kind, ctx.profile).filter((d) => !shown.has(d.id));
  const title = kind === "wu" ? "Warm-up" : "Cool-down";
  const done = session?.drills ?? {};
  const nDone = drills.filter((d) => allDrillsDone([d], done, kind)).length;
  return (
    <Part title={title} tone="wu" open={open || edit} onToggle={onToggle} meta={`${nDone}/${drills.length}${changed ? " · angepasst" : ""}`}
      pen={<Pen on={edit} onClick={() => { setEdit((o) => !o); if (!open) onToggle(); }} label={`${title} bearbeiten`} />}>
      {edit && <span className="muted small">Änderungen gelten dauerhaft für {ctx.focus.roles[ctx.roleKey]?.name ?? "diesen Tag"}.</span>}
      {drills.map((d) => (
        <DrillFold key={d.id} d={d} prefix={kind} done={done} onToggle={(k, i) => mut((s) => toggleDrill(s, k, i))} onRemove={edit ? remove : undefined}
          breath={{ min: ctx.state.user.breathMin ?? 3, set: (m) => ctx.update((st) => ({ ...st, user: { ...st.user, breathMin: m } })) }} />
      ))}
      {edit && (
        <div className="stack">
          {pool.length > 0 && (
            <select value="" aria-label={`${title}: Übung hinzufügen`} onChange={(e) => e.target.value && add(e.target.value)}>
              <option value="">+ Übung hinzufügen …</option>
              {pool.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          )}
          {changed && <button className="btn ghost small" onClick={() => setEd(() => null)}>Auf Vorgabe zurücksetzen</button>}
        </div>
      )}
      {footer}
    </Part>
  );
}

/** Strecke (1.64): „3 km“, „1,5 km“, „20 m“ */
export const meters = (m: number) => (m >= 1000 ? `${String(Math.round(m / 100) / 10).replace(".", ",")} km` : `${m} m`);

/** Kurzform der Dosis für die eingeklappte Zeile */
/** `dist`: Strecke statt Zeit für activity (nur Läufe aus der Laufbibliothek); sonst ist activity eine Dauer (1.75.1, vorher „240 m“) */
export function drillDose(d: DrillView, dist = false): string {
  const one = (v: number) => (d.mode === "reps" ? `${v}×` : d.mode === "activity" && dist ? meters(v) : fmt(v));
  const sets = d.groups[0]?.sets ?? 1;
  const vals = [...new Set(d.groups.map((g) => g.value))];
  if (d.groups.length > 1 && vals.length > 1) return d.groups.map((g) => `${g.label.replace(" (enger)", "").replace(/ Hand unten$/, "").replace(/^(Links|Rechts|linke|rechte)$/i, (m) => m[0].toUpperCase())} ${one(g.value)}`).join(" · ");
  return `${sets > 1 ? `${sets} × ` : ""}${one(vals[0] ?? d.value)}${d.groups.length > 1 ? " je Seite" : ""}`;
}

/** Eine Drill-Karte: eingeklappt eine Zeile mit Haken, offen die Sätze. Fertig: klappt nach kurzer Zeit ein und graut aus. */
export function DrillFold({ d, prefix, done, onToggle, onRemove, breath, extra }: { d: DrillView; prefix: string; done: Record<string, boolean[]>; onToggle: (key: string, i: number) => void; onRemove?: (id: string) => void; breath?: { min: number; set: (m: number) => void }; extra?: React.ReactNode }) {
  const fin = allDrillsDone([d], done, prefix);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!fin) return;
    const id = setTimeout(() => setOpen(false), 2500);
    return () => clearTimeout(id);
  }, [fin]);
  if (!open && !onRemove) return (
    <button className={`ex-row${fin ? " done" : ""}`} onClick={() => setOpen(true)} aria-expanded={false}>
      <span className="ex-dot" aria-hidden>{fin ? "✓" : ""}</span>
      <span className="ex-name">{d.name}</span>
      <span className="ex-dose">{drillDose(d, prefix === "rn")}</span>
    </button>
  );
  return (
    <div className="ex-open" onClick={(e) => { if (!onRemove && (e.target as HTMLElement).closest(".drill-name")) setOpen(false); }}>
      <div className="card drill-card">
        <DrillList drills={[d]} done={done} prefix={prefix} onToggle={onToggle} onRemove={onRemove} breath={breath} />
        {extra}
      </div>
    </div>
  );
}

const BREATH_MIN = [2, 3, 5, 10];
export function DrillList({ drills, done, prefix, onToggle, onRemove, breath }: { drills: DrillView[]; done: Record<string, boolean[]>; prefix: string; onToggle: (key: string, i: number) => void; onRemove?: (id: string) => void; breath?: { min: number; set: (m: number) => void } }) {
  const t = useTimer();
  return (
    <div className="drills">
      {drills.map((d) => {
        const key = `${prefix}:${d.id}`;
        const arr = done[key] ?? [];
        let idx = 0;
        // Startindex je Gruppe: nach Ablauf links startet rechts von selbst (mit Vorlauf)
        const offs = d.groups.reduce<number[]>((o, _g, gi) => [...o, gi ? o[gi - 1] + d.groups[gi - 1].sets : 0], []);
        const run = (gi: number, j: number) => {
          const g = d.groups[gi], i = offs[gi] + j;
          t.countdown(`${d.name}${g.label ? ` · ${g.label}` : ""}`, g.value, () => {
            onToggle(key, i);
            const ng = d.groups[gi + 1];
            if (ng && j < ng.sets && !arr[offs[gi + 1] + j]) run(gi + 1, j);
          });
        };
        return (
          <div key={d.id} className="drill">
            <div className="drill-head">
              <span className="drill-name">{d.name}</span>
              <Desc text={d.desc} />
              {onRemove && <button className="btn ghost small drill-remove" onClick={() => onRemove(d.id)} aria-label={`${d.name} entfernen`}>✕</button>}
            </div>
            {d.note && <div className="muted small">{d.note}</div>}
            {d.id === "cd-belly" && breath && <Seg value={String(breath.min)} options={BREATH_MIN.map((m) => ({ value: String(m), label: `${m} Min` }))} onChange={(v) => breath.set(Number(v))} />}
            <div className="drill-groups">
              {d.groups.map((g, gi) => (
                <div key={gi} className="drill-group">
                  {g.label && <span className="muted small">{g.label}</span>}
                  {Array.from({ length: g.sets }).map(() => {
                    const i = idx++;
                    const isDone = !!arr[i];
                    const timed = d.mode === "hold";
                    const label = timed ? fmt(g.value) : d.mode === "activity" ? (prefix === "rn" ? meters(g.value) : fmt(g.value)) : `${g.value}×`;
                    return (
                      <button key={i} className={`set-btn ${isDone ? "done" : ""}`}
                        onClick={() => {
                          if (isDone || !timed) return onToggle(key, i);
                          run(gi, i - offs[gi]);
                        }}>
                        {isDone ? "✓" : label}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Blöcke ---------- */
