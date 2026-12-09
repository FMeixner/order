/* Für heute löschen (1.67): kleiner Mülleimer statt Text-Knopf, mit Rückfrage. Gilt nur für diese Einheit;
   zurück über „… Mehr“ › „Heutigen Trainingstag wiederherstellen“. */
import { useState, type ReactNode } from "react";

export const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" /><path d="M10 11v6M14 11v6" />
  </svg>
);

export function TrashBtn({ onClick, label = "Für heute löschen" }: { onClick: () => void; label?: string }) {
  return <button type="button" className="info-btn trash-btn" onClick={(e) => { e.stopPropagation(); onClick(); }} aria-label={label} title={label}><TrashIcon /></button>;
}

export function TrashAsk({ onYes, onNo, hint }: { onYes: () => void; onNo: () => void; hint?: ReactNode }) {
  return (
    <div className="trash-ask small" role="alertdialog" aria-label="Für heute löschen">
      <span>Sicher, dass du dieses Element aus dem heutigen Training löschen willst?</span>
      {hint && <span className="muted">{hint}</span>}
      <div className="row" style={{ gap: 8 }}>
        <button type="button" className="btn small danger" onClick={onYes}>Ja</button>
        <button type="button" className="btn ghost small" onClick={onNo}>Abbrechen</button>
      </div>
    </div>
  );
}

/** Knopf plus Rückfrage an derselben Stelle (für Karten ohne eigenen Kopf) */
export function useTrash(onYes: () => void, hint?: ReactNode) {
  const [ask, setAsk] = useState(false);
  return {
    ask,
    btn: <TrashBtn onClick={() => setAsk(true)} />,
    dialog: ask ? <TrashAsk onYes={() => { setAsk(false); onYes(); }} onNo={() => setAsk(false)} hint={hint} /> : null,
    open: () => setAsk(true),
  };
}
