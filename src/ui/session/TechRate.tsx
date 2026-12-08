/* Technikabfrage (1.61): „Wie war deine Technik?“ unter Hieb- und Skill-Übungen. Wirkt ab der nächsten Einheit:
   unsauber → Regression, perfekt → Fortschritt vorschlagen (Lernweg: Skill der nächsten Stufe abhaken). */
import { lastTech, rateTech, TECH_LABEL } from "../../engine/technique";
import type { TechRating } from "../../types";
import type { SessionCtx } from "./ctx";

export function TechRate({ k, ctx, next, regress }: { k: string; ctx: SessionCtx; next?: { label: string; skill: string } | null; regress?: string }) {
  const now = ctx.state.tech?.[k];
  const today = now && now.date === ctx.date ? now.r : null;
  const before = lastTech(ctx.state, k, ctx.date);
  const tick = (skill: string) => ctx.update((st) => ({ ...st, user: { ...st.user, skills: [...new Set([...(st.user.skills ?? []), skill])] } }));
  const shown = today ?? before;
  return (
    <div className="stack tech">
      <div className="row wrap" role="radiogroup" aria-label="Wie war deine Technik?" style={{ gap: 6, alignItems: "center" }}>
        <span className="small muted">Technik:</span>
        {(["unsauber", "ordentlich", "perfekt"] as TechRating[]).map((r) => (
          <button key={r} role="radio" aria-checked={today === r} className={`mod-chip ${today === r ? "on" : ""}`} onClick={() => ctx.update((st) => rateTech(st, k, r, ctx.date))}>{TECH_LABEL[r]}</button>
        ))}
      </div>
      {shown === "perfekt" && (
        <div className="row between wrap small">
          <span className="muted">{today ? "Nächste Woche" : "Letztes Mal perfekt"}: {next ? `bereit für ${next.label}?` : "eine Stufe schwerer probieren."}</span>
          {next && !ctx.state.user.skills?.includes(next.skill) && <button className="btn small" onClick={() => tick(next.skill)}>Skill abhaken</button>}
        </div>
      )}
      {shown === "unsauber" && <div className="small muted">{today ? `Nächste Woche: ${regress ?? "etwas weniger, langsam und sauber."}` : "Diesmal etwas weniger, dafür langsam und sauber."}</div>}
    </div>
  );
}
