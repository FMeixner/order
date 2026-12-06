/* Stand als Achsen-Landkarte (1.58): sieben Achsenzeilen mit Anteil trainiert/geplant, Zustandspunkt und
   Schwachstellen-Dreieck; Antippen klappt auf: Uhr (Tage seit Reiz, Budget), Test (Punkte, Schätzung, Pfeil)
   und die geplanten Wochen. Die Bereiche stehen als Unterzeilen unter ihrer Achse (Kraftausdauer und
   Intervalle unter Kondition, Grundausdauer unter Ausdauer, Sehnen unter Kraft). Messpunkte und
   „Bisher im Jahr“ bleiben eigene Karten. */
import { useMemo, useState } from "react";
import type { AppState, AxisId } from "../types";
import { AXIS_ORDER, planShares, trainedShares, yearSoFar } from "../engine/axes";
import { liftStand } from "../engine/fitness";
import { starLevels } from "../engine/stars";
import { addDays, fmtDate } from "../engine/plan";
import { bodyweightNow, MESSPUNKTE, TEST_BY_ID, valuesOf, vo2FromRow2k } from "../engine/messpunkte";
import { BEREICH_TO_AXIS, type Watch } from "../engine/bereiche";
import type { Stand, StandRow } from "../engine/dashboard";
import { AXIS_META, AxisBand, AxisIcon, AxisLegend, axisColor } from "./Axes";

const n = (v: number) => String(Math.round(v * 10) / 10).replace(".", ",");
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const last = (st: AppState, id: string) => valuesOf(st, id).pop();

function performance(st: AppState, today: string, a: AxisId): string {
  switch (a) {
    case "muskel": { const ls = liftStand(st, today, 99); return ls.length ? `${ls.filter((x) => x.change === "better").length} von ${ls.length} Übungen gesteigert` : "–"; }
    case "kraft": { const top = liftStand(st, today, 1)[0]; return top ? `${top.name} ≈ ${n(top.now)} kg` : "–"; }
    case "schnellkraft": { const w = last(st, "t-broad"), s = last(st, "t-sprint30"); return w ? `Weitsprung ${n(w.value)} cm` : s ? `30 m in ${n(s.value)} s` : "–"; }
    case "kondition": { const b = last(st, "t-burpees"); return b ? `${n(b.value)} Burpees/Min` : "–"; }
    case "ausdauer": {
      const r = last(st, "t-row2k"), v = r ? vo2FromRow2k(r.value, bodyweightNow(st)) : null;
      if (v) return `VO₂max ≈ ${n(v)}`;
      const h = last(st, "t-hr10"); if (h) return `Puls ${n(h.value)} bpm`;
      const c = last(st, "t-cooper"); return c ? `Cooper ${n(c.value)} m` : r ? `2k ${clock(r.value)}` : "–";
    }
    case "skill": { const lv = Object.values(starLevels(st)); const have = lv.reduce((t, x) => t + x, 0); return have ? `${have} Sterne` : "–"; }
    case "beweglichkeit": return "Warm-up und Cool-down halten";
  }
}

const WATCH_CLS: Record<Watch, string> = { gut: "ok", bald: "soon", fehlt: "due" };
const RANK: Record<Watch, number> = { fehlt: 2, bald: 1, gut: 0 };
const ARROW = { better: "↑", same: "→", worse: "↓" } as const;
/** Unterzeilen der Landkarte: Bereiche ohne eigene Achse, immer sichtbar unter der Achse */
const SUB_LINE: Partial<Record<AxisId, string[]>> = { kondition: ["ke", "anaerob"], ausdauer: ["aerob"], kraft: ["sehnen"] };
const fmtW = (x: number) => (Number.isInteger(x) ? String(x) : String(x).replace(".", ","));

/** Klapp-Detail: Zustand mit Begründung, Uhr, Test und Planwochen eines Bereichs in einer Zeile */
const lineOf = (r: StandRow) => [
  r.watch === "gut" ? "gut" : r.why,
  r.days != null ? `letzter Reiz vor ${r.days} Tagen, hält etwa ${r.budget}` : r.def.clock ? "noch nie trainiert" : null,
  r.score != null ? `Test: ${r.est ? "~" : ""}${r.score} Punkte${r.change ? ` ${ARROW[r.change]}` : ""}` : r.stars ? `Skill: ${r.stars.have} Sterne von ${r.stars.max}` : r.live ? "laufend aus dem Log" : "noch kein Testwert",
  r.def.required ? `${fmtW(r.weeks)} Wochen im nächsten halben Jahr (Richtwert 4)` : `${fmtW(r.weeks)} Wochen im Plan`,
].filter(Boolean).join(" · ");

export function AxisStandCard({ state, today, stand }: { state: AppState; today: string; stand: Stand }) {
  const done = useMemo(() => trainedShares(state, today), [state, today]);
  const plan = useMemo(() => planShares(state.plan, today), [state.plan, today]);
  const aims = new Set((state.yearAims ?? []).map((x) => x.aim));
  const rowsOf = (a: AxisId) => stand.rows.filter((r) => BEREICH_TO_AXIS[r.def.id] === a);
  const visible = AXIS_ORDER.filter((a) => (done?.[a] ?? 0) > 0 || (plan?.[a] ?? 0) > 0 || aims.has(a) || rowsOf(a).some((r) => r.watch !== "gut" || r.weak));
  const scale = Math.max(1, ...visible.map((a) => Math.max(done?.[a] ?? 0, plan?.[a] ?? 0)));
  const [open, setOpen] = useState<AxisId | null>(null);
  const attention = stand.rows.filter((r) => r.watch !== "gut");
  const anyScore = stand.rows.some((r) => r.score != null || r.live || r.stars);
  return (
    <section className="card stack" aria-label="Stand nach Achsen">
      <div className="row between wrap"><h2>Achsen</h2><span className="muted small">{attention.length ? `${attention.length} brauchen Aufmerksamkeit` : "alles im Lot"}</span></div>
      {!done && <div className="muted small">Noch keine Einheit in den letzten vier Wochen.</div>}
      <div>
        {visible.map((a) => {
          const d = done?.[a] ?? 0, p = plan?.[a] ?? 0;
          const gap = p - d >= 10;
          const subs = rowsOf(a);
          const watch = subs.length ? subs.reduce((w, r) => (RANK[r.watch] > RANK[w] ? r.watch : w), "gut" as Watch) : "gut";
          const why = subs.find((r) => r.watch === watch)?.why ?? "";
          const weak = subs.some((r) => r.weak);
          return (
            <div key={a} className="ax-row">
              <button type="button" className="ax-head" aria-expanded={open === a} onClick={() => setOpen(open === a ? null : a)}>
                <div className="row between">
                  <span className="row" style={{ gap: 8 }}><AxisIcon id={a} />{AXIS_META[a].name}{aims.has(a) && <span className="muted small" title="Jahresziel">· Ziel</span>}{weak && <i className="dash-weak" title="Schwachstelle aus den Tests" aria-label="Schwachstelle" />}{gap && <i className="ax-gap" title="Lücke: weniger trainiert als geplant" aria-label="Lücke" />}</span>
                  <span className="row" style={{ gap: 8 }}>
                    <span className={`ber-dot ${WATCH_CLS[watch]}`} title={watch === "gut" ? "gut" : why} aria-label={`Zustand: ${watch === "gut" ? "gut" : why}`} />
                    <span className="muted small">{performance(state, today, a)}</span>
                  </span>
                </div>
                <div className="ax-track" role="img" aria-label={`${AXIS_META[a].name}: trainiert ${d} %, Plan ${p} %`}>
                  <span className="done" style={{ width: `${(d / scale) * 100}%`, background: axisColor(a) }} />
                  {plan && <span className="soll" style={{ left: `calc(${(p / scale) * 100}% - 1px)` }} />}
                </div>
              </button>
              {SUB_LINE[a]?.map((id) => {
                const r = stand.rows.find((x) => x.def.id === id)!;
                return (
                  <div key={id} className="ax-sub">
                    <span className={`ber-dot ${WATCH_CLS[r.watch]}`} title={r.watch === "gut" ? "gut" : r.why} aria-label={`Zustand: ${r.watch === "gut" ? "gut" : r.why}`} />
                    <span>{r.def.name}</span>
                    <span className="muted small">{r.def.hint}</span>
                  </div>
                );
              })}
              {open === a && (
                <div className="ax-detail stack tight">
                  {subs.map((r) => (
                    <div key={r.def.id} className="muted small">
                      <strong>{r.def.name}:</strong> {lineOf(r)}{r.live && <> Laufend aus dem Log (Schätzung): {r.live.join(" · ")}.</>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="ax-legend"><span><i style={{ background: "var(--muted)" }} />trainiert</span><span><i style={{ background: "var(--amber)", width: 2 }} />Plan im Jahr</span><span><i className="ax-gap" style={{ width: 8, height: 8 }} />Lücke</span></div>
      {anyScore && <div className="muted small">Test: Punkte ≈ Perzentil deiner Altersnorm, 50 ist der Durchschnitt. <i className="dash-weak inline" /> Schwachstelle · ~ Schätzung · ↑↓ gegenüber dem Test davor bzw. den 6 Wochen davor (Log). Der Zustandspunkt: grün gut, gelb bald, rot fehlt.</div>}
    </section>
  );
}

/** Messpunkte statt Testwoche: letzter Wert und wann der nächste fällig ist */
export function MesspunkteCard({ state, today }: { state: AppState; today: string }) {
  return (
    <section className="card stack" aria-label="Messpunkte">
      <div className="row between wrap"><h2>Messpunkte</h2><span className="muted small">stecken in den Einheiten</span></div>
      <div className="mess-list">
        {MESSPUNKTE.map((d) => {
          const t = TEST_BY_ID[d.id];
          if (!t) return null;
          const l = valuesOf(state, d.id).filter((r) => r.date <= today).pop();
          const due = l ? addDays(l.date, d.every) : today;
          const val = l ? (t.unit === "mmss" ? clock(l.value) : `${n(l.value)}${t.unit === "cm" ? " cm" : t.unit === "s" ? " s" : t.unit === "bpm" ? " bpm" : ""}`) : "–";
          const vo2 = d.id === "t-row2k" && l ? vo2FromRow2k(l.value, bodyweightNow(state)) : null;
          return (
            <div key={d.id} className="mess-row">
              <span>{t.name}</span>
              <span className="mono small">{val}{vo2 ? ` · VO₂max ${n(vo2)}` : ""}</span>
              <span className="muted small">{due <= today ? "fällig" : `ab ${fmtDate(due)}`}</span>
            </div>
          );
        })}
      </div>
      <div className="muted small">Kraft, Kraftausdauer und Bestienzeiten liest die App aus dem Log. Weitsprung und Sprint kommen frisch nach dem Warm-up, Burpees, Pulstest und 2k Rudern vor dem Cool-down.</div>
    </section>
  );
}

/** Jahr: was die erledigten Einheiten bisher enthielten — auch in Fettverlust- oder Urlaubsphasen sichtbar */
export function YearSoFarCard({ state, today }: { state: AppState; today: string }) {
  const p = useMemo(() => yearSoFar(state, today), [state, today]);
  if (!p) return null;
  return (
    <section className="card stack tight" aria-label="Bisher im Jahr">
      <div className="row between"><strong>Bisher im Jahr</strong><span className="muted small">erledigte Einheiten</span></div>
      <AxisBand profile={p} tall />
      <AxisLegend profile={p} />
    </section>
  );
}
