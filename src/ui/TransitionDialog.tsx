import { addDays, fmtDate, focusName } from "../engine/plan";
import type { TransitionDecision, TransitionInfo } from "../engine/transition";
import { Modal } from "./common";

const previousName = (info: TransitionInfo) => focusName(info.previous.focusId);
const nextName = (info: TransitionInfo) => focusName(info.next.focusId);

/** App-weiter Übergangsdialog. Schließen ist möglich, ersetzt aber keine der beiden ausdrücklichen Entscheidungen. */
export function TransitionDialog({ info, onClose, onDecision }: { info: TransitionInfo; onClose: () => void; onDecision: (decision: TransitionDecision) => void }) {
  const oldName = previousName(info);
  const newName = nextName(info);
  return (
    <Modal title="Ordenswechsel" onClose={onClose}>
      <div className="stack transition-dialog">
        <p><strong>{oldName}</strong> endet am {fmtDate(info.previous.end)}, <strong>{newName}</strong> beginnt am {fmtDate(info.next.start)}. In der letzten Woche von {oldName} sind noch {info.openRoles.length} {info.openRoles.length === 1 ? "Einheit" : "Einheiten"} offen.</p>
        {info.earlyDone > 0 && <p className="muted small">Im neuen Orden sind bereits {info.earlyDone} {info.earlyDone === 1 ? "Einheit" : "Einheiten"} erledigt. Eine Verlängerung löscht oder verschiebt diese Logeinträge nicht.</p>}
        <div className="stack transition-choice">
          <button className="btn primary" onClick={() => onDecision("start")}>{newName} planmäßig starten</button>
          <p className="muted small">Der neue Orden beginnt am geplanten Datum. Offene Einheiten der alten Phase bleiben unverändert offen und werden in der Auswertung als entfallen geführt.</p>
        </div>
        <div className="stack transition-choice">
          <button className="btn" onClick={() => onDecision("extend")}>{oldName} um eine Woche verlängern</button>
          <p className="muted small">{oldName} läuft dann bis {fmtDate(addDays(info.previous.end, 7))}, {newName} beginnt am {fmtDate(addDays(info.next.start, 7))}. Alle folgenden Phasen rücken mit; Sessions bleiben unverändert.</p>
        </div>
        <p className="muted small">Ohne Entscheidung bleibt der Übergang offen. Die App markiert nichts still als erledigt oder ausgefallen.</p>
      </div>
    </Modal>
  );
}

/** Kompakter Heute-Zustand, nachdem der Dialog ohne Entscheidung geschlossen wurde. */
export function TransitionNotice({ info, onOpen }: { info: TransitionInfo; onOpen: () => void }) {
  return (
    <div className="stack">
      <div className="card stack transition-notice">
        <h2>Ordenswechsel offen</h2>
        <p className="muted">{previousName(info)} und {nextName(info)}: In der letzten Woche von {previousName(info)} sind noch {info.openRoles.length} {info.openRoles.length === 1 ? "Einheit" : "Einheiten"} offen. Erst die ausdrückliche Entscheidung legt den Übergang fest.</p>
        <button className="btn primary" onClick={onOpen}>Entscheidung öffnen</button>
      </div>
    </div>
  );
}
