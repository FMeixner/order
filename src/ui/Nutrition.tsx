/* Ernährungstipps (1.52): Liste fürs Phasenblatt (Ordensebene) und die aufklappbare Karte unter der Einheit.
   Seit 1.57 zeigt die Tageskarte nur die Tagesebene, die Ordensebene steht allein im Phasenblatt. */

export function NutritionList({ tips }: { tips: { title: string; lines: string[] } }) {
  return (
    <div className="stack small" style={{ marginTop: 8 }}>
      <b>{tips.title}</b>
      <ul className="tight">{tips.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
    </div>
  );
}

