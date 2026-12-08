/* Technikabfrage (1.61): „Wie war deine Technik?“ unter Hieb- und Skill-Übungen. Wirkt ab der nächsten Einheit:
   unsauber → Regression. Auto-Progression (1.62): Waffen-Lernweg — alle Hiebe zweimal in Folge perfekt, dann steigt die
   Stufe beim Abschließen von selbst. Skill-Schwerpunkt — die Stufe rückt über die Zahl vor, „unsauber“ hält sie fest. */
import { perfectRun, PERFECT_RUN, rateTech, TECH_LABEL } from "../../engine/technique";
import type { TechRating } from "../../types";
import type { SessionCtx } from "./ctx";

export function TechRate({ k, ctx, next, ready, regress }: { k: string; ctx: SessionCtx; next?: { label: string; skill: string } | null; ready?: boolean; regress?: string }) {
  const now = ctx.state.tech?.[k];
  const today = now && now.date === ctx.date ? now.r : null;
  const before = !today && now ? now.r : null;
  const run = perfectRun(ctx.state, k);
  const auto = ctx.state.user.skills != null;
  const tick = (skill: string) => ctx.update((st) => ({ ...st, user: { ...st.user, skills: [...new Set([...(st.user.skills ?? []), skill])] } }));
  const weapon = next !== undefined;
  const perfektText = () => {
    if (!weapon) return today ? "Sitzt sie und schaffst du das Ziel, kommt die nächste Stufe von selbst." : "Letztes Mal perfekt.";
    if (!next) return today ? "Letzte Stufe erreicht." : "Letztes Mal perfekt.";
    if (!today) return `Letztes Mal perfekt: noch einmal, dann zählt der Hieb für ${next.label}.`;
    if (run < PERFECT_RUN) return `Noch einmal perfekt, dann zählt der Hieb für ${next.label}.`;
    return ready ? `Alle Hiebe zweimal in Folge perfekt: mit dem Abschließen geht's auf ${next.label}.` : `Zweimal perfekt. ${next.label}, sobald alle Hiebe so sitzen.`;
  };
  return (
    <div className="stack tech">
      <div className="row wrap" role="radiogroup" aria-label="Wie war deine Technik?" style={{ gap: 6, alignItems: "center" }}>
        <span className="small muted">Technik:</span>
        {(["unsauber", "ordentlich", "perfekt"] as TechRating[]).map((r) => (
          <button key={r} role="radio" aria-checked={today === r} className={`mod-chip ${today === r ? "on" : ""}`} onClick={() => ctx.update((st) => rateTech(st, k, r, ctx.date))}>{TECH_LABEL[r]}</button>
        ))}
      </div>
      {(today ?? before) === "perfekt" && (
        <div className="row between wrap small">
          <span className="muted">{perfektText()}</span>
          {next && !auto && !ctx.state.user.skills?.includes(next.skill) && <button className="btn small" onClick={() => tick(next.skill)}>Skill abhaken</button>}
        </div>
      )}
      {(today ?? before) === "unsauber" && <div className="small muted">{today ? `Nächstes Mal: ${regress ?? "etwas weniger, langsam und sauber."}${weapon ? "" : " Die Stufe bleibt, bis sie sauber sitzt."}` : "Diesmal etwas weniger, dafür langsam und sauber."}</div>}
    </div>
  );
}
