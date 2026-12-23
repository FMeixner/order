import { NumInput } from "./NumInput";
import { useRef, useState, useEffect } from "react";
import { SKILLS } from "../data";
import { exportState, parseState } from "../store";
import { AUTO_FILE, backupFile, canPickFile, chooseBackupFile, forgetBackupFile } from "../backup";
import type { AppState, UserProfile } from "../types";
import { Collapse, Field, Seg } from "./common";
import { NarrativeSettings } from "./Raven";
import { EquipmentEditor } from "./EquipmentEditor";
import { PacketEditor } from "./PacketEditor";
import { RatioList } from "./RatioList";
import { WeekCard } from "./WeekCard";
import { blockFocus, isoDate } from "../engine/plan";
import { critKey, critMet, critText, loggedMet, pathOf, STAR_DIMS, STARS, starLevels, starLine, starLog } from "../engine/stars";
import { callSkill, countsSword, SWORD_STARS, swordStarLine, swordStars } from "../engine/swordstars";

type Update = (fn: (s: AppState) => AppState) => void;

export function SkillEditor({ user, onChange }: { user: UserProfile; onChange: (u: UserProfile) => void }) {
  const have = new Set(user.skills ?? []);
  const toggle = (id: string, on: boolean) => {
    const next = new Set(have);
    if (on) next.add(id); else next.delete(id);
    onChange({ ...user, skills: [...SKILLS.skills.map((x) => x.id).filter((x) => next.has(x)), ...[...next].filter((x) => !SKILLS.skills.some((k) => k.id === x))] });
  };
  return (
    <div className="stack">
      <p className="muted small">Hake ab, was du heute sauber schaffst. Übungen mit fehlendem Skill ersetzt die App durch leichtere Varianten. Bestien kommen dann mutiert: nur die betroffene Übung wird getauscht. Übungsleitern, etwa zum Pistol Squat, bleiben als Lernweg drin und starten mit abgehaktem Skill weiter oben. Jederzeit änderbar.</p>
      {SKILLS.groups.map((g) => (
        <div key={g.id} className="stack skill-group">
          <div className="block-label teal">{g.name}{g.id !== "schwert" ? " (alte Fassung, bis „Übernehmen“)" : ""}</div>
          {SKILLS.skills.filter((x) => x.group === g.id).map((x) => (
            <label key={x.id} className="check skill-row">
              <input type="checkbox" checked={have.has(x.id)} onChange={(e) => toggle(x.id, e.target.checked)} />
              <span><strong>{x.name}</strong><span className="muted small"> · {x.test}</span></span>
            </label>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Skill-Sterne (1.51): automatisch aus dem Log, die Waffen-Lernwege bleiben Häkchen */
function StarView({ state, update }: { state: AppState; update: Update }) {
  const lv = starLevels(state);
  const log = starLog(state);
  const ticks = new Set(state.user.skills ?? []);
  // 1.75: nur noch das Kurzschwert. Langschwert und Stab erscheinen nur, solange eine Phase noch die alte Fassung ihres Ordens trägt
  const legacy = (m: string) => state.plan.some((b) => JSON.stringify(blockFocus(b)?.roles ?? {}).includes(`"module":"${m}"`));
  const weapons = SKILLS.groups.filter((g) => (g.id === "langschwert" && legacy("longsword")) || (g.id === "stab" && legacy("stab")));
  const have = new Set(state.user.skills ?? []);
  const toggle = (id: string, on: boolean) => update((st) => { const next = new Set(st.user.skills ?? []); if (on) next.add(id); else next.delete(id); return { ...st, user: { ...st.user, skills: [...next] } }; });
  return (
    <div className="stack">
      <p className="muted small">Ein Stern gilt, wenn du alle seine Übungen geschafft hast: im Training eingetragen oder hier abgehakt. Tipp auf einen Bereich, um zu sehen, was hinter den Sternen steckt. Fehlt ein Stern, ersetzt die App schwere Übungen durch leichtere und Bestien kommen mutiert.</p>
      {STAR_DIMS.map((d) => (
        <details key={d} className="skill-group">
          <summary className="block-label teal">{starLine(d, lv[d])}</summary>
          <div className="stack small" style={{ marginTop: 6 }}>
            {STARS[d].map((crits, i) => crits.length ? (
              <div key={i}>
                <div><b>{"★".repeat(i + 1)}</b>{i + 1 <= lv[d] ? <span className="muted"> · erreicht</span> : null}</div>
                {crits.map((c) => {
                  const done = critMet(c, log, ticks);
                  const logged = loggedMet(c, log) || (!!c.alt && loggedMet(c.alt, log));
                  const steps = i === lv[d] && !done ? pathOf(c).slice(0, -1) : [];
                  return (
                    <div key={c.name} style={{ marginLeft: 12 }}>
                      <label className="check">
                        <input type="checkbox" checked={done} disabled={logged} onChange={(e) => toggle(critKey(c), e.target.checked)} />
                        <span>{critText(c)}{logged ? <span className="muted"> · eingetragen</span> : null}</span>
                      </label>
                      {steps.length ? <div className="muted" style={{ marginLeft: 16 }}>Weg dahin: {steps.map((x, j) => <span key={j}>{j ? " → " : ""}{critMet(x, log, new Set()) ? "✓ " : ""}{critText(x)}</span>)}</div> : null}
                    </div>
                  );
                })}
              </div>
            ) : null)}
          </div>
        </details>
      ))}
      <details className="skill-group">
        <summary className="block-label teal">{swordStarLine(state.user.skills)}</summary>
        <div className="stack small" style={{ marginTop: 6 }}>
          <div className="muted">Jeder Stern braucht die Technik und danach dieselben Hiebe sauber auf Ansage.</div>
          {SWORD_STARS.map((ids, i) => (
            <div key={i}>
              <div><b>{"★".repeat(i + 1)}</b>{i + 1 <= swordStars(state.user.skills) ? <span className="muted"> · erreicht</span> : null}</div>
              {[...SKILLS.skills.filter((x) => ids.includes(x.id)).map((x) => ({ id: x.id, name: x.name, text: x.test })), { id: callSkill(i + 1), name: "Auf Ansage", text: "Ansage-Drill mit diesen Hieben, alle sauber" }].map((c) => (
                <label key={c.id} className="check skill-row" style={{ marginLeft: 12, marginTop: 8 }}>
                  <input type="checkbox" checked={have.has(c.id)} onChange={(e) => toggle(c.id, e.target.checked)} />
                  <span><strong>{c.name}</strong><span className="muted"> · {c.text}</span></span>
                </label>
              ))}
            </div>
          ))}
        </div>
      </details>
      {weapons.map((g) => (
        <div key={g.id} className="stack skill-group">
          <div className="block-label teal">{g.name}{g.id !== "schwert" ? " (alte Fassung, bis „Übernehmen“)" : ""}</div>
          {SKILLS.skills.filter((x) => x.group === g.id).map((x) => (
            <label key={x.id} className="check skill-row">
              <input type="checkbox" checked={have.has(x.id)} onChange={(e) => toggle(x.id, e.target.checked)} />
              <span><strong>{x.name}</strong><span className="muted small"> · {x.test}</span></span>
            </label>
          ))}
        </div>
      ))}
    </div>
  );
}

export const LEVELS = [
  { value: "einsteiger", label: "Einsteiger", hint: "unter einem Jahr regelmäßig" },
  { value: "fortgeschritten", label: "Fortgeschritten", hint: "1–3 Jahre" },
  { value: "erfahren", label: "Erfahren", hint: "über 3 Jahre" },
] as const;

/** Richtwert für Muskelaufbau als erstes Ziel (ladder.ts) */
const RANGE = [12, 16];
/** Trainingserfahrung und eigener Richtwert für Sätze pro Muskel */
export function LevelFields({ user, onChange, withRange }: { user: UserProfile; onChange: (u: UserProfile) => void; withRange?: boolean }) {
  const lv = LEVELS.find((l) => l.value === user.level);
  const sortRange = () => { const r = user.volumeRange; if (r && r[0] > r[1]) onChange({ ...user, volumeRange: [r[1], r[0]] }); };
  return (
    <div className="stack">
      <Field label="Trainingserfahrung" hint={lv ? `${lv.hint}. Bestimmt, mit wie vielen Sätzen du beginnst, solange dein Verlauf leer ist. Einsteiger sehen weniger Fachliches.` : "Bestimmt, mit wie vielen Sätzen du beginnst, solange dein Verlauf leer ist, und wie viel Fachliches die App zeigt."}>
        <Seg value={(user.level ?? "fortgeschritten") as NonNullable<UserProfile["level"]>} options={LEVELS.map((l) => ({ value: l.value, label: l.label }))} onChange={(level) => onChange({ ...user, level })} />
      </Field>
      {withRange && (
        <Field label="Richtwert Sätze pro Muskel und Woche" hint={`Für große Muskeln, wenn Muskelaufbau das erste Ziel ist. Leer lassen für ${RANGE.join("–")}. Als zweites Ziel und bei Armen sind es weniger.`}>
          <div className="row">
            <NumInput int min={1} max={40} className="reps-in" placeholder={String(RANGE[0])} value={user.volumeRange?.[0]} onCommit={sortRange}
              onChange={(a) => { onChange({ ...user, volumeRange: a == null ? null : [a, user.volumeRange?.[1] ?? Math.max(a, RANGE[1])] }); }} aria-label="Richtwert von" />
            <span className="muted">bis</span>
            <NumInput int min={1} max={40} className="reps-in" placeholder={String(RANGE[1])} value={user.volumeRange?.[1]} onCommit={sortRange}
              onChange={(b) => { onChange({ ...user, volumeRange: b == null ? null : [user.volumeRange?.[0] ?? Math.min(b, RANGE[0]), b] }); }} aria-label="Richtwert bis" />
          </div>
        </Field>
      )}
    </div>
  );
}

/** Geburtsjahr und Geschlecht: nur für die Einordnung der Testwoche. */
export function NormFields({ user, onChange }: { user: UserProfile; onChange: (u: UserProfile) => void }) {
  return (
    <div className="row two">
      <Field label="Geburtsjahr" hint="Für den Vergleich mit Altersnormen">
        <NumInput int min={1920} max={new Date().getFullYear()} placeholder="z. B. 1990" value={user.birthYear} onChange={(birthYear) => onChange({ ...user, birthYear })} />
      </Field>
      <Field label="Geschlecht" hint="Normen gibt es getrennt">
        <Seg value={(user.sex ?? "-") as "m" | "w" | "-"} options={[{ value: "-", label: "–" }, { value: "w", label: "weiblich" }, { value: "m", label: "männlich" }]}
          onChange={(v) => onChange({ ...user, sex: v === "-" ? null : v })} />
      </Field>
      {user.sex === "w" && (
        <Field label="Ordensnamen" hint="Weibliche Fassung: Queen, Huntress, Trobairitz, Dame, Conqueress, Arlecchina, Amazon">
          <Seg value={user.orderNames ?? "auto"} options={[{ value: "auto", label: "weiblich" }, { value: "base", label: "Grundform" }]} onChange={(orderNames) => onChange({ ...user, orderNames })} />
        </Field>
      )}
    </div>
  );
}

export function Setup({ state, update, replace, restartOnboarding }: { state: AppState; update: Update; replace: (s: AppState) => void; restartOnboarding: () => void }) {
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  return (
    <div className="stack">
      <Collapse title="Profil" meta={state.user.name || "ohne Namen"} defaultOpen>
        <Field label="Name"><input type="text" value={state.user.name} onChange={(e) => update((st) => ({ ...st, user: { ...st.user, name: e.target.value } }))} /></Field>
        <LevelFields user={state.user} onChange={(user) => update((st) => ({ ...st, user }))} withRange />
        <NormFields user={state.user} onChange={(user) => update((st) => ({ ...st, user }))} />
      </Collapse>
      <WeekCard state={state} update={update} today={isoDate(new Date())} />
      <Collapse title="Darstellung" meta={{ auto: "automatisch", light: "hell", dark: "dunkel" }[state.theme ?? "auto"]}>
        <Seg value={state.theme ?? "auto"} options={[{ value: "auto", label: "automatisch" }, { value: "light", label: "hell" }, { value: "dark", label: "dunkel" }]} onChange={(theme) => update((st) => ({ ...st, theme }))} />
        <p className="muted small">Hell ist draußen in der Sonne besser lesbar. Automatisch folgt der Einstellung des Handys.</p>
      </Collapse>
      <NarrativeSettings state={state} update={update} />
      <Collapse title="Können" meta={state.user.skills == null ? "kein Skillcheck" : (() => { const lv = starLevels(state); return `${STAR_DIMS.reduce((x, d) => x + lv[d], countsSword(state) ? swordStars(state.user.skills) : 0)} Sterne`; })()}>
        {state.user.skills == null
          ? <div className="stack"><p className="muted small">Noch kein Skillcheck: Alle Übungen und Bestien sind offen, auch Muscle-Ups und Pistol Squats.</p><button className="btn" onClick={() => update((st) => ({ ...st, user: { ...st.user, skills: [] } }))}>Skillcheck machen</button></div>
          : <StarView state={state} update={update} />}
      </Collapse>
      <RatioList state={state} update={update} />
      <PacketEditor state={state} update={update} />
      <Collapse title="Equipment-Profile" meta={`${state.equipment.length}`}>
        <EquipmentEditor list={state.equipment} onChange={(equipment) => update((st) => ({ ...st, equipment }))} />
      </Collapse>
      <Collapse title="Sichern und Wiederherstellen">
        <p className="muted small">Alle Daten liegen nur auf diesem Gerät, im Browser. Sichere regelmäßig, vor allem vor einem Gerätewechsel.</p>
        <div className="row wrap">
          <button className="btn" onClick={() => { exportState(state); update((st) => ({ ...st, lastBackup: new Date().toISOString().slice(0, 10) })); }}>Sichern (.json)</button>
          <button className="btn ghost" onClick={() => file.current?.click()}>Sicherung laden</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try { replace(parseState(await f.text())); setMsg("Sicherung geladen."); } catch { setMsg("Die Datei konnte nicht gelesen werden."); }
            e.target.value = ""; // dieselbe Datei noch einmal wählbar
          }} />
        </div>
        {msg && <div className="note">{msg}</div>}
        <AutoBackupFields state={state} update={update} />
      </Collapse>
      <Collapse title="Neu einrichten">
        <p className="muted small">Startet die Einrichtung erneut. Deine Daten bleiben erhalten, bis du sie überschreibst.</p>
        <button className="btn ghost" onClick={restartOnboarding}>Einrichtung öffnen</button>
      </Collapse>
      <p className="muted small center">Order {__APP_VERSION__}{__REPO_URL__ && <> · <a href={__REPO_URL__} target="_blank" rel="noreferrer">Quellcode</a></>}</p>
    </div>
  );
}

/** Automatische Sicherung: wie oft, und wenn der Browser es kann, in eine feste Datei */
function AutoBackupFields({ state, update }: { state: AppState; update: Update }) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  useEffect(() => { backupFile().then((h) => setFileName(h?.name ?? null)); }, []);
  const mode = state.autoBackup ?? "week";
  return (
    <div className="stack">
      <span className="field-label">Automatisch sichern</span>
      <Seg value={mode} options={[{ value: "off", label: "aus" }, { value: "week", label: "wöchentlich" }, { value: "session", label: "nach jeder Einheit" }]} onChange={(autoBackup) => update((st) => ({ ...st, autoBackup }))} />
      {canPickFile() ? (
        <div className="stack">
          {fileName
            ? <p className="muted small">Sicherungsdatei: <strong>{fileName}</strong>. Wird nach jeder abgeschlossenen Einheit überschrieben.</p>
            : <p className="muted small">Wähle einmal eine Datei, etwa in einem Cloud-Ordner. Die App überschreibt sie dann nach jeder abgeschlossenen Einheit, ganz ohne Downloads.</p>}
          <div className="row wrap">
            <button className="btn ghost small" onClick={async () => { const n = await chooseBackupFile(state); if (n) { setFileName(n); setInfo("Gesichert."); update((st) => ({ ...st, lastBackup: new Date().toISOString().slice(0, 10) })); } }}>{fileName ? "Andere Datei wählen" : "Datei wählen"}</button>
            {fileName && <button className="btn ghost small" onClick={async () => { await forgetBackupFile(); setFileName(null); }}>Datei vergessen</button>}
          </div>
        </div>
      ) : (
        <p className="muted small">Die Sicherung landet als <strong>{AUTO_FILE}</strong> im Download-Ordner. Überschreiben kann der Browser dort nicht, er hängt eine Nummer an. Zum Wiederherstellen die neueste Datei nehmen.</p>
      )}
      {info && <div className="note small">{info}</div>}
      <p className="muted small">Wiederherstellen nach dem Löschen der Browserdaten: Einrichtung › „Schon mal eingerichtet?“ › Sicherung laden, dann diese Datei wählen.</p>
    </div>
  );
}


