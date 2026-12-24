import { plannedSets } from "../engine/patterns";
import { PatternRows } from "./Patterns";
import { ORDER_CLASS_LABEL } from "../types";
import { useState } from "react";
import { OrderMark } from "./OrderIcon";
import { AxisBars, AxisLegend } from "./Axes";
import { orderProfile } from "../engine/axes";
import { CALLS, FLOWS, FOCI, FOCUS_BY_ID, KLAMMERN, SHELF } from "../data";
import { bindOf } from "../engine/klammer";
import { primaryAxis } from "../engine/kcal";
import { KlammerIcon, Sign } from "./Signs";
import { CLASS_LABEL, defaultRoles, focusName, isWeaponModule, MODULE_LABEL, pathLevel, pathList, PATHS, trainingDays } from "../engine/plan";
import { shapeFocus } from "../engine/weekplan";
import { resolveSlot } from "../engine/resolve";
import { ladderStart } from "../engine/skills";
import type { AppState, Block, EquipmentProfile, Focus, Slot } from "../types";
import { Collapse, Modal } from "./common";
import { GOAL_LABEL, LOAD_FIT_LABEL, levelLabel } from "./PlanEditor";

const NUTR: Record<string, string> = { deficit: "leichtes Defizit", maintenance: "Erhaltung", surplus: "leichter Überschuss", any: "frei" };

type Ctx = { profile?: EquipmentProfile; skills?: Set<string> | null };

/** Eine Übung so, wie sie mit dem Profil tatsächlich dran wäre, ohne Ersatzliste */
function slotLine(s: Slot, c: Ctx): string | null {
  const r = c.profile ? resolveSlot(s, c.profile, false, undefined, c.skills) : null;
  if (c.profile && !r) return null;
  const name = r ? (r.ladder ? r.ladder[r.ladderStart ?? ladderStart(r.ladder, c.skills)] : r.name) : s.ladder ? s.ladder[0] : s.name;
  const kind = r?.kind ?? s.kind;
  const dose = kind === "timer" ? `${r?.minutes ?? s.minutes} Min` : kind === "hold" ? `${r?.sets ?? s.sets} × ${r?.hold ?? s.hold} s` : kind === "interval" && s.interval ? `${s.interval.rounds} × ${s.interval.work} s` : `${r?.sets ?? s.sets} × ${r?.reps ?? s.reps}`;
  return `${name} · ${dose}`;
}


function BlockLines({ b, c }: { b: Block; c: Ctx }) {
  const rot = b.rotation ? ` (${b.rotation}-Woche)` : "";
  switch (b.type) {
    case "single": { const l = slotLine(b.slot, c); return l ? <li>{l}{rot}</li> : null; }
    case "superset": return <li>Im Wechsel{rot}: <ul>{b.slots.map((s) => { const l = slotLine(s, c); return l ? <li key={s.id}>{l}</li> : null; })}</ul></li>;
    case "contrast": return <li>Kontrast{rot}: {slotLine(b.heavy, c)} → {b.transfer ?? 30} s → {b.explosive.name} {b.explosive.reps}, {(b.rest ?? 180) % 60 === 0 ? `${(b.rest ?? 180) / 60} Min` : `${Math.floor((b.rest ?? 180) / 60)}:${String((b.rest ?? 180) % 60).padStart(2, "0")} Min`} Pause</li>;
    case "beast": return <li>Bestie{rot}: {b.pool ? `aus ${b.pool.length} festgelegten` : (b.classes ?? []).map((x) => CLASS_LABEL[x]).join(" oder ")}{b.pace === "easy" ? ", ruhiges Grundlagentempo" : ""}{b.benchmark_every ? `, jede ${b.benchmark_every}. Woche Wiederholung` : ""}</li>;
    case "module":
      if (b.module === "call") return <li>{CALLS[b.variant]?.name ?? b.variant}{rot}: {CALLS[b.variant]?.rounds} Runden à {CALLS[b.variant]?.work} s, Ansagen: {(CALLS[b.variant]?.levels ?? []).map((l) => l.name).join(" → ")}</li>;
      if (b.module === "flow") return <li>{FLOWS[b.variant]?.name ?? b.variant}{rot}: <ul>{(FLOWS[b.variant]?.drills ?? []).map((d) => <li key={d.id}>{d.name} · {d.mode === "reps" ? `${d.value}×` : `${d.value} s`}{d.sides ? " je Seite" : ""}</li>)}</ul></li>;
    {
      // Sonderrolle: Waffen-Module immer zeigen, auch wenn das Profil keins hat; der Ersatz steht dahinter
      if (!isWeaponModule(b.module)) return null;
      const sk = c.skills ? [...c.skills] : null;
      const lv = PATHS[b.module].leveled.includes(b.variant) ? ` · Stufe ${PATHS[b.module].levels[pathLevel(b.module, sk)].name}` : "";
      const alt = b.fallbackFlow ? FLOWS[b.fallbackFlow]?.name : b.fallback ? slotLine(b.fallback, c) : null;
      return <li><strong>{MODULE_LABEL[b.module]}{lv}</strong>{rot}: {pathList(b.module, b.variant, sk).map((d) => d.name).join(", ")}{alt ? <span className="muted"> · ohne Schwert und Stock: {alt}</span> : null}</li>;
    }
  }
}

/** Kurzfassung eines Blocks: nur Namen, ohne Dosis */
const RUN_LABEL: Record<string, string> = { ruhig: "Lauf ruhig", hart: "Laufintervall", kurz: "Lauf kurz", lang: "Langer Lauf", grundlage: "Grundlage gewürzt" };
function blockNames(b: Block, c: Ctx): string[] {
  const nm = (s: Slot) => slotLine(s, c)?.split(" · ")[0] ?? null;
  switch (b.type) {
    case "single": return [nm(b.slot)].filter(Boolean) as string[];
    case "superset": return b.slots.map(nm).filter(Boolean) as string[];
    case "contrast": return [nm(b.heavy), b.explosive.name].filter(Boolean) as string[];
    case "beast": return ["Bestie"];
    case "module": return [b.module === "call" ? CALLS[b.variant]?.name ?? "Ansage" : b.module === "flow" ? FLOWS[b.variant]?.name ?? "Flow" : b.module === "sharpen" ? "Schwerpunkt" : b.module === "run" ? RUN_LABEL[b.variant] ?? "Lauf" : MODULE_LABEL[b.module]];
  }
}

/** Zeichen eines Ordens fürs Almanach (1.3.1): Orden sind Mehrzweck. Voll: Zeichen, deren Ziel er trägt.
    Blass: Zeichen, in deren Verlauf er kuratiert mitläuft (früh oder spät). Ohne beides das Zeichen seines
    Hauptziels, blass (Herald: Bär, unter 35 Minuten nur teilweise). */
function zeichenOf(f: Focus): { k: (typeof KLAMMERN)[number]; lead: boolean }[] {
  const lead = KLAMMERN.filter((k) => bindOf(f, k) === "lead");
  const curated = KLAMMERN.filter((k) => !lead.includes(k) && (k.early.includes(f.id) || k.late.includes(f.id)));
  if (lead.length || curated.length) return [...lead.map((k) => ({ k, lead: true })), ...curated.map((k) => ({ k, lead: false }))];
  const own = KLAMMERN.filter((k) => { const a = primaryAxis(f); return !!a && k.axes.includes(a); });
  const acc = own.length ? own : KLAMMERN.filter((k) => bindOf(f, k) === "accept").slice(0, 1);
  return acc.map((k) => ({ k, lead: false }));
}

export function FocusDetail({ f, profile, skills, days }: { f: Focus; profile?: EquipmentProfile; skills?: Set<string> | null; days?: number }) {
  const c: Ctx = { profile, skills };
  // Vorschau so, wie der Orden bei deiner Zahl an Trainingstagen aussieht (ohne Angabe: vier Tage)
  const n = days && days >= 1 ? days : 4;
  const sf = shapeFocus(f, n);
  const roles = defaultRoles(sf, n);
  // Dauer nur, wenn sie fest ist (Monk): sonst bestimmt das Zeichen, wie lange ein Orden läuft
  const facts = [GOAL_LABEL[f.goals.primary], ...(f.weeks.min === f.weeks.max ? [`fest ${f.weeks.min} Wochen`] : []), `etwa ${f.session_min} Min`, levelLabel(f.level)];
  return (
    <div className="stack focus-detail">
      {f.tagline && <p><strong>{f.tagline}</strong></p>}
      <p className="muted small">{facts.join(" · ")}</p>
      {!f.medley && <div className="stack tight"><AxisBars profile={orderProfile(f)} /><AxisLegend profile={orderProfile(f)} /></div>}
      {f.medley && (
        <div className="card">
          <strong>Die Reihe</strong>
          <ol className="slot-list">{f.medley.map((id, i) => <li key={i}><strong>{focusName(id)}</strong> · {FOCUS_BY_ID[id]?.tagline}</li>)}</ol>
        </div>
      )}
      {roles.map((rk, i) => {
        const r = sf.roles[rk];
        const names = [...new Set(r.blocks.filter((b) => !b.rotation || b.rotation === "A").flatMap((b) => blockNames(b, c)))];
        return (
          <Collapse key={`${rk}-${i}`} title={<span className="stack tight"><span>Tag {i + 1}: {r.name}</span><span className="muted small">{names.join(", ")}</span></span>}
            meta={`${r.minutes} Min`}>
            <ul className="slot-list">{r.blocks.map((b, j) => <BlockLines key={j} b={b} c={c} />)}</ul>
          </Collapse>
        );
      })}
      {!f.medley && <Collapse title="Sätze je Bewegungsmuster" meta="pro Woche">
        <div className="stack"><PatternRows planned={plannedSets(roles.flatMap((rk) => sf.roles[rk].blocks.filter((b) => !b.rotation || b.rotation === "A")))} />
          <p className="muted small">Nur der Orden selbst. Fehlt ein Grundmuster, ergänzt es die App in deiner Woche mit zwei Sätzen.</p></div>
      </Collapse>}
      <Collapse title="Mehr zum Orden">
        <div className="stack">
          <p>{f.description}</p>
          <div className="kv">
            <span>Ziel</span><span>{f.class ? `${ORDER_CLASS_LABEL[f.class.primary]}${f.class.secondary ? `, dazu ${ORDER_CLASS_LABEL[f.class.secondary]}` : ""}` : `${GOAL_LABEL[f.goals.primary]}${f.goals.secondary.length ? `, dazu ${f.goals.secondary.map((g) => GOAL_LABEL[g]).join(", ")}` : ""}`}</span>
            <span>Ernährung</span><span>{NUTR[f.nutrition]}</span>
            <span>Passt</span><span>{LOAD_FIT_LABEL[f.load_fit]}</span>
            <span>Unterwegs</span><span>{f.travel ? "ja" : "nein"}</span>
            {f.sources?.length ? <><span>Grundlagen</span><span>{f.sources.join("; ")}</span></> : null}
          </div>
          <p className="muted small">Gezeigt für {n} Trainingstage{profile ? <> mit deinem Profil „{profile.name}“</> : null}. Mit einem anderen Profil tauscht die App die Übungen passend aus.</p>
        </div>
      </Collapse>
    </div>
  );
}

export function FociBrowser({ state }: { state: AppState }) {
  const [open, setOpen] = useState<Focus | null>(null);
  return (
    <div className="stack">
      {FOCI.map((f) => (
        <button key={f.id} className="focus-card solo" onClick={() => setOpen(f)}>
          <OrderMark id={f.id} />
          <div className="focus-name">{focusName(f.id)}</div>
          <div className="focus-tag">{f.tagline}</div>
          {!f.medley && <div className="focus-axes"><AxisBars profile={orderProfile(f)} height={30} /></div>}
          <div className="focus-meta row">
            {GOAL_LABEL[f.goals.primary]} · {f.session_min} Min
            <Sign kind={`load-${f.load_fit}`} />{f.travel && <Sign kind="travel" />}
            {/* Zeichen, deren Ziel der Orden trägt */}
            {zeichenOf(f).map((z) => <span key={z.k.id} className={`kl-${z.k.id}`} style={{ color: "var(--k)", display: "inline-flex", opacity: z.lead ? 1 : 0.55 }} title={`${z.lead ? "trägt" : "läuft mit in"} ${z.k.name}`}><KlammerIcon id={z.k.id} size={14} /></span>)}
          </div>
        </button>
      ))}
      {SHELF.length > 0 && <Collapse title="Auf Halde" meta={`${SHELF.length} Orden`}>
        <div className="stack">
          <p className="muted small">Gerade nicht wählbar. Einheiten daraus bleiben im Verlauf.</p>
          {SHELF.map((f) => (
            <button key={f.id} className="focus-card solo" onClick={() => setOpen(f)}>
              <OrderMark id={f.id} />
              <div className="focus-name">{focusName(f.id)}</div>
              <div className="focus-tag">{f.tagline}</div>
            </button>
          ))}
        </div>
      </Collapse>}
      {open && <Modal title={open.name} onClose={() => setOpen(null)} wide><FocusDetail f={open} profile={state.equipment[0]} days={trainingDays(state).length} skills={state.user.skills ? new Set(state.user.skills) : null} /></Modal>}
    </div>
  );
}
