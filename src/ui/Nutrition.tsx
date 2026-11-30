/* Ernährungstipps (1.52): Liste fürs Phasenblatt und die aufklappbare Karte unter der Einheit */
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

/** Heute: Tagesebene oben, darunter einklappbar die Ordensebene */
export function NutritionCard({ state, focus, role, kcal, minutes }: { state: AppState; focus: Focus; role: Role | null; kcal: Kcal; minutes: number }) {
  const kg = bodyweightOf(state);
  const day = dayTips(dayKind(role), kcal, kg, minutes);
  const order = orderTips(focus, kcal, kg);
  return (
    <Collapse title="Ernährung heute" meta={`${day.title} · ${order.title.split(": ")[1] ?? ""}`}>
      <ul className="tight small">{day.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
      <details className="small" style={{ marginTop: 8 }}>
        <summary>{order.title}</summary>
        <ul className="tight">{order.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
      </details>
    </Collapse>
  );
}
