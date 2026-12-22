/* Ordensstart-Interview (1.51, Friedrich): einmal je Phase, bevor es losgeht. Seit 1.99 nur noch eine Frage:
   Seiten ausgleichen — je Einheit und Körperhälfte eine Nebenübung einseitig (Hauptübungen bleiben beidseitig). */
import { useState } from "react";
import { FOCUS_BY_ID } from "../data";
import { blockFocus, focusName } from "../engine/plan";
import { ORDER_CLASS_LABEL, type AppState, type PlanBlock } from "../types";
import { Seg } from "./common";

type Update = (fn: (s: AppState) => AppState) => void;

export function Interview({ block, update }: { state: AppState; block: PlanBlock; update: Update }) {
  const f = blockFocus(block)!;
  const cls = f.class ?? FOCUS_BY_ID[f.id]?.class;
  const [uni, setUni] = useState(!!block.unilateral);
  const finish = () => update((st) => ({
    ...st,
    plan: st.plan.map((b) => b.id !== block.id ? b : { ...b, interviewed: true, unilateral: uni || undefined, zone2: undefined }),
  }));
  return (
    <section className="card">
      <div className="block-label amber">Ordensstart</div>
      <div className="stack">
        <p>
          <b>{focusName(f.id)}</b> trainiert auf <b>{cls ? ORDER_CLASS_LABEL[cls.primary] : "sein Ziel"}</b>
          {cls?.secondary ? <> und bedient nebenbei <b>{ORDER_CLASS_LABEL[cls.secondary]}</b></> : null}. Alles andere hält der Sockel von selbst.
        </p>
          <p><b>Seiten ausgleichen?</b> Je Einheit wird eine Nebenübung für Oberkörper und eine für Beine einseitig, etwa Rudern mit einer Hand statt mit zwei. Die Hauptübungen bleiben beidseitig.</p>
          <p className="muted small">Sinnvoll, wenn eine Seite spürbar schwächer ist. Fang mit der schwächeren Seite an, die stärkere macht nicht mehr Wiederholungen. Einseitiges Training baut Kraft ähnlich gut auf wie beidseitiges (Speirs et al., 2016); ob kleine Seitenunterschiede die Leistung bremsen, ist allerdings nicht klar belegt (Bishop et al., 2018).</p>
          <Seg value={uni ? "ja" : "nein"} options={[{ value: "nein", label: "Nein" }, { value: "ja", label: "Ja, Seiten ausgleichen" }]} onChange={(v) => setUni(v === "ja")} />
          <div className="row">
            <button className="btn primary" onClick={finish}>Los geht's</button>
          </div>
          <span className="muted small">Das lässt sich später im Plan bei der Phase ändern.</span>
      </div>
    </section>
  );
}
