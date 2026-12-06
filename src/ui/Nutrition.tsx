/* Ernährungstipps (1.52): Liste fürs Phasenblatt (Ordensebene) und die aufklappbare Karte unter der Einheit.
   Seit 1.57 zeigt die Tageskarte nur die Tagesebene, die Ordensebene steht allein im Phasenblatt. */
import { dayKind, dayTips, orderTips } from "../engine/nutrition";
import { bodyweightOf } from "../engine/progression";
import type { AppState, Focus, Kcal, Role } from "../types";
import { Collapse } from "./common";

export function NutritionList({ tips }: { tips: { title: string; lines: string[] } }) {
  return (
    <div className="stack small" style={{ marginTop: 8 }}>
      <b>{tips.title}</b>
      <ul className="tight">{tips.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
    </div>
  );
}

/** Heute (1.57): nur die Tagesebene, im Köpfchen der Ansatz (z. B. „Cut“); die Ordensebene steht im Phasenblatt */
export function NutritionCard({ state, focus, role, kcal, minutes }: { state: AppState; focus: Focus; role: Role | null; kcal: Kcal; minutes: number }) {
  const kg = bodyweightOf(state);
  const day = dayTips(dayKind(role), kcal, kg, minutes);
  const approach = orderTips(focus, kcal, kg).title.split(": ")[1] ?? "";
  return (
    <Collapse title="Ernährung heute" meta={`${day.title} · ${approach}`}>
      <ul className="tight small">{day.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
    </Collapse>
  );
}
