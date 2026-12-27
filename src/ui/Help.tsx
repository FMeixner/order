/* How-to & FAQ (1.52: nach Fragen gegliedert, auch im Almanach), erreichbar über das ? oben rechts. Seit 1.34 mit Suche: Abschnitte sind aufklappbar (alle zu),
   die Suche filtert nach Überschrift und Text, öffnet die Treffer und markiert sie (CSS Custom Highlight API). */
import { useEffect, useRef, useState, type ReactNode } from "react";
import REFS from "../../data/modules/references.json";

function Sec({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="help-sec" data-sec={title}>
      <summary><h3>{title}</h3></summary>
      <div className="help-sec-body">{children}</div>
    </details>
  );
}

export function Help() {
  const [q, setQ] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  // Suche: Abschnitte filtern, Treffer öffnen und markieren. Läuft direkt am DOM (open/hidden), React rendert nur den Text.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const needle = q.trim().toLowerCase();
    const secs = [...el.querySelectorAll<HTMLDetailsElement>("details[data-sec]")];
    const hl = (globalThis as { CSS?: { highlights?: Map<string, unknown> } }).CSS?.highlights;
    hl?.delete("help-hit");
    let n = 0;
    const ranges: Range[] = [];
    for (const s of secs) {
      const hit = !!needle && (s.textContent ?? "").toLowerCase().includes(needle);
      s.hidden = !!needle && !hit;
      s.open = hit;
      if (!hit) continue;
      n++;
      const walk = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
      for (let t = walk.nextNode(); t; t = walk.nextNode()) {
        const txt = (t.textContent ?? "").toLowerCase();
        for (let i = txt.indexOf(needle); i >= 0; i = txt.indexOf(needle, i + needle.length)) {
          const r = document.createRange();
          r.setStart(t, i); r.setEnd(t, i + needle.length);
          ranges.push(r);
        }
      }
    }
    for (const h of el.querySelectorAll<HTMLElement>("h2.help-cat")) h.hidden = !!needle;
    const H = (globalThis as { Highlight?: new (...r: Range[]) => unknown }).Highlight;
    if (hl && H && ranges.length) hl.set("help-hit", new H(...ranges));
    if (count.current) count.current.textContent = needle ? (n ? `${n} ${n === 1 ? "Frage" : "Fragen"}` : "nichts gefunden") : "";
    return () => { hl?.delete("help-hit"); };
  }, [q]);
  return (
    <div className="stack help-body" ref={root}>
      <div className="help-search">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Frage suchen: Bestie, Weste, Kurz, essen …" aria-label="How-to durchsuchen" />
        <span className="muted small" ref={count} aria-live="polite" />
      </div>
      <h2 className="help-cat">Loslegen</h2>
      <Sec title="Wie ist die App aufgebaut?">
      <ul>
        <li>Oben im Fenster durchsucht das Suchfeld die ganze Anleitung; Treffer klappen auf und sind markiert.</li>
        <li><strong>Heute</strong> zeigt die Einheit des Tages. Oben wählst du den Trainingstag der Woche: schmale Knöpfe mit dem Wochentag (✓ erledigt, × fällt aus). Darunter steht der Fokus der Einheit, der Ort und was du an Ausrüstung brauchst (Körpergewicht und Strecke nicht genannt). Übungen, Bestien und Messpunkte starten zugeklappt als Zeile mit der Dosis; antippen öffnet die Karte, und was erledigt ist, klappt wieder ein. Mit ‹ › neben der Wochenzahl blätterst du: künftige Wochen als Vorschau, vergangene zum Nachtragen. Tage mit Schwert nennen „Schwert“ in der Ausrüstung. Die Vorschau zeigt den Schwertblock auch, wenn das Profil des Tages kein Schwert hat, darunter den Ersatz (meist der Mobility-Flow für Hüfte und Schulter). So siehst du, welchen Tag du auf zuhause legen solltest.</li>
        <li><strong>Jahr</strong> (früher „Plan“): oben die Draufsicht — „Bisher im Jahr“ und der Zeitstrahl, ohne Scrollen auf die Breite gepasst. „Jahr“ zeigt das ganze Trainingsjahr mit dem, was hinter dir liegt (blasser, aber farbig), „Ab heute“ zwei Wochen zurück bis ein halbes Jahr voraus. Drei Bahnen: Last je Woche (grün niedrig, gelb mittel, rot hoch, schraffiert Dauerlast), Fokus (Ziel und Kalorien) und Orden; Testwochen sind die gelben Kerben, der Strich mit Datum ist heute. Unter dem Zeitstrahl steht die <strong>Jahresbilanz</strong>: wie viele Wochen jeder Fokus im Jahr hat, hinter dir (voll) und vor dir (blass); im Defizit oder auf Reisen auch, wie viel Masse, Kraft oder Explosives das Jahr schon hatte und was als Nächstes kommt. Einen Fokus antippen öffnet darunter die Details mit seinen Orden und Abschnitten; ein Orden dort springt zu seiner Karte. Einen Orden im Bild antippen öffnet ihn. Darunter das Jahresnetz (nur Anzeige), dann der Stapel, nach Fokus gruppiert: − / + ändert die Länge wochenweise, der Stift öffnet das Phasenblatt, das Testwochen-Symbol am Orden zeigt die Cups. Weit Voraus liegt hinter „Später“, abgeschlossene Orden hinter „Abgeschlossen“. „Jahr planen“ führt durch den Assistenten. Symbole: ▲ Hinweis, ⦸ passt nicht, Schloss = von Hand gesetzt, ↑ = ↓ Überschuss, Erhaltung, Defizit, ● ◐ ○ trägt das Ziel des Fokus ganz, teilweise, nicht. Text steht im Tooltip und im Phasenblatt.</li>
        <li><strong>Almanach</strong>: Orden (wählbare Programme, darunter die auf Halde: gerade nicht wählbar, Einheiten daraus bleiben im Verlauf), Bestien (mit Bestzeiten, zum freien Jagen), Übungen (Arbeitsgewicht, 1RM, Verlauf) und das Log.</li>
        <li>Jahr planen (Assistent): 1 Ziel — die Form des Jahres und die Hausorden (aus diesen schlägt die App vor). Die Form ziehst oder tippst du ins Netz, fein geht es mit − / + je Achse; was deutlich über dem Mittel liegt, wird Ziel (höchstens drei, das größte zuerst), eine gleichmäßige Form heißt Allround. Darunter lässt sich Elan dazuschalten (seit 1.77): Orden mit gemischten Trainingsarten, neuen Bewegungen zum Lernen und Ausdauer rücken vor, harte Einheiten zählen mit – das, was Kopf und Stimmung am meisten hilft (Noetel et al., 2024). Ein niedriger WHO-5 schlägt solche Orden vor. Gestrichelt zeigt das Netz, was der Plan daraus macht. 2 Fokus — deine Lebensabschnitte, darüber die Fokusse; jeder Fokus lässt sich antippen und tauschen. 3 Orden — je Fokus die Orden mit Zielbindung, antippen zeigt Alternativen; dazu die Kalorien je Fokus. Was du von Hand wählst, wird gepinnt und bleibt beim nächsten Planen stehen. Fällige Bereiche (rote Uhren, Lücken) steuern still mit; zu sehen sind sie im Stand. Laufende Fokusse und Vergangenes bleiben unberührt. In der letzten Woche jedes Ordens schlägt dir die Heute-Ansicht genau diesen Weg vor: „Nach Schwachstellen planen“ öffnet den Assistenten mit den Defiziten (seit 1.57).</li>
        <li><strong>Idee notieren</strong> (im Plan neben „+ Phase anhängen“): Lust auf etwas Neues? Schreib es auf, statt den laufenden Orden umzuwerfen. Die Ideen warten unter „Ideen für später“ (abhaken, löschen) und melden sich in „Jahr planen“ — dann ist der Moment, sie einzuplanen. Laufende Phasen bleiben trotzdem jederzeit änderbar, ohne Rückfrage.</li>
        <li><strong>Orden wechseln</strong> (seit 1.99): Jahr › laufende Phase › „Orden wechseln“. Ab nächster Woche oder sofort; Erledigtes bleibt stehen. Der neue Orden ordnet sich in den laufenden Fokus ein, oder der Fokus wandert mit, wenn er ein anderes Ziel hat. Wochenzahl und folgende Orden rechnet die App neu und zeigt dir vorher, was sich ändert. Vergangenes und von Hand gesetzte Orden bleiben.</li>
        <li>Eine Phase behält den Stand ihres Ordens ab ihrem Start. Ändert sich ein Orden durch ein Update, steht im Plan „Neue Fassung verfügbar“; erst mit „Übernehmen“ gilt sie für die laufende Phase.</li>
        <li><strong>Anlaufwoche</strong>: Beginnt ein Orden mitten in der Woche, zählt die Woche trotzdem als volle Woche 1 — angezeigt und verbucht werden nur die Einheiten ab dem Beginntag. Der Orden endet wie geplant; ein früheres Ende spiegelt das am Schluss genauso.</li>
        <li><strong>Setup</strong>: Profil, Equipment, Können, Sicherung. Widerstandsbänder sind im Equipment ein eigenes Häkchen wie Ringe oder Kabelzug (seit 1.48): Ohne Häkchen schlägt die App an diesem Ort keine Bandübungen und keine Band-Bestien vor, sondern den Ersatz (etwa Kurzhantel-Curl statt Band Curl).</li>
      </ul>

      </Sec>
      <Sec title="Orden vorplanen">
        <ul><li>Kurz vor einem Ordenswechsel kannst du in <strong>Setup › Deine Woche</strong> zwischen dem aktuellen und dem unmittelbar nächsten Orden wählen. Orte, Tage und Rollen der Vorplanung gelten nur für diese Phase; beim ersten Eingriff kopiert die App den aktuell wirksamen Wochenplan als Momentaufnahme. „Wie allgemeiner Wochenplan“ hebt die phasenspezifische Einstellung wieder auf. Feste Tagesanpassungen (etwa „immer kurz“) bleiben allgemein.</li></ul>
      </Sec>
      <Sec title="Wenn am Ordensende etwas offen ist">
        <ul><li>Beginnt der neue Orden und sind in der letzten Woche des alten noch Einheiten weder erledigt noch ausdrücklich ausgefallen, fragt die App nach: planmäßig starten oder um eine Woche verlängern. Beim Start bleiben offene Einheiten offen und zählen in der Auswertung als entfallen. Bei der Verlängerung rücken das alte Ende und alle folgenden Phasen um sieben Tage; vorhandene Logeinträge werden weder gelöscht noch umdatiert. Ohne Entscheidung bleibt der Übergang auf Heute als offene Karte stehen.</li></ul>
      </Sec>
      <Sec title="Wie trage ich eine Übung ein?">
      <ul>
        <li>Die Vorgabe ist konkret, etwa „3 × 13 · 25 kg“. Gewicht einmal pro Übung eintragen (oder den Vorschlag lassen), nach jedem Satz den Kreis antippen: Das heißt „Ziel geschafft“, die Pause startet. Nur bei AMRAP trägst du die Zahl ein.</li>
        <li><strong>Nach einer Pause</strong> an einer Übung schlägt die App weniger Gewicht vor: ab 21 Tagen 5 %, ab 35 Tagen 10 %. Danach steigert sie ab deinem neuen Stand normal. Übungen im A/B-Wechsel (alle 14 Tage) sind nie betroffen. Kraft hält bei Trainierten etwa drei Wochen ohne Training (Bosquet et al., 2013; McMaster et al., 2013); für einzelne Übungen im Zwei-Wochen-Rhythmus gibt es keine eigenen Studien.</li>
        <li>Antippen der Vorgabe zeigt die Details: den Bereich dahinter (oben angekommen steigt das Gewicht), was du zuletzt geschafft hast und was als Nächstes kommt.</li>
        <li>Nach dem letzten Satz kurz Feedback geben:
          <strong> Zu schwer</strong> = Ziel verfehlt (die App fragt, wie viele im letzten Satz gingen), <strong>Schwer</strong> = gerade so geschafft, <strong>OK</strong> = letzte Runde mit einer Wiederholung Reserve geschafft,
          <strong> Leicht</strong> = 3 oder mehr, <strong>Sehr leicht</strong> = deutlich zu leicht (die App fragt, wie viele je Satz gingen).</li>
        <li>Fehlen 2 oder mehr Wiederholungen zum unteren Ende des Bereichs, geht das Gewicht eine Stufe runter.</li>
        <li>Am Ende „Einheit abschließen“. Erst dann rechnet die App die Vorschläge für das nächste Mal.</li>
        <li>Aufwärmsatz: hängt von der Last und dem Risiko ab, nicht von den Wiederholungen. Langhantel ab 50 kg ein Satz, ab 80 kg zwei; Maschine ab 80 kg ein Satz; Kurzhantel oder Kettlebell ab 24 kg je Hantel ein Satz. Kabel, Körpergewicht und schwungvolle Übungen wie Swings brauchen keinen, dafür reicht das allgemeine Warm-up. Je Körperhälfte bekommt nur die erste so schwere Übung des Tages einen, erkennbar am gestrichelten Kreis „0“ vor den Sätzen. Dosis: 8 Wiederholungen mit der Hälfte des Arbeitsgewichts, bei zwei Sätzen 50 % × 5 und 75 % × 3. Abhaken wie einen Satz, danach 30 s bis zum ersten Arbeitssatz.</li>
      </ul>

      </Sec>
      <Sec title="Wie funktionieren die Timer?">
      <ul>
        <li>Zeitübungen starten mit 4 Sekunden Vorlauf, die letzten 5 Sekunden piepen. Der Ton braucht einmal einen Fingertipp auf die Seite.</li>
        <li>Übungen für links und rechts: Nach Ablauf der linken Seite startet die rechte von selbst, wieder mit 4 Sekunden Vorlauf.</li>
      </ul>

      </Sec>
      <Sec title="Wie lange soll ich pausieren?">
      <ul>
        <li>Die App kürzt die Pausen aus den Orden um 15 s: schwere Grundübungen nie unter 2 Minuten, alles andere nie unter 60 s. Für Muskelaufbau macht das kaum einen Unterschied, solange die Pause über etwa 60–90 s liegt (Singer et al., 2024); für Maximalkraft sind längere Pausen besser, deshalb die Untergrenze (Grgic et al., 2018). Kontrastpaare behalten ihre 3 Minuten.</li>
              <li>Nach dem letzten Satz einer Übung läuft kein Timer, du gehst direkt zur nächsten.</li>
      </ul>

      </Sec>
      <Sec title="Wie richte ich Orte und Ausrüstung ein?">
      <ul>
        <li>Ein Ort ist ein Name plus das, was dort steht. Eine Kategorie gibt es nicht: Die App nimmt die Übung des Ordens, wenn das Equipment reicht, sonst die nächste Variante aus dem Orden, und erst dann einen Ersatz aus der Bibliothek.</li>
        <li>„Laufen möglich“, „Sprints möglich“ und „Springseil“ sagen, was an diesem Ort geht (Vorgabe: Laufen ja, Sprints nein, Springseil ja). Sie steuern die Bestien: Fehlt die Strecke, das Rudergerät oder das Rad, werden nur die betroffenen Cardio-Elemente umgerechnet — Details unter Bestien. Ohne Springseil hat jede Seilübung einen festen Ersatz: Seilsprints → High Knees auf der Stelle, Seilspringen → Pogo Hops (leise: Mountain Climber), „Sprint oder Seilspringen“ → Sprints, „Burpees oder Seilspringen“ → Burpees; in Bestien werden Single Unders zu Pogo Hops (mutiert).</li>
        <li><strong>Weste im Superset</strong>: Trägt eine Übung des Supersets die Weste, bekommt die andere dieselbe, wenn sie Zusatzlast verträgt (Wiederholungen dann ab 6, immer noch Muskelaufbau). Geht das nicht, laufen beide nacheinander – nie an- und ausziehen mitten im Superset.</li>
        <li><strong>Sichere, rutschfeste Wendestrecke</strong> ist seit 1.83 eine eigene, standardmäßig ausgeschaltete Bestätigung. Nur damit darf der auslaufende Kensei-Speed-Schwerpunkt 5-10-5 oder den 2-4-2-Shuttle anbieten. Ohne sie bleibt eine Erklärkarte statt einer riskanten Notlösung; die Bestienlogik bleibt unverändert.</li>
        <li><strong>Multipresse</strong> ist ein eigenes Gerät im Profil (z. B. Hochschule mit Multipresse und Kurzhanteln, aber ohne andere Maschinen). Ohne Angabe gilt sie dort als vorhanden, wo Maschinen stehen.</li>
        <li>Fehlen Weste oder Scheiben, läuft die Übung ohne Zusatzlast, außer der Orden sieht dafür eine eigene Fassung vor (etwa Klimmzüge bis kurz vor Schluss statt schwerer Fünfer).</li>
      </ul>

      </Sec>
      <h2 className="help-cat">Steigern und Übungen</h2>
      <Sec title="Wie steigert die App Gewicht und Wiederholungen?">
      <ul>
        <li>Bei einem Bereich wie 8–10 arbeitest du dich erst in den Wiederholungen hoch. Schaffst du in allen Sätzen 10, kommt die nächste Gewichtsstufe, die es in deinem Profil gibt.</li>
        <li>„OK“ und „Leicht“ bringen je eine Stufe mehr, „Sehr leicht“ zwei. „Schwer“ hält das Gewicht. Zweimal hintereinander „Schwer“ nimmt 5 % weg.</li>
        <li>Große Sprünge zwischen deinen Hanteln (etwa 10 auf 12 kg): Es gibt keine feste Obergrenze. Die Wiederholungen steigen, bis du mit dem nächsten Gewicht auf einer Mindestzahl landen würdest (geschätzt nach Epley), dann springt die App: <strong>Kraftbereich</strong> (Bereich ab 6 oder weniger) mindestens 4, <strong>Muskelaufbau</strong> mindestens 6, <strong>kleine Muskeln</strong> (Arme, Waden, Rumpf, Nacken, Seitheben, Reverse Fly) mindestens 8. Der Hinweis steht bei der Übung.</li>
        <li><strong>Tipp Seitheben:</strong> Bei leichten Kurzhanteln in 4-kg-Schritten sind das +50 % — dann steigen die Wiederholungen bis etwa 27, bevor die App springt. Für Muskelaufbau ist das in Ordnung, solange die Sätze nah ans Versagen gehen (Schoenfeld et al., 2017). Stört es dich, tausch die Übung (⇄) gegen Seitheben am Kabelzug: feinere Stufen, kleinere Sprünge.</li>
        <li>Anderer Ort: Gleiche Übung, gleiche Daten. Gibt es das Gewicht dort nicht, rechnet die App auf die Stufen des Profils um — aber nie über die Bereichsobergrenze hinaus (höchstens die Lücken-Obergrenze von 15, bei 15–20er-Bereichen 20 Wiederholungen). Passt keine Stufe in den Bereich, nimmt sie lieber die nächstschwerere Stufe und setzt die Wiederholungen etwas unter den Bereich, als leichteres Gewicht mit aufgeblähten Zahlen. Hat der Ort gar nichts Schwereres (etwa eine einzelne Kettlebell), bleiben die Wiederholungen höher, begrenzt auf 30. Nach der letzten harten Einheit bleibt es vorsichtig bei der leichteren Stufe.</li>
        <li>Ohne Gewicht steigen Übungen über Wiederholungen oder über eine schwerere Variante (Stufe 1, 2, 3). Gezählt wird vom Geschafften: 2 × 20 bei Ziel 15 ergibt als nächstes Ziel 21.</li>
        <li>Zusatzlast (seit 1.52): Sobald du mit deiner Weste (Gewicht aus Setup › Equipment) auf der Mindestzahl der Übung landen würdest, kommt dieselbe Übung mit Weste, gerechnet aus deinem Körpergewicht. Danach geht es weiter wie bei Hanteln: erst Wiederholungen, dann Gewicht. Ohne eingetragenes Körpergewicht gilt die alte Grenze (Oberkörper 20, Rumpf und Beine 25, Nacken und Waden 30). Klimmzüge, Dips und andere Übungen, die der Orden von Anfang an schwer will, laufen gleich mit Zusatzlast.</li>
        <li><strong>Weste im Superset:</strong> Beide Übungen entscheiden gemeinsam — die Weste kommt für beide, sobald jede mit ihr auf ihrer Mindestzahl landet, sonst für keine. So musst du sie mitten im Superset nicht an- und ausziehen. Gehaltene Last (Scheibe vor der Brust) und selbst gebaute Supersets trennen nichts.</li>
        <li><strong>AMRAP zum Einmessen</strong> (Orden mit linearer Steigerung, etwa Slayer): Beim ersten Mal so viele wie sauber gehen; danach gilt eine feste Zahl, der schwächste Satz von damals, und es geht weiter wie gewohnt (OK +1, Sehr leicht +2, Schwer hält). AMRAP bleibt AMRAP, wo es als Werkzeug zum Muskelversagen gedacht ist.</li>
        <li><strong>Nach einer Pause</strong> an einer Übung: ab 21 Tagen 5 % leichter, ab 35 Tagen 10 %. Übungen im A/B-Wechsel sind nie betroffen. Kraft hält bei Trainierten etwa drei Wochen (Bosquet et al., 2013; McMaster et al., 2013).</li>
        <li>In der ersten Woche wählst du die Startgewichte selbst: so, dass am Ende noch 2–3 Wiederholungen gegangen wären.</li>
      </ul>

      </Sec>
      <Sec title="Zählen Körpergewichtsübungen als echtes Krafttraining?">
      <ul>
        <li>Liegestütz, Klimmzug oder Pistol Squat sind vollwertiges Krafttraining, wenn die Sätze nah ans Muskelversagen gehen. Für Einsteiger reichen wenige Wiederholungen, für Geübte sind 20–30 fordernd. Liegestütze in Stufen brachten in Studien ähnliche Kraftzuwächse wie Bankdrücken (Calatayud et al., 2015; Kotarsky et al., 2018), bei vergleichbarer Belastung auch ähnliches Muskelwachstum (Kikuchi &amp; Nakazato, 2017). Bei leichter Last entscheidet die Nähe zum Versagen (Refalo et al., 2023).</li>
        <li>Orden mit Kondition oder Reise setzen deshalb auf Stufen mit Körpergewicht: ohne Aufbau, überall gleich. Orden für maximalen Muskelaufbau und Maximalkraft bleiben beim Eisen.</li>
        <li>Stufen steigen, wenn alle Sätze zweimal am oberen Ende liegen, zum Beispiel Liegestütz → Deficit → Archer.</li>
      </ul>

      </Sec>
      <Sec title="Wie tausche ich eine Übung?">
      <ul>
        <li>Passt dir eine Übung nicht (Gerät besetzt, zwickt, keine Lust): auf <strong>⇄</strong> neben dem Namen tippen und eine Alternative mit ähnlichem Bewegungsmuster wählen.</li>
        <li>Der Tausch gilt für diese Stelle, getrennt je Ort, und bleibt bei Updates erhalten. Die neue Übung bekommt ihre eigenen Gewichte.</li>
        <li>Zurücktauschen: wieder auf ⇄. Der Tausch gilt nur in diesem Orden, er wandert nicht in andere mit.</li>
        <li><strong>Supersets selbst bauen</strong> (seit 1.59): Stift ✎ neben „Training“ antippen, dann „Mit nächster als Superset“ oder „… lösen“. „Nächste“ ist die Übung, die gerade darunter steht. An den Griffen ⠿, die nur hier erscheinen, ziehst du Übungen um (nur für heute). Supersets gelten dauerhaft für diesen Tag im Orden; „Ordensfassung“ setzt sie zurück.</li>
        <li><strong>TRX und Ringe</strong> erlauben dieselben Übungen (Rudern, Plank Jack). Nur fürs freie Hängen und Stützen (German Hang, Ring Dip, Muscle-Up) braucht es hoch hängende Ringe oder die Stange. Beides stellst du je Ort unter Setup › Equipment ein.</li>
      </ul>
      </Sec>

      <Sec title="Wie schütze ich die Leiste (Hernienrisiko)?">
      <ul>
        <li><strong>Atmen statt pressen.</strong> Bei Wiederholungen durch die Anstrengung ausatmen. Kurz anspannen (Bracing) ist bei schweren Sätzen in Ordnung, langes Luftanhalten nicht: Pressatmung treibt den Druck im Bauchraum deutlich hoch (Blazek et al., 2019).</li>
        <li><strong>Lieber Wiederholungen als Maximalversuche.</strong> 8–15 Wiederholungen mit 1–3 im Tank belasten den Bauchraum weniger als Einzelwiederholungen am Limit.</li>
        <li><strong>Tauschen, was in die Leiste zieht</strong>, zum Beispiel Side Hyperextension, Copenhagen Plank, tiefe Ausfallschritte unter Last oder schweres Sumo-Kreuzheben. Über ⇄: etwa TRX Plank Jack statt Side Hyperextension.</li>
        <li><strong>Warnzeichen:</strong> Ziehen, Druck oder eine Vorwölbung in der Leiste, besonders beim Husten oder Pressen. Dann den Satz beenden und ärztlich abklären lassen.</li>
        <li><strong>Notfall:</strong> plötzlich starke Schmerzen und eine Vorwölbung, die sich nicht zurückdrücken lässt, eventuell mit Übelkeit – sofort in die Notaufnahme.</li>
        <li>Ein Gürtel erhöht den Druck im Bauch, er schützt die Leiste nicht.</li>
        <li>Ehrlich gesagt: Direkte Studien zur Hernienvorbeugung im Krafttraining gibt es kaum. Das hier ist eine vorsichtige Ableitung und ersetzt keine ärztliche Einschätzung.</li>
      </ul>
      </Sec>

      <Sec title="Wie notiere ich etwas zu einer Übung?">
      <ul>
        <li>Für Einstellungen, die du beim nächsten Mal wieder brauchst („Sitz 4“, „Defizit −3“, „Rolle auf Loch 6“): auf <strong>✎</strong> neben dem Namen tippen, eine Zeile schreiben, Enter. Ein leeres Feld löscht die Notiz.</li>
        <li>Die Notiz steht als graue Zeile unter dem Namen und gilt je Übung und Ort — die Beinpresse im Studio hat eine andere als die im Labor —, über alle Orden und Wochen. Tauschst du die Übung, gilt die Notiz der neuen.</li>
      </ul>

      </Sec>
      <Sec title="Was steckt im Warm-up und Cool-down?">
      <ul>
        <li><strong>Seit 1.60 schlank und passend zum Tag</strong>, nach der Regel „never train on dysfunction“: Aufwärmsätze vor der ersten schweren Übung und die Iso-Übung vor dem großen Lift gibt es ohnehin, das Warm-up doppelt sie nicht. Es macht in 3–4 Übungen frei, was die Übungen des Tages brauchen: Kniebeuge → Sprunggelenk (Knee-to-Wall), Hüftbeuger, Adduktoren; Kreuzheben → Hüftscharnier, 90/90; Drücken über Kopf → Brustwirbelsäule, Latissimus, Wall Slides; Bankdrücken → Türrahmen; Ziehen → Ausschultern. Sprünge bekommen A-Skips, das Schwert seinen Gleitschritt.</li>
        <li>Das Cool-down hält zwei große Dehnungen der trainierten Teile, dazu Trapez und Nacken. Eigenes ergänzen oder entfernen: Stift ✎ neben der Überschrift.</li>
        <li><strong>Engere Seite</strong>: Zeigen die Beweglichkeits-Messpunkte eine Seite, die mindestens 5 cm enger ist, ersetzt ein passender Drill einen allgemeinen – Schulter, Hand hinter dem Rücken begrenzt: Cross-Body-Stretch, Pec minor im Türrahmen, Handtuch-Stretch (McClure et al., 2007; Borstad &amp; Ludewig, 2006); Arm über Kopf begrenzt: Brustwirbelsäule und Latissimus; Beinbeuger: Leg Swings und einbeinige Dehnung. Die engere Seite beginnt und hält etwa anderthalbmal so lange, Extra-Sätze gibt es nicht. Einmal pro Woche kommt eine Endrange-Kraftübung ans Ende des Trainings (German Hang, DB Pullover oder Jefferson Curl). Liegt der Unterschied zweimal hintereinander unter 5 cm, fährt die Korrektur zurück. Die 5 cm sind ein pragmatischer Startwert, keine validierte Grenze.</li>
        <li>Die Grundannahme: Wer am Schreibtisch arbeitet, hat oft feste Hüftbeuger, einen nach vorn geschobenen Kopf und nach vorn gerollte Schultern. Das ist eine vernünftige Vorgabe, kein Befund – ob Haltung und Beschwerden ursächlich zusammenhängen, ist schwach belegt. Kurze statische Dehnung vor dem Training kostet kaum Leistung, wenn dynamische Arbeit folgt (Behm et al., 2016).</li>
        <li>Slayer, Montag: Am Ende des Warm-ups 2 × 40 m Sprint, wo der Ort Sprints erlaubt, sonst 15 High Jumps.</li>
      </ul>
      </Sec>
      <Sec title="Was bringt die Technikabfrage?">
      <ul>
        <li>Unter jedem Hieb (Kurzschwert) und jeder Übung der Skill-Karte fragt die App: Unsauber, Ordentlich oder Perfekt?</li>
        <li>Das wirkt ab der nächsten Einheit: Nach „unsauber“ kommt die Übung mit etwa einem Fünftel weniger Wiederholungen, dafür langsam und sauber. „Ordentlich“ heißt: weiter wie bisher. Die Stufe steigt von selbst: Im Lernweg einer Waffe geht es beim Abschließen eine Stufe weiter, wenn alle Hiebe zweimal in Folge „perfekt“ waren. In der Skill-Karte rückt die Übung vor, sobald du das Ziel schaffst – aber nicht, solange die Technik zuletzt „unsauber“ war.</li>
      </ul>
      </Sec>
      <Sec title="Was bedeuten die Skill-Sterne?">
      <ul>
        <li><strong>Skill-Sterne</strong> (seit 1.51): Vier Dimensionen – Drücken, Ziehen, Beine, Körperbeherrschung – mit bis zu fünf Sternen (Drücken vier). Jeder Stern hat ein oder mehrere Übungen als Kriterien, etwa Ziehen ★★: 5 Klimmzüge und 10 Ring Rows mit erhöhten Füßen. Der Stern gilt, sobald du alle seine Kriterien im Training eingetragen hast: je ein erledigter Satz mit mindestens so vielen Wiederholungen oder Sekunden. Unter Setup › Können klappst du jeden Bereich auf und siehst, was geschafft ist und was fehlt.</li>
        <li>Früher abgehakte Skills zählen beim Umstieg als geschafftes Kriterium (Klimmzug = 5 Klimmzüge). Verdiente Sterne setzen umgekehrt die passenden Skills: Fehlt der Skill, nimmt die App eine leichtere Variante (Hinweis „leichter“), und Bestien mit dieser Übung kommen mutiert.</li>
        <li><strong>Schwert-Sterne</strong> (seit 2.4): der fünfte Bereich. ★ Hiebe, ★★ Stiche und Kombiformen, ★★★ Bindearbeit und Drehhau, ★★★★ Meisterhiebe sowie Klinge &amp; Faust, ★★★★★ Klingentanz und Grundflechte. Jeder Stern braucht zwei Nachweise: erst die Technik (Test abhaken oder zweimal in Folge „perfekt“), dann dieselben Hiebe sauber auf Ansage. Danach fragt die Ansage-Karte, und der Stern gilt mit dem Abschließen der Einheit. In Kensei gibt es dafür einmal pro Woche eine zweite Skill-Karte, etwa acht Minuten: ein Teil deiner Stufe, dann die Ansage. An diesem Tag entfällt das Schwert-Warm-up. Orden mit eigenem Schwertblock hängen zwei Runden Ansage an, solange einem Stern dieser Nachweis fehlt. Die Dauer ist eine Setzung; Studien zu genau diesem Format gibt es nicht.</li>
        <li>Die <strong>Skill-Karte</strong> eines Skill-Ordens übt zu Beginn der Einheit auf den nächsten Stern hin; in allen anderen Orden hält der Sockel jede Domäne mit einem Satz pro Woche. Jedes Kriterium hat einen Lernpfad mit Vorstufen, etwa zum einarmigen Klimmzug: Archer-Klimmzug, einarmig mit Band, einarmig mit Finger-Hilfe (vier, drei, zwei, ein Finger), einarmige Negative, einarmiger Klimmzug im Untergriff. Die Karte übt die erste Vorstufe, die du noch nicht geschafft hast und die am Ort geht: zwei Sätze, Wiederholungen so viele wie sauber gehen, Halten mit Zielzeit. Was du in der laufenden Einheit schaffst, zählt ab der nächsten; die Karte springt nicht mitten in der Einheit um. Die Lernpfade folgen gängigen Progressionen aus dem Turnen (Low, 2016); in Studien verglichen sind sie kaum.</li>
        <li>Übungsleitern bleiben der Lernweg zum Skill. Sie starten auf der Stufe deiner Sterne.</li>
        <li>Kurzschwert (seit 1.75 das einzige Waffen-Modul; Langschwert und Stab sind darin aufgegangen): Was du übst, hängt von deinem Können ab, nicht vom Orden. Der Lernweg hat zehn Stufen: Hiebe (mit Gleitschritt), Stiche, Kombiformen, Bindearbeit (Zorn-Ort, Langort, Winden, Abzug), Drehhau, Meisterhiebe (Krumphau, Schielhau), Klinge &amp; Faust, Klingentanz (Drehungen, tiefe Hiebe, Formen am Stück), Doppelmesser (zwei Klingen), Wanderflechte mit Heaven Six. Sitzt der Test einer Stufe, hakst du sie unter Setup › Können ab; ab der nächsten Einheit kommt die nächste Stufe. Ab Stufe 2 beginnt jeder Block mit kurzen Basics der Stufen davor zum Einnorden. Der Orden bestimmt nur das Format: 5 Minuten als Klammer, 20 Minuten Lernweg, nur deine Stufe (Slayer) oder „mit dem Atem“ (King, Dancer, Magician: dein Lernweg in Zeitlupe, dazu Haltung, Klingenkreise und freies Fließen). Geübt wird ohne Zusatzgewicht. Laufende Phasen behalten Langschwert und Stab, bis du die neue Fassung übernimmst.</li>
      </ul>

      </Sec>
      <Sec title="Was ist der Freelancer?">
      <ul>
        <li>Ein Orden für alle, die schon etwas Festes in der Woche haben: Personal Training, Reha, Verein oder eigene Einheiten. Du wählst ihn selbst, die Jahresplanung schlägt ihn nie vor. Einrichten: in Heute auf „Freelancer einrichten“ oder im Jahr auf die Phase tippen, dann „Feste Einheiten und Ziele“.</li>
        <li><strong>Fremder Plan</strong> (seit 2.8): Du trainierst eine Zeit lang nach einer anderen App oder einem Trainer. Trag Name, Wochen, Minuten und grob in Prozent ein, was der Plan trainiert. Jeder Trainingstag wird eine Einheit zum Abhaken, auch nachträglich. Order ändert und ergänzt daran nichts. Das Jahresnetz wächst mit den eingetragenen Anteilen; Sätze je Muskel und Gewichte kennt die App aus dieser Zeit nicht. Der Orden danach startet deshalb vorsichtiger.</li>
        <li><strong>Einheit mit Übungen:</strong> aus dem Katalog oder als eigene Übung mit Gerät und Muskeln. Die App tauscht, kürzt und ergänzt dort nichts. Das Gewicht merkt sie sich, eine Steigerung schlägt sie nur vor, wenn du es bei der Übung anhakst. Warm-up und Cool-down lassen sich je Einheit abschalten.</li>
        <li><strong>Restzeit auffüllen</strong> (seit 2.8): je Einheit einschaltbar, von selbst aus. Du gibst an, wie lang die Einheit werden darf. Die App hängt höchstens zwei Übungen an, und zwar solche, die der Woche für deine Ziele noch fehlen. Deine eigenen Übungen bleiben unverändert.</li>
        <li><strong>Sporttermin:</strong> Sportart, Minuten, Anstrengung und auf der Körperkarte die belasteten Muskeln. Das zählt als Ausdauer und Kondition, nicht als Krafttraining, und hält schwere Übungen für diese Muskeln vom Tag davor und danach möglichst fern.</li>
        <li><strong>Freie Tage:</strong> Die App baut sie aus den Übungspools. Zuerst kommt, was der Woche fehlt, dann deine ein oder zwei Ziele; das erste zählt mehr. Der Sockel (Ausdauer, Grundmuster, Skill, Schwert) kommt nur auf freie Tage. Jede Übung dort kannst du tauschen. Bei Muskelaufbau als erstem Ziel plant die App etwa 12 Sätze für große und 8 für kleine Muskeln, als zweitem 8 und 5, eine Setzung. Läufe an freien Tagen sind Intervalle und kürzere ruhige Läufe, kein langer Lauf.</li>
        <li>Änderst du Einheiten, Ziele oder Trainingstage, rechnet die App die offenen Tage sofort neu. Erledigtes bleibt. Fällt ein fester Termin aus, wandern seine Übungen nicht auf andere Tage.</li>
      </ul>
      </Sec>
      <Sec title="Was ist der Ansage-Drill?">
      <ul>
        <li>Die App ist dein Partner: Sie ruft zufällig eine Richtung, einen Hieb oder einen Schlag, per Sprache und in großer Schrift (wählbar: beides, nur Ton, nur Schrift). Du entscheidest im Moment und bewegst dich. Der Abstand zwischen den Ansagen ist zufällig, damit nichts vorhersehbar wird. Feste Farben: links blau, rechts orange, vor grün, zurück bernstein, „Nicht …!“ rot.</li>
        <li>Varianten: Richtung (Scout), Antritt draußen (Skirmisher), Klinge (Scout, mit Schwert oder Stock; ohne kommen Richtungen), Schattenboxen (Pugilist), Stab (King, ruhig und genau statt schnell; ohne Stock entfällt er).</li>
        <li>Stufen: Richtungen und Schattenboxen steigern sich über die Wochen im Orden (Woche 3 mit Schritten oder Serien, ab Woche 5 Gegenteil-Ansagen wie „Nicht links!“ oder Konter). Klinge und Stab folgen deinem Lernweg: Gerufen wird, was du gelernt hast und gerade lernst; die neueste Stufe kommt öfter dran. Fehlt einem Schwert-Stern noch die Ansage, sind seine Hiebe dran.</li>
        <li><strong>Speed-Hiebe im Kensei-Piloten:</strong> In der reaktiven Woche des auslaufenden Speed-Schwerpunkts folgt die Ansage einem individuellen Pace-Level, nicht einer Stoppuhr. „Zu schwer“ senkt die Pace, „schwer“ hält sie; gesteigert wird nur bei sauberen Hieben und vollständig verstandenen Ansagen. Eine laufende Sprachausgabe wird nicht abgeschnitten. Ohne Schwert oder Stock kommt der separat geführte Richtungs-Fallback.</li>
        <li>Kurztag: halb so viele Runden. Entlastungs- und leichtere Wochen: eine Runde weniger.</li>
        <li>Warum: Bewegung mit Denkanforderung ist eine plausible Brücke zur kognitiven Fitness (Tomporowski & Pesce, 2019), und Training wirkt messbar, wenn auch klein, auf die Kognition (Ludyga et al., 2020). Dass gerade dieses Format mehr bringt als normales Training, ist nicht direkt belegt. Darum heißt es hier „Entscheiden unter Zeitdruck“, nicht Gehirntraining.</li>
      </ul>
      </Sec>
      <h2 className="help-cat">Bestien</h2>
      <Sec title="Was sind Bestien und wie laufen sie?">
      <ul>
        <li><strong>Bestie oder Grundlage</strong> (seit 1.51, Slayer am Samstag): Über der Karte wählst du für den Tag die Bestie oder 30 Minuten lockere Grundlage im Sprechtempo. Die Grundlage zählt nicht für Bestzeiten.</li>
        <li><strong>Auffüll-Bestie</strong> (seit 1.50, Slayer am Donnerstag): Hier geht der Bedarf vor die Abwechslung. Die App wählt die Bestie, die die Lücken der Woche je Muskelgruppe am besten schließt, den Rumpf eingeschlossen – nur nie dieselbe wie letzte Woche.</li>
        <li>Zwei Familien: <strong>Morgenlandbestien</strong> (Namen aus Mesopotamien, Persien und Arabien: Humbaba, Lamassu, Simurgh, Ifrit …) arbeiten gegen externen Widerstand, also Hanteln, Kettlebell, Langhantel, Band oder Sandsack. <strong>Nordbestien</strong> (Volkssagen aus Wald, Moor und Gebirge: Kobold, Undine, Kelpie …) nur mit dem eigenen Körper; Stange, Ringe oder Rudergerät können dazugehören.</li>
        <li>Lastbestien (Morgenland) brauchen genau ein Item (Langhantel, Kurzhantel, Kettlebell, Band oder Sandsack) und haben einen festen Timecap. Alle Lastübungen laufen mit demselben Gewicht bzw. Band. Der Rekord ist das schwerste Gewicht (oder stärkste Band), mit dem du die Bestie im Timecap bezwingst. „Bench Press 50 %“ heißt 50 % deines 1RM; ist es noch unbekannt, legst du das Gewicht selbst fest.</li>
        <li>Mutierte Lastbestie: Liegt das vorhandene Gewicht mehr als 10 % neben dem Vorschlag (etwa nur ein 15- oder 25-kg-Sack, Sandsäcke im Equipment-Profil eintragen), passt die App die Wiederholungen der Lastübungen an: schwerer Sack, weniger Wiederholungen; leichter, mehr — so dass Gewicht mal Wiederholungen etwa gleich bleibt (Faktor 0,5 bis 1,5, eine Faustregel ohne eigene Studienlage). Der Timecap bleibt. Mutierte Läufe zählen nicht als Rekord und verschieben den nächsten Vorschlag nicht.</li>
        <li>Jeder Orden hat mindestens eine Bestie pro Woche. Bei ruhigeren Orden kommt in jeder zweiten Woche eine lange Bestie im Grundlagentempo; diese Zeit zählt nicht für die Bestzeit.</li>
        <li><strong>Cardio-Erhalt</strong> (seit 1.93): Jeder Orden hält deine Ausdauer. Hat keine Einheit der Woche schon etwa 30 Minuten Ausdauer, wird an einem Tag die Bestie zur langen <em>Fahrtspiel-Bestie</em> (gut 30 Minuten im Grundtempo: die Laufbestien Barghest, Grendel, Alû, Wolpertinger und Erlkönig; reicht eine davon nicht für 30 Minuten, folgt eine kurze Plage, für Orte ohne Laufstrecke Nebelfrau, Elmsfeuer, Lahmu und Basmu): Grundtempo, in dem du noch sprechen kannst, dazwischen kurze Spitzen mit Sprints, Sprüngen oder Burpees. Gewählt wird der kürzeste offene Tag mit Bestie, nicht an Kurz-, Leise- oder Schonend-Tagen und nicht in Entlastungs- oder Zwei-Tage-Wochen. Der Tag wird dadurch länger, sein Zeitfenster wächst mit. Die Zeit zählt nicht für die Bestzeit. Seit 1.96 wandert die klassische Bestie, deren Platz das Fahrtspiel nimmt, auf einen anderen offenen Tag: zwei Bestien pro Woche, eine ruhig, eine auf Zeit. Die auf Zeit ist zugleich die harte Einheit der Woche: Seit 1.98 dauert sie mindestens fünf Minuten, und fehlt sie, kommt eine kurze Plage dazu.</li>
        <li>Laufen ersetzen (Wetter, Reise, Knie): Unter ⚙ Anpassen „Laufen ersetzen“ wählen. Rudergerät, Rad, Seilspringen oder Stepper werden nach Belastungszeit umgerechnet, nicht 1:1: 400 m Laufen ≈ 500 m Rudern ≈ 1000 m Rad ≈ 2 Min Seil oder Stepper, Sprints werden zu kurzen Sprints auf dem Gerät. Dauerläufe bleiben gleich lang im gleichen Tempo. „Bestie“ macht aus einem Laufblock eine Bestie ähnlicher Dauer.</li>
        <li>Jede Bestie gibt es <em>entfesselt</em> (die volle Fassung) und <em>mutiert</em>. Ist ein Skill (Setup › Können) nicht angekreuzt, kommt sie mutiert: Nur die Übungen dieses Skills werden durch ihren Ersatz getauscht, etwa Pistols → doppelt so viele Squats, Dragon Flags → dreimal so viele Leg Raises. Dieselbe Bestie kommt nie zwei Wochen hintereinander.</li>
        <li>Cardio am Ort: Gibt der Trainingsort nicht her, was ein Cardio-Element braucht — keine Strecke für Sprints auf dem Laufband, kein Rudergerät im Park, kein Rad —, wird nur dieses Element umgerechnet und ersetzt (gleiche Belastungszeit wie bei „Laufen ersetzen“), der Rest der Bestie bleibt. Sie zählt dann ebenfalls als mutiert, und alle mutierten Fassungen einer Bestie teilen sich eine Bestzeit; das entfesselte Original behält seine eigene. Was am Ort geht, stellst du unter Setup › Equipment ein: „Laufen möglich“, „Sprints möglich“ und „Springseil“ sind eigene Schalter (Vorgabe: Laufen ja, Sprints nein, Springseil ja), Rudergerät und Rad stehen als Geräte. Ohne Rudergerät und Rad wird auf die Laufstrecke umgerechnet, fehlt die auch, bleibt das Springseil. Kann der Ort eine Lücke durch nichts füllen, passt die Bestie dort nicht — aus dem Bestiarium genommen wird sie dafür nicht, sie läuft nur an anderen Orten. Der Bestienpool selbst ändert sich dadurch nicht.</li>
        <li>Reiter „Almanach“: Orden, Bestiarium (alle Bestien mit Übungen, Länge oder Timecap, Ausrüstung, Bestzeiten bzw. Rekorden), Übungen (Arbeitsgewicht, 1RM selbst eintragen oder aus dem Log geschätzt, Verlauf) und das Log.</li>
        <li>Schritt für Schritt: Nach „▶ Start“ zeigt eine Leiste unten, was gerade dran ist und was danach kommt. Wiederholungen tippst du mit „Fertig“ ab, Zeitstationen (Halten, Pausen, Seil, Stepper) laufen mit Countdown und gehen von selbst weiter. Der letzte Schritt stoppt die Uhr und speichert die Zeit. Zu früh weiter? „‹“ geht einen Schritt zurück; nach dem Stopp lässt „Wieder aufnehmen“ die Uhr ab dem ersten Start weiterlaufen.</li>
        <li>Ortsregel: Im Studio (Profil mit „Stationen weit auseinander“) kommen keine Bestien, die Laufband oder Rudergerät mit Stange, Ringen, Langhantel oder Kasten mischen. Band oder Kettlebell kannst du zum Gerät mitnehmen, das bleibt erlaubt. Zuhause und draußen geht alles.</li>
        <li>Zwei Bestien an einem Tag: Nach der ersten startet automatisch die 2-Minuten-Pause.</li>
        <li>Freie Jagd: Im Almanach unter Bestien lässt sich jede Bestie direkt jagen, entfesselt oder mutiert. Die Zeit zählt für Bestzeit, Log und Flugblatt, aber nicht als Trainingseinheit.</li>
        <li>Finisher: In manchen Orden kommt statt eines Arm- oder Rumpf-Supersets eine kurze Bestie aus einem kleinen Pool, die sich abwechseln. Passt keine zum Ort, bleibt das Superset.</li>
        <li>Pullups in Bestien sind immer strikt. Mutiert werden daraus Assisted Pullups, mit Band oder Kipping; bei Muscle-Ups genauso.</li>
        <li>Bestienwahl in allen Orden: Einzelbestie, Doppel (×2) und Serie aus zwei Bestien sind gleichrangig. Die Dauer passt zum Zeitfenster des Tages, das Ziel des Ordens gewichtet (Kraft, Kondition, Ausdauer, Beweglichkeit). Vorrang hat Abwechslung: Was in der Phase schon dran war, kommt erst wieder, wenn alles Passende durch ist. Ist eine Bestie für den Slot zu lang, kommt sie als Kurzform mit weniger Runden (eigene Bestzeit): Leitern behalten die ersten Stufen (16/12/8/4 → 16/12), Buy-in und Buy-out bleiben, gekürzt wird der Innenteil. Die Bestie passt immer in die Zeit, die vom Tag übrig ist. Über den ganzen Orden bevorzugt die Wahl Bestien für Muskeln, die die festen Übungen wenig treffen.</li>
      </ul>

      </Sec>
      <Sec title="Warum zählen Bestien wie Sätze?">
      <ul>
        <li>Bestien laufen nicht neben dem Training her, sie zählen genauso. Eine Bestie zählt so, wie du sie brichst: Schaffst du 25 Push-ups am Stück, sind 50 Push-ups zwei Päckchen, und ein Päckchen ist ein halber Satz. Halb, weil Bestienrunden oft weit vor dem Muskelversagen enden. Venus mit vier Runden aus 50 Push-ups, 20 Crunches und 50 Squats bringt so 4 Sätze Drücken, 2 Rumpf und 2 Beine — verteilt über die Muskeln wie jede Übung im Studio. Halten und Strecken zählen ein Päckchen je Runde, Laufen und Rudern zählen als Kondition.</li>
        <li>Die Päckchengröße startet nach deinem Niveau. Push-ups und Klimmzüge folgen laufend deinem Stand aus dem Log (60 % der geschätzten Maximalwiederholungen, siehe Stand › Kraftausdauer). Unter Setup › Päckchen trägst du eigene Werte ein. Liegt ein eigenes Päckchen über dem Wiederholungsbereich einer frischen Leiter, startet die Leiter gleich eine Stufe höher. Wer stärker wird, braucht weniger Päckchen für dieselbe Bestie — dann wählt die App mehr Runden oder härtere Bestien.</li>
        <li>Zwei Achsen je Orden: Muskel (harte Sätze je Muskel und Woche) und Kondition (Minuten). Jede steigt, steigt sanft oder bleibt stark — je nach Ziel des Ordens. Pilgrim baut Ausdauer auf, King steigt bei den Muskeln und sanft in der Ausdauer, Magician steigt sanft in der Ausdauer.</li>
        <li><strong>Wochensätze nach Ziel</strong> (seit 2.6): Ist Muskelaufbau das erste Ziel, steigen große Muskeln über den Orden von 12 auf 16 Sätze pro Woche und Arme von 8 auf 10. Als zweites Ziel sind es 8 auf 10 und 5 auf 6: Du wächst, nur langsamer. Alles andere hält mit etwa 5 Sätzen, auch wenn Kraft das Ziel ist, denn dafür reichen wenige schwere Sätze. Mehr Volumen bringt mit abnehmendem Ertrag mehr (Pelland et al., 2024, Preprint). Die Staffel selbst ist eine Setzung.</li>
        <li><strong>Einstieg:</strong> Die App nimmt den Schnitt deiner letzten vier Trainingswochen ohne Entlastung. Ein neuer Orden beginnt höchstens 20 % darüber und nie über seinem Startwert. Warst du früher schon bei 12, beginnst du mindestens bei 8. Danach kommt höchstens ein Satz pro Woche dazu. Lassen bei mindestens zwei Übungen eines Muskels die Wiederholungen beim selben Gewicht drei Wochen lang nach, bleibt das Ziel stehen. Mehr feste Sätze, als der Orden vorsieht, streicht die App nicht.</li>
        <li><strong>Bisher wenig trainiert</strong> (im Schnitt unter 6 Sätzen je großem Muskel): Die ersten drei Wochen laufen mit zwei Sätzen je Übung. Kontrastpaare und Bestien bleiben.</li>
        <li>Kensei rechnet noch wie bisher, mit einer Welle zwischen zwei Entlastungen. Überall gilt weiter: Nach einer Entlastung werden die Bestien schwerer (Stufe 2 mit Archer, Clapping oder Muscle-Ups, Stufe 3 auch Lastbestien).</li>
        <li>Geplant wird zu Beginn des Ordens: Was Bestien und Reps for Time nicht erreichen können, senkt die Ziele gleichmäßig. Ziele gelten je Muskel; die Bestien füllen in vier Gruppen auf (Push, Pull, Beine, Rumpf): Klimmzüge in einer Bestie füllen Rücken oder Bizeps, Squats Quadrizeps oder Gesäß. Die Bestienwahl schiebt keine Gruppe mehr als 15 % über das Ziel, wo es anders geht; Abwechslung geht vor, ein Überhang von höchstens einem Satz ist der Preis dafür. Intervalle wachsen zwischen zwei Entlastungen um bis zu zwei Runden, nie über das Zeitlimit des Tages. Für die Ausdauer zählt vor allem die Intensität (Hickson et al., 1985).</li>
        <li>In der Einheit selbst steht unter der Bestie nur der Hinweis des Tages — gezählt wird trotzdem.</li>
        <li>Rumpf hat in jedem Orden ein festes Ziel (unterer Richtwert deines Niveaus), unabhängig vom Ziel des Ordens: Rumpfarbeit ermüdet wenig und passt gut ins Superset. Was weder feste Übungen noch Bestienplätze erreichen können, senkt das Ziel, damit es erreichbar bleibt.</li>
      </ul>

      </Sec>
      <h2 className="help-cat">Die Woche anpassen</h2>
      <Sec title="Wann wähle ich Kurz, Intensiv, Schonend, Leise, Kein Platz oder weniger Tage?">
      <ul>
        <li>Unter ⚙ Anpassen neben dem Namen der Einheit. Kurz, Leise und Kein Platz lassen sich kombinieren, Intensiv steht allein; Schonend verträgt sich mit Leise und Kein Platz, schließt Intensiv aus und gewinnt gegen Kurz. Die Zahl am Zahnrad zeigt, wie viele Anpassungen aktiv sind.</li>
        <li><strong>Kurz:</strong> verdichtet statt zu streichen. Bis zu fünf Übungen (Kernübungen zuerst), Gegenspieler laufen als Superset (Brust und Rücken, Quadrizeps und Beinbeuger, Bizeps und Trizeps), Bestie eine Klasse und jede Schwertübung einen Satz kürzer, die Skill-Karte einen Satz statt zwei, Ziel 30 Minuten. Reicht das nicht, gehen die Sätze gleichmäßig runter: erst bis zwei, dann fällt die fünfte Übung, dann bis einer. Grundlagen- und Ausdauertage ohne Kraftübungen behalten ihren Inhalt und laufen kürzer. In einer Entlastungswoche gilt die Entlastung; Kurz kürzt dann nur noch auf die vier Kernübungen, ohne Supersets und ohne Ausgleich. Für Wochen, in denen du absehbar wenig Zeit hast, gibt es Herald: ein Orden, der auf 25 Minuten ausgelegt ist. Das ist kein Deload, sondern Zeit und Tagesform: Das Leben geht vor, und eine kurze Einheit ist ein echter Erfolg. Ausgeglichen wird nur, wenn das Ziel des Ordens leidet: Muskeln, die der Orden aufbaut, bleiben an der unteren Grenze deines Volumenbereichs, alle anderen bei der Erhaltung (4 Sätze pro Woche). Erst kommt ein Satz mehr an passenden Übungen dazu, dann wandern weggefallene Kernübungen auf einen anderen Tag, und wenn die Zeit knapp wird, laufen Übungen als Superset. Kein Ausgleichstag überschreitet sein Zeitlimit und wächst höchstens 15 Minuten über seine normale Dauer — drei kurze Tage machen also keinen langen vierten. Spontan gleichen nur die Tage danach aus; ist es der letzte Tag der Woche, entfällt der Ausgleich. Der Grund steht in den Details der betroffenen Übung (Dosis antippen).</li>
        <li><strong>Intensiv:</strong> immer wählbar. Jede Gewichts- und Körpergewichtsübung bekommt den nächsten Schritt, den die App nach einem geschafften Training ohnehin gäbe: mehr Gewicht oder eine Wiederholung mehr. Bestien kommen eine Klasse länger (der Tag darf bis zu 15 Minuten länger werden), jede Schwertübung bekommt einen Satz mehr. Gespeichert wird, was du einträgst; das läuft ganz normal in die Progression.</li>
        <li><strong>Leise:</strong> die Bestie kommt als leise Bestie, ohne Sprünge, Burpees, Split Lunges, Sprints, Läufe oder Langhantel vom Boden; Mountain Climbers und Swings bleiben. Laute Übungen im Training werden ersetzt: Deadlift durch Romanian Deadlift, Sprünge durch KB Swings oder Goblet Squats, Medizinballwürfe durch Woodchopper oder Push-Ups. Kein Laufen, keine Intervalle, Finisher bleiben Superset, kurzes Warm-up. Nur wenn es für eine Bestie keine leise Fassung gibt, wandert sie auf einen anderen Tag dieser Woche (notfalls kürzer oder mit Supersets, höchstens 5 Minuten mehr). Etwa für die Wohnung oder den Arbeitsplatz; mit Kurz zusammen wird es noch ruhiger.</li>
        <li><strong>Kein Platz:</strong> alles auf der Stelle. Farmer's Carry wird zum Marschieren auf der Stelle (40 Schritte), Walking Lunges zu Reverse Lunges, Crawls zu Mountain Climbers; Bestien ohne Lunge Walk, Crawl, Weitsprung oder Sprint.</li>
      <li><strong>Schonend:</strong> der Tag für den grauen Bereich — ein Infekt klingt an oder der Körper ist schwer, aber Bewegung fühlt sich okay an. Die Einheit bleibt erkennbar: Warm-up und Cool-down wie immer, die Kraftübungen leicht mit höchstens zwei Sätzen und ein bis zwei Wiederholungen Reserve. Bestie und Finisher entfallen, Kontrastpaare laufen nur mit dem schweren Teil, der Schärfungsschwerpunkt kürzer. Zum Schluss zehn Minuten lockeres Gehen oder Radeln im Gesprächstempo, Puls niedrig. Der Tag zählt als gemacht und gleicht nichts aus. Bei Fieber, wenn alles weh tut oder es bergab geht: den Tag ausfallen lassen und pausieren.</li>
        <li>Kurz, Leise und Kein Platz lassen sich im Anpassen-Menü für einen Wochentag fixieren („Für jeden Freitag fixieren“), über alle Phasen; Setup › Deine Woche zeigt, was fixiert ist. Dann plant die App die Woche schon darauf hin: Ein gemerkter Kurztag gleicht über die ganze Woche aus. Kurz geht nur für einen Wochentag.</li>
        <li><strong>Diese Woche 2 · 3 · 4 Tage</strong> (seit 1.99, ersetzt „Fällt aus“ und „nur zwei/drei Tage“): Klappt etwas nicht, wählst du unter ⚙ Anpassen, wie viele Tage es diese Woche werden, oder tippst einzelne Tage an und ab. Das gilt sofort und nur für diese Woche; Erledigtes bleibt. Die App verdichtet die Woche: Erst wandern die Kernübungen auf die offenen Tage danach, dann bekommt jeder Muskel, der sonst unter die Erhaltung fiele (4 Sätze pro Woche), einen Satz mehr oder die passende Übung. Der Rest entfällt, Bestien und Module zuerst. Schwere Grundübungen laufen nie im Superset, und es gibt nie zwei Beintage direkt hintereinander. Kein Tag wird länger als sein Zeitlimit. Findet in der Woche nur noch eine Einheit statt, wird sie Ganzkörper aus den Kernübungen beider Tage, je zwei Sätze. Fallen zwei Einheiten aus (diese oder letzte Woche), bietet die App zwei Wege an. <strong>Wiedereinstieg</strong> (etwa nach Krankheit): ab deiner nächsten Einheit vier Tage lang wie eine Entlastung — halbe Sätze, gleiche Gewichte, keine Bestien —, unabhängig von der Kalenderwoche; fällt darin noch etwas aus, wird nichts verschoben. Oder eine <strong>kurze Woche</strong>: alle offenen Einheiten auf Kurz. „Normal weiter“ beendet den Wiedereinstieg jederzeit. Etwa ein Drittel des üblichen Volumens hält Kraft und Muskeln über Wochen (Bickel et al., 2011): eine dünne Woche kostet also nichts. „Doch trainieren“ nimmt es zurück. Weißt du vorher, dass diese Woche nur drei Tage gehen, wähle beim ausfallenden Tag unter Ausgleich <strong>Diese Woche nur drei Tage</strong>: Dann arbeitet die App den Tag wie in der Drei-Tage-Form des Ordens auf alle offenen Tage ein (Supersets, kürzere Pausen, bis eine Stunde je Tag, darüber höchstens eine Viertelstunde länger; gleiche Module wie Läufe oder Flows wechseln sich ab). Läufe und Module, die einen Tag tragen, werden beim Verdichten nie für Kraftübungen verdrängt; passt eine Übung nirgends, kommt sie zuerst mit zwei Sätzen.</li>
        <li><strong>Geschätzte Dauer, nach deinem Tempo</strong> (seit 1.51.7): Die App merkt sich, wann du jeden Satz abhakst. Der Abstand zweier Häkchen einer Übung ist ein Zyklus aus Pause und Satz; daraus lernt sie einen Faktor je Übungsart (Kraft, Körpergewicht, explosiv) und Ausrichtung des Ordens (etwa Muskel oder Athletik), als Median der letzten 30 Zyklen. Ebenso den Wechsel zwischen Übungen. Ab acht Zyklen gilt dein Wert, vorher die Übungsart über alle Orden, sonst die Standardschätzung. Nicht gezählt: Supersets, Kontrastpaare, Entlastungswochen, Intensiv-Tage und Ausreißer (etwa ein Telefonat).</li>
        <li>Deficit Push-Ups brauchen Liegestützgriffe, Yoga-Blöcke, Ringe oder Kurzhanteln (Setup › Equipment). Fehlt das am Ort, kommen Banded Push-Ups, ohne Band normale Push-Ups mit einem Satz mehr.</li>
      </ul>

      </Sec>
      <Sec title="Ich trainiere heute woanders – was tun?">
      <ul>
        <li>Unter ⚙ Anpassen (neben dem Namen der Einheit auf <em>Heute</em>) wählst du den Ort für diese Einheit, zum Beispiel Zuhause statt Studio. Die App nimmt dann die Übungen und Gewichtsstufen dieses Profils. Der Wochenplan bleibt unverändert.</li>
        <li>Gibt es dort dein Gewicht nicht, rechnet die App um: leichter mit mehr Wiederholungen, höchstens 30 (KB Swing 24 kg × 15 im Studio wird zuhause mit 20 kg zu 24 Wiederholungen), schwerer mit weniger. Passt es nicht, korrigiert deine Rückmeldung das nächste Ziel.</li>
      </ul>

      </Sec>
      <Sec title="Was passiert mit drei oder fünf Trainingstagen?">
      <ul>
        <li>Vier Tage sind die Basis. Bei drei Tagen arbeitet die App das Wichtigste aus dem vierten Tag in die anderen ein: doppelte Bewegungsmuster fallen weg, der Rest läuft dichter mit Supersets und kürzeren Pausen.</li>
        <li>Bei fünf Tagen kommt ein Zusatztag zwischen die schweren Tage: eine Bestie plus etwas, das es nur dann gibt, je nach Orden zum Beispiel Unterarme, Nacken, Füße, Seilspringen oder Qigong.</li>
      </ul>

      </Sec>
      <Sec title="Wann kommt eine Entlastungswoche?">
      <ul>
        <li>Vorschlag der App, wenn es Zeit ist: halbe Sätze, mindestens zwei, und keine Bestien. Gewichte, Übungen und Trainingstage bleiben, wie sie sind. Angenommen oder abgelehnt wird direkt in der Einblendung; über „Weiter normal trainieren“ jederzeit widerrufbar. Ein „nein“ gilt nur für die eine Woche.</li>
        <li>Nur nach Bedarf (seit 1.53): Geht es dir gut, kommt keine Entlastung und keine Frage. Im Rhythmus — in Phasen ab acht Wochen ab der fünften Woche alle vier Wochen — reicht ein Signal für die Empfehlung. Empfohlen wird die Entlastung nach Signalen der letzten zwei Wochen: dreimal „zu schwer“, Befinden im Mittel unter −1 (mindestens drei Werte), zwei Kernübungen mit Rückgang, hohe Last der Woche. In der Rhythmus-Woche reicht eines davon, sonst braucht es zwei; die Empfehlung nennt sie in Worten. Die Dosis-Welle wendet zur geplanten Zeit auch ohne Entlastung. Nie in oder direkt vor einer Testwoche — die Woche davor spitzt ohnehin zu, jedes Mal gleich, damit die Testwerte vergleichbar bleiben; eine volle Entlastung würde sie schönen —, und nie dicht nach der letzten Entlastung. Liegt ein Ordenswechsel bis zu zwei Wochen neben dem Rhythmus, kommt die Entlastung in die erste Woche des neuen Ordens.</li>
        <li>Warum kein Extra-Wachstum zu erwarten ist: Eine Woche Komplettpause mitten im Programm hat das Muskelwachstum nicht verbessert und die Unterkörper-Kraft sogar leicht verschlechtert (Coleman et al., 2024); Entlastungswochen mit weniger Volumen und Frequenz haben Wachstum und Kraftausdauer nicht gebremst (Pancar et al., 2026). Die Entlastung ist Ermüdungs- und Risikomanagement, kein Trainingsreiz.</li>
        <li>Warum die leichte Woche besser ist als gar nicht trainieren: Beinkraft hält drei bis fünf Tage Pause aus, die Kraft oben war nach fünf Tagen schon messbar leichter (Travis et al., 2022). Weitertrainieren mit halber Last schlägt das Aussetzen.</li>
      </ul>

      </Sec>
      <Sec title="Was bedeutet Alltagslast?">
      <ul>
        <li>Dauerlast: Mittlere Last über viele Wochen wirkt wie hohe. Der erste Orden eines mittleren Abschnitts läuft normal; ein Orden, der nach fünf oder mehr Wochen mittlerer Last beginnt, wechselt auf geführt wie in einer Phase mit hoher Last. Läuft ein Orden acht Wochen oder länger in hoher Last, kommt ab seiner Mitte noch eine geführte Übung dazu. Umgestellt wird nie alles: Der erste freie Lift des Tages bleibt frei.</li>
        <li>Neue Übung, bekanntes Gewicht: Hat eine Übung noch kein Gewicht, schätzt die App es aus einer verwandten (Chest Press aus Bench Press, Front Squat aus Back Squat, Kurzhantel aus Langhantel). Die Verhältnisse sind Erfahrungswerte, Maschinen unterscheiden sich stark. Darum startet die Schätzung 15 % tiefer und steht als Schätzung an der Übung.</li>
        <li>Die Schätzung lernt: Trainierst du zwei Übungen einer Familie selbst (beide in den letzten 12 Wochen), rechnet die App mit deinem Verhältnis statt mit dem hinterlegten, automatisch und ohne Rückfrage — und setzt dann nur 10 % tiefer an statt 15 %. Entfernte Überträge helfen Isolationsübungen aus dem Nichts: Rudern und Klimmzüge → Curls, Dips und Bankdrücken → Trizeps, Bank- und Schulterdrücken → Seitheben, Kniebeuge → Beinbeuger und Waden. Sie greifen nur, wenn die Familie selbst nichts hat, mit 25 % Abschlag; aus Dips, Klimmzügen und Push-ups nur mit Körpergewicht. Was die App gelernt hat, steht unter Setup › Deine Verhältnisse.</li>
        <li>Die Last gilt je Woche: Liegen einzelne Wochen einer ruhigen Phase in einem Lebensabschnitt mit hoher Last (Prüfungen), laufen genau diese Wochen in der Form für hohe Last. Auf der Heute-Karte steht dann „Hohe Last“.</li>
        <li>Ist in einer Phase viel los, läuft etwa die Hälfte der Übungen eines Tages an Maschine oder Kabel, wenn das Studio sie hat. Was ohnehin an Maschine oder Kabel läuft, zählt mit: Ein Maschinentag bleibt unverändert. Der erste große Lift des Tages bleibt frei.</li>
        <li>Satzende: Manche Übungen in Orden mit Körpergewicht, Band und Kurzhantel (Barbarian, Mercenary, Conqueror) haben ein Zeichen am Namen. <strong>Myo-Reps</strong>: Nach dem letzten Satz kommen drei Atemzüge Pause, dann 3–5 Wiederholungen, bis zu vier Mal. <strong>Drop-Set</strong>: Nach dem letzten Satz geht es mit etwa einem Viertel weniger Gewicht sofort weiter, zweimal. <strong>Mechanischer Drop</strong>: Nach dem letzten Satz folgt ohne Pause die leichtere Variante, etwa Deficit Push-Up → Push-Up → Incline Push-Up. So kommen leichte Lasten nah genug ans Muskelversagen und wirken, ohne mehr Zeit zu kosten. In Entlastungswochen entfällt das Satzende; bei hoher Alltagslast bleibt es nur an kleinen Ergänzungsübungen.</li>
        <li><strong>Lernweg Reißen und Umsetzen</strong> (seit 2.3, Olympian): Beide Lifts wachsen in vier Stufen bis zum vollen Snatch und Clean. Die nächste Stufe kommt erst, wenn die jetzige an zwei Einheiten gelaufen ist und zuletzt nicht schwer war. Über ⇄ gehst du jederzeit zurück. Olympisches Gewichtheben verbessert die Sprunghöhe etwas mehr als klassisches Krafttraining (Morris et al., 2022).</li>
        <li><strong>Fokus und Erhalten</strong> (seit 2.3): Slayer, Knight, Barbarian und Mercenary bauen einzelne Muskeln auf, große mit mindestens 12 Sätzen pro Woche, der Rest hält mit weniger. Über das Jahr wechselt der Fokus mit dem Orden.</li>
        <li>Cluster-Satz: Ein Satz läuft in Portionen mit 20 s Pause dazwischen, zum Beispiel Deadlift als 3 einzelne Wiederholungen. Langfristig bringt das gleich viel Kraft und Muskel wie Sätze am Stück, ermüdet aber weniger und hält jede Wiederholung schnell (Davies et al., 2021). Smith nutzt Cluster an Kniebeugen und Deadlift nur in Phasen mit hoher Alltagslast; Scout macht den Hang Power Clean immer als Einzelwiederholungen.</li>
        <li>Warm-up macht nur beweglich und bereit für den Tag, ohne Kraft- oder Aufbauübungen; Cool-down dehnt mit wenigen großen Dehnungen (45–60 s) die Teile, die trainiert wurden. Jede Einheit endet mit Trapez und Nacken lösen (seit 1.51.3, für freies Sprechen): Duoball an der Wand, ohne Ball Dehnung mit Anspannen und Loslassen. Ob das Sprechen davon messbar profitiert, ist nicht untersucht. Black Roll und Black-Roll-Ball stehen unter Setup › Equipment; fehlen sie am Ort, kommt ein Ersatz ohne Rolle. Viele Kraftorden beginnen mit einer oder zwei Isolationsübungen (etwa Cable Fly vor Bench Press): Das wärmt vor, die Grundübung danach braucht einen Aufwärmsatz weniger.</li>
        <li><strong>Bauchatmung</strong> (seit 1.51.8): über „✎ Bearbeiten“ im Cool-down aus der Bibliothek hinzufügen. Sie steht dann ganz am Ende; die Minuten (2, 3, 5 oder 10, Standard 3) wählst du auf der Karte, die Wahl gilt für alle Einheiten. Das frühere lockere Gehen vor dem Cool-down ist entfallen.</li>
        <li>Warm-up und Cool-down anpassen: in der Einheit aufklappen, „✎ Bearbeiten“. Mit ✕ fliegt eine Übung raus, über „+ Übung hinzufügen“ kommt eine aus dem Katalog dazu. Das gilt dauerhaft für diesen Tag des Ordens, auch in späteren Phasen. „Auf Vorgabe des Ordens zurücksetzen“ macht es rückgängig. Das Training selbst bleibt fest.</li>
      </ul>

      </Sec>
      <h2 className="help-cat">Planen und Ernährung</h2>
      <Sec title="Wie heißen die Übungen?">
      <ul>
        <li>Seit 1.65 einheitlich: Das Gerät steht vorne – BB (Langhantel), DB (Kurzhantel), KB (Kettlebell), Cable (Kabelzug), Band –, Maschinen und Körpergewicht ohne Zusatz. Attribute wie Seated, Incline oder Close-Grip stehen in einer Klammer am Ende, mehrere mit Komma: „DB Shoulder Press (Seated)“, „Cable Row (Seated, Underhand)“. Einseitig (Single-Arm, Single-Leg) bleibt vorne. Bandunterstützt heißt kurz „Band Pull-Up“. Deine Gewichte und Verläufe sind mit umgezogen.</li>
      </ul>
      </Sec>
      <Sec title="Laufen: die Laufbibliothek">
      <ul>
        <li>Outrider (Aufbau und Laufen), Troubadour (Kraft und Laufen) und Pilgrim (Ausdauer) laufen aus einer gemeinsamen Bibliothek. Das Format wechselt jede Woche, nie zweimal dasselbe hintereinander.</li>
        <li><strong>Ruhig:</strong> gewürzte Grundlage (ruhig laufen mit kurzen Einschüben wie Bear Crawl, Monkey Walk oder Liegestütze, am Ende Steigerungen), Blocklauf an der Schwelle, Fahrtspiel und alle paar Wochen ein langer Lauf. <strong>Hart:</strong> 4 × 4 Minuten, 15/15, 30/30, Bergintervalle. <strong>Kurz:</strong> Steigerungen oder Bergsprints.</li>
        <li>Das meiste ruhig, ein Tag hart. Hochintensive Intervalle wie 4 × 4 Minuten haben die VO₂max stärker gesteigert als ruhiger Dauerlauf oder Schwellentraining bei gleicher Arbeit (Helgerud et al., 2007); Intervallformen nach Buchheit &amp; Laursen, 2013. Eine überwiegend ruhige Verteilung hilft der VO₂max vor allem in kürzeren Blöcken, auf Dauer sind die Modelle ähnlich (Oliveira et al., 2024). Bergintervalle verbessern Laufökonomie und 5-km-Zeit (Barnes et al., 2013).</li>
        <li>Tempo nach Sprechtest: ruhig = ganze Sätze, zügig = kurze Sätze, hart = einzelne Wörter. Zeiten laufen mit Uhr, Strecken hakst du ab. Ohne Laufstrecke geht dieselbe Struktur auf Ruderer oder Rad.</li>
        <li><strong>Outrider</strong>: zweimal Ganzkörper, damit jeder Muskel zweimal pro Woche drankommt – so empfiehlt es die Frequenz-Metaanalyse von Schoenfeld, Ogborn &amp; Krieger aus dem Jahr 2016 –, ein ruhiger Lauf und ein Stationen-Tag als Bestie im Hyrox-Stil. Laufen bleibt das Rückgrat: Im Hyrox-Wettkampf dauern die Läufe länger als die Stationen, und schnellere Athleten haben mehr Ausdauer (Brandt et al., 2025). Ohne Schlitten schieben Band-Drive, Handtuch-Push und Bergsprints. Muskelmasse und Maximalkraft leiden unter zusätzlichem Ausdauertraining kaum (Schumann et al., 2022); ältere Daten sahen beim Laufen etwas mehr Einbußen als beim Radfahren (Wilson et al., 2012).</li>
        <li><strong>Fünfter Tag</strong> (seit 1.64): Jeder Orden hat einen eigenen Bonustag, der sein Ziel vertieft – etwa Masse C beim Knight, Technikvolumen beim Smith, Sprungtechnik beim Olympian, ein Lauf in den Lauf-Orden. Den früheren Schalter „Grundlage statt Bonus“ gibt es nicht mehr: Wer zwischendurch joggen will, joggt einfach.</li>
      </ul>
      </Sec>
      <Sec title="Was ist ein Fokus?">
      <ul>
        <li>Ein Fokus hält ein Ziel über 8–16 Wochen, darunter laufen ein bis drei Orden, am Ende steht die Testwoche: Muskelaufbau, Kraft, Explosiv (Athletik), Skill (Turnen, Parkour, Kampfsport), Kondition (Allround) oder Erneuerung. Die Erneuerung ist eine Atempause von 4–6 Wochen: Sie macht Gelenke, Sehnen, Beweglichkeit und Kopf fit für den nächsten Fokus, der direkt danach kommt und mit der Testwoche endet. Jeder Erneuerungs-Orden hält mit einem Erhaltungsblock Kraft und Muskel (mindestens 4 harte Sätze pro großem Muskel und Woche). Nur wenn Beweglichkeit oder Erholung dein wichtigstes Ziel ist, bleibt die Erneuerung ein voller Fokus. Darin laufen ein bis drei Orden — bis 8 Wochen einer, bis 12 zwei, darüber drei. Das Zeichen bindet das Ziel, die Orden bringen die Variation.</li>
        <li>Fokusse rasten an den Grenzen deiner Lebensabschnitte ein, mit ein bis zwei Wochen Spielraum; sie dürfen Abschnitte überspannen, ein langer Abschnitt trägt zwei.</li>
        <li>Die Orden wählt die App nach Zielbindung (trägt der Orden das Ziel), Variation (nicht zweimal derselbe) und Verlauf (Aufbau früh, Umwandlung und Zuspitzung spät). Zeit-Orden unter 35 Minuten tragen ein Ziel nur teilweise.</li>
        <li>Warum Fokus und Orden? Für Abwechslung und Motivation. Dass periodisiertes Training mehr bringt als unperiodisiertes, ist nicht belegt, solange du progressiv steigerst (Currier et al., 2026). Entscheidend sind Steigerung, genug Sätze und dass du dranbleibst.</li>
        <li>Jahresbogen: Die Fokusse bauen aufeinander auf — Masse wird zu Kraft, Kraft zu Explosivität, dann Kondition, dann wieder Masse. Der vorige Fokus bereitet den nächsten vor (Issurin, 2010). Die App gibt dieser Folge einen kleinen Vorrang; Ziele, Alltagslast und Jahreszeit wiegen schwerer. Wie viel die Reihenfolge allein bringt, ist nicht gut belegt.</li>
        <li>In einem Fokus mit drei Orden laufen erst zwei Aufbau-Orden, die Umwandlung kommt zuletzt, direkt vor der Testwoche. Wer zwei Studio-Tage hat, baut Masse und Kraft im Studio; Orden ohne Studio sind für Reisen und Zeiten ohne Studio.</li>
        <li>Übergabe zwischen Orden: Dieselbe Übung nimmt ihr Gewicht mit. Wechselt der Wiederholungsbereich (Bench Press 4 × 8–12 im Aufbau, dann 4 × 4–6 im Kraft-Orden), rechnet die App das Gewicht um, vorsichtig für das obere Ende des neuen Bereichs (Formel nach Epley, 1985). Der Hinweis steht an der Übung; deine Rückmeldung justiert in ein, zwei Einheiten.</li>
        <li>Die Entlastung zählt über den ganzen Fokus: ab der fünften Woche alle vier Wochen, auch wenn ein Orden darin kürzer läuft.</li>
        <li>Warnung am letzten Teil: Sprungkraft und Schnelligkeit klingen ohne Reiz in wenigen Wochen ab — im letzten Orden vor der Testwoche misst sie die Testwoche nicht mehr im Vollbesitz.</li>
        <li><strong>Explosives vor Ausdauer</strong>: Sprünge, Würfe und Sprints stehen in jeder Einheit vor Läufen, Intervallen und Bestien. Ausdauertraining stört Muskelaufbau und Maximalkraft kaum, die Explosivkraft aber schon (Schumann et al., 2022) — also frisch springen, danach schwitzen. Ausnahme, höchstens einmal je Orden und Woche: ein kurzes Sprungstück ganz am Schluss als kraftvolles Ende, wenn die Einheit schon explosiv begonnen hat (Scout: Seilsprints vorn, Pogo Hops zum Schluss). In „Explosiv“ kommt am Tag nach einem Sprint- oder Sprungtag keine uralte oder verfluchte Bestie.</li>
      </ul>

      </Sec>
      <Sec title="Was hält der Sockel?">
      <ul>
        <li><strong>Orden und Sockel</strong> (seit 1.99): Der Orden ist dein Fokus, der Sockel hält alles andere. Jede Woche prüft die App, ob der Orden eine Fähigkeit schon trainiert; nur was fehlt, kommt dazu. Die Übungen des Ordens bleiben alle stehen, der Tag darf dafür etwas länger werden. Der frühere Schwerpunkt entfällt. Hast du in einer laufenden Phase von Hand einen gewählt, bleibt er bis zu ihrem Ende.</li>
        <li><strong>Ausdauer:</strong> eine ruhige Einheit ab 30 Minuten, meist als Fahrtspiel-Bestie. Am Tag des Fahrtspiels ist die Skill-Karte kurz, ein Satz statt zwei; ein von Hand gewählter Schwerpunkt Ausdauer ruht in solchen Wochen. <strong>Harte Einheit:</strong> mindestens fünf Minuten, meist die Bestie auf Zeit. <strong>Schnellkraft:</strong> 3 × 3 Sprünge, frisch am Anfang.</li>
        <li><strong>Skill:</strong> einmal pro Woche ein Satz je Stern-Domäne (Drücken, Ziehen, Beine, Körperbeherrschung), auf der Stufe, an der du gerade arbeitest. Zusammen etwa fünf Minuten. Was der Orden oder eine Bestie der letzten Zeit schon geübt hat, fällt weg. Das Kurzschwert bleibt, wie es ist.</li>
        <li><strong>Grundmuster:</strong> Kniebeugen, Hüftbeugen, Drücken und Ziehen waagerecht und senkrecht, Rumpf beugen und halten, Drehen und Tragen. Fehlt eines in der Woche, kommen zwei Sätze dazu, zwei Lücken am selben Tag als Superset. Übungen mit zwei Aufgaben (etwa Kettlebell-Drücken im Halbkniestand: Drücken und gegen die Drehung halten) zählen beim zweiten Muster halb und können zwei Lücken auf einmal schließen. Kraft und Muskeln hielten sich in Studien mit einer Einheit pro Woche und einem harten Satz je Übung (Spiering et al., 2021).</li>
        <li>Der Sockel ruht an Kurz-, Leise- und Schonend-Tagen, in Entlastungs- und in Zwei-Tage-Wochen.</li>
      </ul>
      </Sec>

      <Sec title="Wie spart die App Zeit?">
      <ul>
        <li><strong>Supersets</strong> (seit 1.99): Zwei Ergänzungsübungen, die sich nicht in die Quere kommen, laufen im Wechsel: Gegenspieler, Ober- und Unterkörper oder zwei Kabelübungen an derselben Station. Kein Satz und keine Wiederholung fällt weg. Nie im Superset: die erste Kraftübung, zwei Griffübungen (Ausnahme: Wrist Curls neben Rudern), zwei verschiedene Geräte, zwei Langhanteln, im Gym Rack und Klimmzugstange zusammen. Zwei Grundübungen nur, wenn eine weniger belastet, mit 30 s Pause dazwischen (seit 2.1).</li>
        <li><strong>Pause im Superset</strong> (seit 2.0): Sie wirkt kurz, oft nur 30 s. Jede Übung bekommt trotzdem ihre volle Pause, denn während der Partner dran ist, ruht sie. Im Vergleich brachten Supersets gleich viel Kraft und Muskel wie Sätze nacheinander, in kürzerer Zeit; sie fühlen sich dafür anstrengender an (Zhang et al., 2025).</li>
        <li><strong>Lange Tage:</strong> Ab 60 Minuten bekommt auch eine Hauptübung eine kleine Übung in ihre Pause, und mittelschweres Drücken und Ziehen läuft im Wechsel. Zwei schwere Grundübungen nie. Die Pause jeder Übung bleibt gleich lang. Eine Übung darf dafür auf ihre Kabelvariante wechseln.</li>
        <li><strong>Ausgleich zwischen den Tagen:</strong> Ist ein Tag nach deinem gelernten Tempo deutlich länger als ein anderer, wandern bis zu zwei Ergänzungen auf den kürzeren. Drücken bleibt bei Drücken, Ziehen bei Ziehen, Beine bei Beinen; Rumpf, Waden und Unterarme passen überall. Nur dorthin, wo dieselbe Übung geht. Einzelne Übungen legt der Orden fest auf einen Tag, sie wandern nie.</li>
        <li>Eigene Supersets und getauschte Übungen gehen vor. Ein Superset lässt sich an der Übung jederzeit lösen.</li>
      </ul>
      </Sec>

      <Sec title="Woher kommen die Übungen eines Ordens?">
      <ul>
        <li><strong>Pools</strong> (seit 2.0, zuerst bei Kensei): Eine Stelle im Orden beschreibt die Aufgabe, etwa „Drücken flach“. Dafür gibt es einen Pool passender Übungen. Die Übung des Ordens steht vorn. Fehlt am Ort das Gerät, kommt die nächste, die dort geht.</li>
        <li><strong>Abwechslung:</strong> Hast du eine Übung viele Wochen trainiert, rückt sie beim nächsten Ordensstart nach hinten und kommt später wieder. Kleine Übungen wechseln früher als Hauptübungen, schwere Grundübungen in Kraft-Orden am spätesten. Wie schnell, ist ein gesetzter Wert, kein Studienergebnis.</li>
        <li><strong>Innerhalb einer Phase bleibt alles gleich</strong>, damit du dich steigern kannst. „Übung tauschen“ zeigt den ganzen Pool.</li>
        <li>Sehr schwere Übungen schlägt die App erst vor, wenn du die Vorstufe geschafft hast. Von Hand wählen kannst du sie immer.</li>
        <li><strong>Zwei Aufgaben auf einmal:</strong> Übungen wie Renegade Rows trainieren zwei Muster. Orden für Kondition, Athletik und Skill bevorzugen sie, Muskel- und Kraft-Orden nehmen sie nur als Ersatz oder wenn die Zeit knapp ist.</li>
      </ul>
      </Sec>

      <Sec title="Was ist Reps for Time?">
      <ul>
        <li>Sind in der Woche noch Sätze offen, etwa weil etwas ausgefallen ist, endet der letzte Tag mit einer Übung auf Zeit. Die Menge ist die Zahl der offenen Sätze mal dein Päckchen, also das, was du am Stück schaffst. Beispiel: drei offene Sätze und 25 am Stück ergeben 75.</li>
        <li><strong>Päckchen und Last</strong> (seit 2.2): Nach der Zeit fragt die App, wie oft du absetzen musstest. Ein Päckchen soll zwischen 5 und 30 Wiederholungen liegen, denn sehr leichte, sehr lange Sätze sind für Muskeln zu wenig Last. Schaffst du mehr als 30 am Stück, kommt beim nächsten Mal mehr Gewicht oder eine schwerere Übung, nicht mehr Sätze.</li>
        <li><strong>Drei Stufen</strong> (seit 2.0), etwa Push-Ups im Knien, Push-Ups oder Diamond Push-Ups, Archer Push-Ups. Kraft- und Skill-Orden nehmen das Schwerste, das bei dir sitzt, Muskel-Orden die Mitte, Kondition und Ausdauer das Leichte mit vielen Wiederholungen. Bei hoher Alltagslast eine Stufe leichter.</li>
        <li>Eine schwere Übung kommt erst, wenn du sie schon mehrmals am Stück geloggt hast. Was in den letzten vier Reps for Time dran war, macht Pause. Nicht nach einer Bestie auf Zeit und nicht, wenn der Tag schon lang ist.</li>
        <li>Kensei hat zwei feste (seit 2.1): 50 Russian Twists bei Beine und Rumpf, 75 Push-Ups am Ganzkörpertag. Übung und Menge passen sich deinen Antworten an. Sie ersetzen dort das automatische.</li>
      </ul>
      </Sec>

      <Sec title="Was passiert beim Ordensstart?">
      <ul>
        <li><strong>Ordensstart</strong> (seit 1.51): Beim ersten Öffnen einer neuen Phase zeigt die App, was der Orden trainiert, und fragt einmal: <strong>Seiten ausgleichen</strong> ja oder nein. Mit Ja wird je Einheit eine Nebenübung für den Oberkörper und eine für die Beine einseitig (etwa Rudern mit einer Hand, Beinbeuger mit einem Bein), die Hauptübungen bleiben beidseitig. Schwächere Seite zuerst, die stärkere macht nicht mehr Wiederholungen. Kurzhantelübungen trainieren jede Seite ohnehin für sich. Einseitig baut Kraft ähnlich gut auf wie beidseitig (Speirs et al., 2016); ob kleine Seitenunterschiede die Leistung bremsen, ist nicht klar belegt (Bishop et al., 2018). Das lässt sich im Plan bei der Phase ändern.</li>
        <li><strong>Skill-Orden</strong> (Acrobat, Huntsman): Die Skill-Karte übt die Dimension des Tages (Ziehen-Tag Ziehen, Drücken-Tag Drücken), höchstens zwei Karten; Tage ohne Angabe üben die schwächste. Drücken hat seit 1.68 einen fünften Stern: Tuck Planche Push-Up × 5 und Wall Handstand Push-Up (Deficit) × 5.</li>
      </ul>
      </Sec>
      <Sec title="Wann wähle ich Überschuss, Erhaltung oder Defizit?">
      <ul>
        <li>Jeder Fokus trägt einen Kalorien-Modus. Die Rangfolge: Last zuerst — kein Defizit bei hoher Last, und mittlere Last zählt nach acht Wochen ohne ruhigen Abschnitt als hohe (Dauerlast). Dann der Kalender: im Winter Überschuss für Aufbau, im Sommer Defizit-Fenster. Auf Reisen Erhaltung, kohlenhydratbetont — dazu passt Athletik. Zuletzt der Grundmodus des Zeichens.</li>
        <li>Du kannst den Modus je Fokus im Assistenten oder je Phase im Phasenblatt ändern; die App zeigt Konflikte als Symbol, sie sperrt nichts.</li>
        <li><strong>Im Defizit ist Halten das Ziel.</strong> Schaffst du eine Übung mit demselben Gewicht und denselben Wiederholungen wie beim letzten Mal, steht an der Karte ein grünes „gehalten“; der Wochenrückblick zählt gehaltene Übungen mit. Gibt eine Kernübung zweimal in Folge nach, steht im Stand ein sachlicher Hinweis — einzelne schwache Tage bleiben still, und die App ändert nichts von selbst.</li>
      </ul>

      </Sec>
      <Sec title="Was soll ich heute essen?">
      <ul>
        <li>Wählst du im Phasenblatt einen Kalorienmodus (Überschuss, Erhaltung, Defizit), zeigt die App das 80/20 der Ernährung für den Orden: im Phasenblatt und unter Heute, wenn du unter dem Ordensnamen auf den Kalorienmodus (etwa „Überschuss ⓘ“) tippst.</li>
        <li>Orden: Ziel des Ordens, Kalorien über oder unter Erhaltung, Eiweiß in g pro kg Körpergewicht, Fett-Untergrenze, ein Satz zur Ausrichtung (etwa Lean Bulk im Slayer). Die Zahlen rechnet sie mit deinem Körpergewicht.</li>
        <li>Tag: Kraft-, Konditions- oder leichter Tag; wann Kohlenhydrate und Eiweiß hinkommen und wie viel du trinkst (etwa 2 L plus 0,75 L je Trainingsstunde).</li>
        <li>Salz nennt die App nur an Tagen über einer Stunde oder wenn du stark schwitzt (Thomas et al., 2016); sonst reicht, was du ohnehin isst.</li>
        <li>Kalorien zwischen Trainings- und Ruhetagen zu verschieben ist praktisch, aber kaum belegt — entscheidend ist der Wochenschnitt. Grundlagen: Iraki et al., 2019; Morton et al., 2018; Helms et al., 2014; Thomas et al., 2016; EFSA, 2010.</li>
      </ul>
      </Sec>
      <Sec title="Was sind Messpunkte?">
      <ul>
        <li>Seit 1.53 gibt es keine Testwochen mehr und keine Zuspitzung davor: Zwei Wochen ohne Fortschritt sind zu teuer. Getestet wird mitten im Training, und nur, was das Log nicht schon misst. Kraft, Kraftausdauer und Bestienzeiten liest die App laufend aus deinen Einträgen.</li>
        <li><strong>Alle vier Wochen:</strong> Standweitsprung frisch nach dem Warm-up (bester von drei), an Tagen mit Sprintstrecke stattdessen 30 m Sprint; Burpees 1 Minute vor dem Cool-down; der Pulstest — nur mit Brustgurt (Schalter am Ort): 10 Minuten Rudergerät bei fester Wattzahl, mittlerer Puls der letzten 5 Minuten. Er kommt nicht von selbst; ist er fällig, bietet die Bestienkarte an, die Bestie heute dafür zu tauschen. Sinkt er, ist die Grundlage besser (Buchheit, 2014).</li>
        <li><strong>Alle acht Wochen:</strong> 2000 m Rudern all-out am Concept2 im Studio. Daraus schätzt die App deine VO₂max nach der Hagerman-Formel (Watt × 12,9 + 382 ml/min, geteilt durch dein Gewicht) — ein Verlauf, keine Labormessung.</li>
        <li><strong>VO₂max aus dem Puls</strong> (seit 1.99): Stand › Leistung › VO₂max. Aus Ruhepuls und Maximalpuls entsteht ein Schätzwert (15,3 × Maximal- ÷ Ruhepuls; Uth et al., 2004). Gut für den Verlauf zwischen den Tests, kein Ersatz: Der Faktor stammt von gut trainierten Männern.</li>
        <li><strong>Beweglichkeit, alle vier Wochen</strong> (seit 1.60), seit 1.70 als Messpunkt vor dem Cool-down, wenn das Gewebe warm, aber noch nicht gedehnt ist: Back-Saver Sit-and-Reach und Back-Scratch, je Seite. Beide Seiten werden gespeichert, kein „bester Wert“; beim Back-Scratch sagst du dazu, welche Hand nicht weiterkam (oben: Arm über Kopf; unten: Hand hinter dem Rücken). Allein messen: Handtuch zwischen den Händen, aufeinander zu wandern, Stelle mit den Daumen markieren, danach am Tuch messen.</li>
        <li>Je Einheit höchstens ein Messpunkt am Anfang und einer am Ende; an Kurztagen und in Entlastungswochen keiner am Ende. Weitsprung und Sprint nicht an Tagen mit „Leise“ oder „Kein Platz“. Der Mülleimer löscht ihn nach einer Rückfrage für heute, die nächste Einheit fragt wieder; er fällt aus der geschätzten Dauer. Abgehakt klappt die Karte nach ein paar Sekunden ein.</li>
        <li>Messpunkte sind Wirkung, nicht Wertung: Sie steuern leise, wie trainiert wird (Zonen aus dem 2k, Sprungdosis, längere Halte für die engere Seite). Ihre Werte stehen seit 1.94 im Stand unter „Leistung“, direkt unter dem Jahresnetz: jede Größe, für die es eine Norm gibt, mit Bronze, Silber und Gold für dein Geschlecht und Alter (Sportabzeichen-Stufen oder etwa P45, P70, P90 der Perzentil-Normen). Ohne Wert steht da, woher er kommen wird. Seit 1.97 läuft ein fälliger Messpunkt möglichst im Training mit: Weitsprung ersetzt den ersten Satz einer Sprungübung, Crunches den einer Rumpfbeugeübung (z. B. Hanging Leg Raise), der Medizinball-Stoß den eines Wurfs. Die Satzzahl bleibt gleich. Vor einem Kontrastpaar steht der Test als einzelner loser Satz, mechanische Dropsätze tragen ihn nie. Kommt die passende Übung erst später in der Woche, wartet der Test; nur ohne passende Übung steht er für sich. Damit das klappt und die Schnellkraft bleibt, bekommt jede Woche ohne Sprünge, Würfe oder Sprints einmal 3 × 3 Sprünge (Broad Jump und Squat Jump im Wechsel) an den Anfang des kürzesten Tages. Seit 1.95 hat jede Norm einen Messpunkt (alle acht Wochen): Der Cooper-Test (ohne Laufstrecke 2k Rudern, beide schätzen die VO₂max, einer genügt) steht vor einer Grundlageneinheit, die dafür kürzer wird, so dass das Wochenvolumen bleibt („Heute ohne Test“ stellt die volle Einheit her), 500 m Rudern kommt direkt vor die Bestie des Tages, Medizinball und Hochsprung (nur mit Anlage) frisch nach dem Warm-up, Crunches im 40-BPM-Takt am Ende.</li>
      </ul>
      </Sec>
      <Sec title="Was zeigen die Achsen?">
      <ul>
        <li>Sieben Achsen mit festem Symbol und fester Farbe: Muskel, Kraft, Schnellkraft, Kondition, Ausdauer, Skill, Beweglichkeit. Das Profil eines Ordens rechnet die App aus seinem Inhalt — wie viel Trainingszeit der Woche auf jede Achse fällt —, nicht aus seinem Etikett. Die Schnellkraft umfasst nach dem klassischen Modell (Bührle/Schmidtbleicher) Anfangs-, Explosiv- und Reaktivkraft; Ansage-Drills (Reaktion auf Zuruf) zählen dorthin, ruhige Atem- und Meditationsblöcke auf keine Achse.</li>
        <li>Heute zeigen die Symbole, worauf die Einheit zielt. Im Almanach hat jeder Orden seine Balken, im Jahr jede Phase ein Farbband und oben „Bisher im Jahr“. Der Stand ist seit 1.58 eine Landkarte: Antippen einer Achse klappt alles auf — die Uhr (Tage seit dem letzten Reiz, Budget), den Test (Punkte ≈ Perzentil der Altersnorm, ~ Schätzung, Pfeil seit dem Test davor) und die geplanten Wochen des nächsten halben Jahres. Seit 1.94 ist der Stand einfacher: oben das Jahresnetz, darunter die Leistung gegen Normen, dann Befinden, letzte Woche und der Verlauf. Die Achsen-Details und das Volumen Soll-Ist sind entfallen.</li>
        <li>Lockere Ausdauer läuft auch im Muskelaufbau und in der Kraft mit, als ruhige Einheit des Sockels: Sie stört dort im Mittel kaum (Schumann et al., 2022), am selben Tag am besten nach dem Krafttraining (Murlasits et al., 2018).</li>
      </ul>
      </Sec>
      <Sec title="Wie lief eine Testwoche (bis 1.52)?">
      <ul>
        <li>Getestet wird nur, was das Training nicht selbst misst (seit 1.47): <strong>Park</strong> – Excalibur (Sprint, 5-10-5, Standweitsprung, Hochsprung, Medizinballwurf) und direkt danach Joyeuse (Cooper-Test); <strong>Studio</strong> – Balmung (Körpergewicht, Burpees 1 Min, 500 m Rudern); <strong>Zuhause</strong> – Arondight (eine Bestie auf Zeit). Draußen und Rudergerät liegen nie am selben Tag. Kraft und Kraftausdauer liest die App laufend aus deinem Log, Beweglichkeit halten Warm-up und Cool-down. Ohne Medizinball im Profil des Park-Tags entfällt der Wurf von selbst – einen gleichwertigen Ersatz gibt es nicht.</li>
        <li>Ein Testtag läuft wie eine Einheit: ein Warm-up zum Abhaken für den ganzen Tag, die Cups, am Ende das Cool-down. Hinweise (i) und der Erzähler (Feder) liegen hinter Symbolen.</li>
        <li><strong>Cups nachholen:</strong> Versäumte Tests ließen sich im Almanach unter „Cups“ jederzeit nachholen — die jüngste Testwoche mit offenen Cups, ohne Warm-up und Cool-down, unter Alltagsbedingungen. Ein Wert ersetzte wie in der Testwoche den alten („Korrigieren“), „Auslassen“ galt auch hier; WHO-5 und das Urteil des Turniers blieben der Testwoche selbst vorbehalten. Der Reiter ist vorerst ausgesetzt (seit 1.55) und kann später zurückkommen.</li>
        <li><strong>Testwoche abschließen:</strong> Sind alle Cups verdient oder ausgelassen, die Woche läuft aber noch? „Testwoche abschließen“ am Ende der Woche beendet sie gestern — der folgende Orden beginnt sofort, als Anlaufwoche mit den Einheiten ab heute. Offene Cups blieben im Almanach nachholbar (der Reiter ist vorerst ausgesetzt, siehe oben), das Urteil des Turniers gibt es nur in der Testwoche selbst; die Daten lassen sich im Phasenblatt zurücknehmen.</li>
        <li>Jeder Test hat <strong>einen</strong> Versuch: aufgewärmt ist der erste meist der beste. Sprints, Sprünge und Würfe gehen vorher im Warm-up ein-, zweimal locker. Gespeichert oder ausgelassen klappt der Test nach kurzer Zeit ein wie eine Übung; antippen öffnet ihn, „Korrigieren“ ersetzt den Wert dieser Woche (auch die Bestie auf Zeit: erneut speichern). „Auslassen“ für Tests ohne Material, auch für die Bestie auf Zeit.</li>
        <li>Tests auf Zeit haben einen <strong>Timer</strong>: „▶ Timer“, dann 4 s, um in Position zu kommen, dann läuft die Zeit. Bei fester Dauer (Burpees 1 Min, Cooper 12 Min) stoppt er von selbst, dann trägst du das Ergebnis ein.</li>
        <li>Ein Cup ist erst verdient, wenn jeder seiner Tests einen Wert hat oder ausgelassen ist; erst dann gibt es das Urteil des Turniers. Abschließen musst du einen Testtag nicht: Jeder Wert ist sofort gespeichert, sind alle Cups des Tages durch, steht „Testtag geschafft“ da.</li>
        <li>Ältere Testwerte (5RM, Klimmzüge, Liegestütze, Dead Hang, Wall Sit) bleiben im Verlauf der Übungen (Almanach › Übungen, markiert als „Test“).</li>
        <li>Oben in der Testwoche zeigt › die erste Woche des nächsten Ordens als Vorschau; ‹ führt zurück.</li>
        <li>Unter jedem Testtag steht die Tagesbilanz, sobald ein Wert gespeichert ist: Wert, Punkte gegen die Altersnorm (0–100, etwa ein Perzentil) und der Vergleich mit deinem letzten Test. So weißt du schon nach dem ersten Cup, wo du stehst.</li>
        <li>Ist jeder Cup eingetragen (oder die Woche vorbei), steht oben das Ergebnis der Testwoche: Bereiche gegen die Norm, was besser wurde, beim Erzähler der Ausgang des Turniers. Darunter „Orden nach Schwachstellen optimieren“: öffnet „Jahr planen“ mit den Defiziten aus den Tests. Die ausführliche Auswertung mit Vorschlägen bleibt darunter aufklappbar.</li>
        <li><strong>Zuspitzung</strong> in der Woche davor: Sätze auf etwa 60 % (aufgerundet, mindestens zwei), Gewichte und Wiederholungen bleiben, keine Satzende-Techniken, Bestien eine Klasse kürzer; Sprünge und Sprints bleiben vollständig — wenige, frische Versuche. So kommst du ausgeruht, aber nicht eingerostet in die Tests. Volumen runter, Intensität halten: So brachte ein Tapering in einer Meta-Analyse die größten Leistungsgewinne (Bosquet et al., 2007) — untersucht vor allem an Ausdauersportlern; für Krafttests ist die Übertragung plausibel, aber weniger belegt. Gilt in jeder Phase gleich, damit Testwochen vergleichbar bleiben.</li>
        <li>Nach der Testwoche kommt keine eigene Entlastung und kein „Willkommen zurück“: Die Testwoche ist die Pause.</li>
        <li>Für den Normvergleich braucht die App Geburtsjahr und Geschlecht (Setup › Profil) und dein Körpergewicht aus dem Balmung-Cup. Normen gibt es noch nicht für jedes Alter; dann zählt nur dein eigener Verlauf.</li>
      </ul>

      </Sec>
      <h2 className="help-cat">Stand und Rückblick</h2>
      <Sec title="Was zeigt der Stand?">
      <ul>
        <li><strong>Laufender Stand</strong> (seit 1.47): Kraft und Kraftausdauer misst dein Training selbst, nicht die Testwoche. Nach jeder Einheit schätzt die App je Übung mit Gewicht das Maximum (Epley, Sätze bis 12 Wiederholungen) und zeigt es gegen deinen eigenen Bestwert, ohne Norm – so verfälscht ein Wechsel zwischen Maschine und freier Übung nichts. Für die Kraftausdauer rechnet sie Liegestütze und Zugübungen in Liegestütz- bzw. Klimmzug-Äquivalente um (Leiterstufen und Weste eingerechnet) und vergleicht sie mit den Sportabzeichen-Normen. Wie viele Wiederholungen noch drin waren, kommt aus deiner Bewertung: zu schwer 0, schwer 1, ok 2, leicht 4, sehr leicht 6. Diese Einschätzung ist ungenau, besonders weit weg vom Versagen (Halperin et al., 2022) – der Stand ist eine Schätzung, der Pfeil vergleicht mit den sechs Wochen davor.</li>
        <li><strong>Dein Jahr</strong> (seit 1.60): ein Netz aus sieben Achsen. Innen wächst, was du trainiert hast – leistungsunabhängig in Wochen: Jede erledigte Einheit zahlt ihren Anteil der Woche nach dem Inhalt ihres Ordens ein, eine Slayer-Woche mit etwa der Hälfte Muskel also eine halbe Woche Muskel. Ausfälle ziehen nichts ab, das Netz wächst nur. Jeder Orden legt einen Ring in der Farbe seiner Hauptachse darauf; der laufende ist gestrichelt („wächst gerade“). Außen gestrichelt das <strong>Jahresbild</strong>: dieselbe Rechnung mit allen geplanten Phasen, als Richtung, nicht als Soll. Antippen einer Achse zeigt, wie viel dort gewachsen ist und wo noch Raum ist. Die Idee dahinter: informierendes statt kontrollierendes Feedback (Ryan &amp; Deci, 2000).</li>
        <li><strong>Jahr gestalten</strong>: seit 1.63 in „Jahr planen“, Schritt 1 — dort ziehst du die Form, aus der die Ziele werden. Im Jahr-Reiter verformt sich das Netz sofort mit, wenn du Phasen änderst.</li>
        <li><strong>Ordensabschluss</strong>: Nach dem Ende eines Ordens zeigt eine Karte, wo er das Netz hat wachsen lassen und wo im Jahresbild noch Raum ist. Nur bei deutlicher Abweichung schlägt sie einen Orden mit derselben Hauptachse für die nächste Phase vor – übernehmen oder so lassen.</li>
        <li><strong>Details je Achse</strong> (ganz unten, aufklappbar): Bereiche, Uhr, Testwerte und Messpunkte – die Expertenansicht. Darüber der Verlauf deiner Gewichte und Bestzeiten.</li>
        <li><strong>Letzte Woche</strong>: die zuletzt abgeschlossene Trainingswoche in einer Zeile (oder die laufende, sobald sie geschafft ist) — Einheiten, verdichtet (freier Tag mit Ausgleich) oder entfallen, Befinden und gesteigerte Gewichte. Antippen zeigt jede Einheit mit Tag, Dauer und Befinden. Nichts zum Abhaken, kein Zähler.</li>
        <li><strong>Sätze diese Woche</strong> (seit 1.99): harte Sätze je Bewegungsmuster, erledigt und geplant. Dieselbe Liste steht im Almanach bei jedem Orden. Sprünge, Bestien und Schwert zählen extra. Je Muskel rechnet die App im Hintergrund weiter und steuert damit Bestien und Sätze.</li>
        <li>Setup liegt jetzt oben rechts hinter dem Regler-Symbol.</li>
      </ul>

      </Sec>
      <Sec title="Wozu frage ich nach dem Befinden?">
      <ul>
        <li>Am Ende jeder Einheit, im Cool-down, fragt die App: „Wie hat sich die Einheit angefühlt?“ — auf der Feeling Scale von −5 (sehr schlecht) über 0 (neutral) bis +5 (sehr gut) (Hardy &amp; Rejeski, 1989). Freiwillig; ohne Wahl wird nichts gespeichert. Wie sich Training anfühlt, sagt das Dabeibleiben besser voraus als jeder Vorsatz (Ekkekakis et al., 2011).</li>
        <li><strong>Wohlbefinden (WHO-5)</strong> alle zwei Wochen: in Woche 2, 4, 6 … eines Ordens, sobald alle Einheiten der Woche erledigt sind, erscheinen unter der letzten Einheit fünf Fragen zu den letzten zwei Wochen („Diesmal nicht“ überspringt). Die Auswertung der Testwoche nimmt den jüngsten Wert der vier Wochen davor; unter 52 setzt der Vorschlag auf Erholung.</li>
        <li>Im Stand zeigt die Karte „Befinden“ das Mittel der letzten vier Wochen (unter −1 zäh, bis +1 neutral, darüber gut) und je Tag der laufenden Phase die letzten sechs Werte. Fühlt sich ein Tag dreimal in Folge zäh an, steht ein Hinweis da. Die App ändert dabei nichts von selbst; kürzen oder tauschen kannst du unter „Anpassen“.</li>
        <li>Im King wirkt das Befinden zusätzlich: Zweimal hintereinander −1 oder schlechter, und die nächste Bestie fällt eine Klasse leichter aus.</li>
      </ul>

      </Sec>
      <Sec title="Was zeigen die Bereiche?">
      <ul>
        <li>Neun Bereiche — Kraft, Muskel, Schnellkraft, Kraftausdauer, Intervalle, Grundausdauer, Beweglichkeit, Sehnen, Skill — mit einem Zustand: <strong>gut</strong>, <strong>bald</strong> oder <strong>fehlt</strong>. Seit 1.58 stehen sie in der Achsen-Landkarte des Standes als Unterzeilen unter ihrer Achse (und in „Jahr planen“, Schritt 3); das Symbol links neben „Jahr planen“ zählt „bald“ und „fehlt“ und führt zum Stand.</li>
        <li>Dahinter stehen zwei Messungen (im Klapp-Detail der Achse): wie lange der letzte Reiz her ist (Schnellkraft hält etwa eine Woche, Kraftausdauer und Intervalle zwei, Grundausdauer, Beweglichkeit und Sehnen drei, Kraft und Muskel einen Monat) und wie viele Wochen das nächste halbe Jahr den Bereich trägt (Hauptziel voll, Nebenziel halb; Richtwert vier).</li>
        <li>„fehlt“: keine Woche im Plan. „bald“: fällig, noch nie trainiert, knapp im Plan oder bald fällig. Muskel und Sehnen haben keinen Richtwert.</li>
        <li>Was „bald“ oder „fehlt“ ist, ziehen die Vorschläge: Fokus und Orden bevorzugen, was es hält. Darunter steht, womit du einen Bereich ohne Umplanen bedienst.</li>
        <li>Abwechslung: Kein Hauptziel mehr als zweimal in Folge (ein Fokus zählt als einer) — Harlequin unterbricht die Reihe. Alles bleibt Hinweis, nichts wird gesperrt.</li>
      </ul>

      </Sec>
      <h2 className="help-cat">Sonstiges</h2>
      <Sec title="Wer ist der Aschekurier?">
      <ul>
        <li>Unter Setup › Erzähler einschalten. Ein Flugblatt berichtet über jeden Orden: ein Widersacher als Endgegner, die Bestien sind sein Gefolge. Die Ausgabe der Woche öffnet das kleine Feder-Logo in der Ordenskarte auf <em>Heute</em> (ein Punkt heißt: neue Ausgabe), alle Ausgaben stehen im Log, am Ende eine Sonderausgabe.</li>
        <li>Einheiten treffen den Widersacher. Volle Wochen, Bestzeiten und mehr Gewicht treffen zusätzlich, einer davon doppelt (die Schwachstelle). Den W20 wirfst du selbst für den Widersacher und trägst ihn in der Wochenausgabe ein; die Zahl bleibt stehen. Der Wurf allein trifft nie: Erst die volle Woche danach ist die Antwort – nach einer Zwanzig trifft sie doppelt so hart. Besiegte Widersacher stehen in der Galerie im Log, entkommene kehren in einem späteren Orden derselben Szene zurück.</li>
        <li>Ruhige Wochen kosten nichts. Der Widersacher fällt nie vor dem letzten Akt; mit etwa 90 % der Einheiten ist er besiegt, sonst entkommt er gezeichnet.</li>
        <li>Die Testwoche wird zum Turnier der Klingen. Jede Klinge muss neu verdient werden: besser, gehalten (im Messfehler) oder diesmal nicht.</li>
        <li>Eigene Welt: eine JSON-Datei im Aufbau von <code>data/narrative/generic.json</code> unter Setup › Erzähler laden. Sie bleibt auf dem Gerät und in deiner Sicherung.</li>
      </ul>

      </Sec>
      <Sec title="Wo liegen meine Daten und wie sichere ich sie?">
      <ul>
        <li>Alles bleibt auf diesem Gerät, in diesem Browser (lokaler Speicher). Dein Trainingslog liegt nicht im Code-Repository und wird nirgends hochgeladen. Öffne die App immer auf demselben Weg (am besten über das Symbol auf dem Startbildschirm).</li>
        <li>Im Stand: „Sätze diese Woche“ zählt harte Sätze je Bewegungsmuster, geplant und erledigt, ohne Wertung. „Verlauf“ zeigt jede Übung und Bestie über die Zeit.</li>
        <li>Nach 10 Tagen oder mehr ohne Training läuft die erste Woche automatisch mit −1 Satz und etwas leichteren Gewichten.</li>
        <li>Automatische Sicherung (Setup › Sichern und Wiederherstellen, Standard wöchentlich): Nach einer abgeschlossenen Einheit legt die App order-sicherung.json in den Download-Ordner. Am Rechner kannst du stattdessen eine feste Datei wählen, die bei jeder Einheit überschrieben wird. Browserdaten löschen trifft diese Dateien nicht.</li>
        <li>Wiederherstellen: Einrichtung › „Schon mal eingerichtet?“ › Sicherung laden, dann die neueste Datei wählen.</li>
      </ul>
      </Sec>
      <Sec title="Worauf stützt sich die App?">
      <p className="muted small">Quellen der App: {REFS.refs.length} · geprüft {REFS.checked.split("-").reverse().join(".")}</p>
      <ul className="refs small">
        {REFS.refs.map((r) => <li key={r.short}>{r.text} <a href={r.url} target="_blank" rel="noreferrer">Link</a></li>)}
      </ul>

      </Sec>
    </div>
  );
}

