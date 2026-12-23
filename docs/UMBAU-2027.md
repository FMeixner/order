# Umbau 2027 (Vorgabe, Friedrich, 22.12.2026)

Gesammelte Wünsche vom 22.12.2026, mit Befund und Vorschlag. Ein Paket je Release; Entscheidungen von Friedrich stehen je Paket unter „Offen“. Erledigtes mit Version und Datum abhaken.

Reihenfolge nach Wirkung: A (Cardio-Erhalt) betrifft fast jeden Orden; F (Freelancer) baut auf den Pool-Slots auf (`docs/POOL-SLOTS.md`, Pakete 2–4) und kommt danach.

---

## A. Cardio-Erhalt in jedem Orden

**Ziel:** Jeder Orden erhält jede Fitness-Komponente mindestens. Für Cardio heißt Erhalt: eine Einheit pro Woche mit 30–40 Minuten zusammenhängender Ausdauerarbeit. Das muss kein Zone-2-Lauf sein: ein 30–35-Minuten-AMRAP aus leichten Übungen (Galpin-Stil, etwa Kniebeugen mit leerer Stange, Liegestütze, Rudern) oder eine Fahrtspiel-Bestie zählen auch.

**Befund (4-Tage-Woche, ohne Bonustag und automatischen Schwerpunkt; Minuten nach `roleAxes`):**

| Orden | Ausdauer + Kondition je Woche | längste Einheit |
|---|---|---|
| Harlequin | 0 | – (Wochenorden, wechselt) |
| Knight, Scout, Herald, Barbarian, Kensei, Mercenary | 6 | 6 (eine Bestie) |
| Dancer | 9 | 9 |
| Smith, Olympian | 10 | 10 |
| Alchemist, Skirmisher | 11 | 6 |
| Paladin, Slayer, Monk | 12–13 | 6–13 |
| Pugilist, Assassin, Acrobat, Huntsman | 15–25 | 9–16 |
| Outrider, Conqueror, King, Troubadour, Gladiator, Pilgrim | 79–130 | 38–60 ✓ |

19 von 25 Orden erreichen keine 30-Minuten-Einheit.

**Vorschlag:** Regel in der Engine statt Handarbeit in 19 Ordensdateien. Fehlt einer Woche eine Einheit mit ≥ 30 Minuten Ausdauer/Kondition, setzt `focusFor` einen Block „Cardio-Erhalt“ (30–40 Min) ein: Fahrtspiel-Bestie, Galpin-Zirkel oder ruhiger Lauf/Rad/Rudern, nach Ort. Das Reinheits-Gate zählt den Block nicht (wie die Bestie: Prise, nicht Etikett).

**Entschieden (Friedrich, 22.12.2026): (c)** – die Bestie eines Tages wird zur langen Fahrtspiel-Bestie. ✓ 1.93.0 (22.12.2026): `cardiokeep.ts`, Prüfung über die Achsenminuten je Rolle (Ausdauer + Kondition ≥ 30), Ziel ist der kürzeste offene Tag mit Bestie, ohne Bestie ans Ende des kürzesten Tages; Zeitfenster wächst mit.

## B. Fahrtspiel-Bestien

**Befund:** 20 Bestien dauern ≥ 20 Minuten. Ruhiger Grundcharakter haben Werwolf, Perchta, Sila, Erlkönig, Grendel, Vampir, Alû. Keine ist ausdrücklich als Fahrtspiel gebaut, und fast alle laufen „auf Zeit“, was den Puls nach oben treibt.

✓ 1.93.1: sieben vorhandene Laufbestien geprüft, sechs taugen im Grundtempo (Tatzelwurm, Wolpertinger, Barghest, Erlkönig, Grendel, Alû; Burak zu lang); neu nur vier für Orte ohne Laufstrecke (Nebelfrau, Elmsfeuer, Lahmu, Basmu). Zuvor: erste fünf Fahrtspiel-Bestien in 1.93.0 (`fahrtspiel: true` in `beasts.json`, nur im Cardio-Erhalt). Offen: Umbau der ruhigeren Bestien, Galpin-Zirkel mit leichter Langhantel.

**Vorschlag:** Neue Bestienart `pace: "fahrtspiel"`: Grundtempo im Gesprächsbereich, einzelne markierte Spitzen (Sprint, Burpees, Sprünge) von 10–30 s, keine Bestzeit, sondern Zeitfenster. Bausteine: Bewegungskompetenz (Crawls, Lunges, Liegestütze in ausreichender Zahl, Rudern am Band), wenig High-Impact. Kandidaten zum Umbau: Werwolf, Perchta, Sila, Erlkönig, Grendel. Neue Galpin-Zirkel mit leichter Last. Diese Bestien sind der natürliche Inhalt für A.

## C. Reps for Time

✓ 1.99.0, ausgebaut in 2.0.0 (Friedrich, 23.12.2026): Übungen in drei Stufen je Muskel in `data/modules/rft.json`, Stufe nach Ziel des Ordens und Können, Menge nach offenen Sätzen × eigener Portion, die letzten vier pausieren. Handstand Push-Ups bewusst nicht. Das ersetzt `forTime` und die festen Mengen 25/50/75/100.

**Zweck:** offene Sätze der Woche ausgleichen; zugleich ein Schnelligkeits-Touchpoint (zwei Speed-Elemente pro Woche sind erwünscht).

- Menge aus den offenen Päckchen der Woche, aufgerundet auf 25 / 50 / 75 / 100 … (Setzung). Beispiel: 4 offene Rumpf-Sätze → „50 Jackknives for time“.
- Immer das letzte Element des Tages (vor dem Cool-down): kurz, überschaubar, Pump, gutes Ende.
- Nur für Übungen, die unter Ermüdung sicher und sinnvoll schnell gehen. Nie für Übungen, deren Wert die Kontrolle ist: Dead Bug, Pallof Press, Halte- und Anti-Rotationsübungen, schwere Grundübungen, Olympic Lifts. Umsetzung als Freigabe je Übung (`forTime: true` in `exercises.json`), nicht als Ausschlussliste.
- Technik geht vor: Haken je Runde; „unsauber“ beendet die Wertung.
- Concurrent-Training-Effekt ist bei 2–3 Minuten vernachlässigbar (Friedrich).

## D. Satzanker (zurückgestellt)

Heute gilt etwa 10 harte Sätze je Muskel und Woche (`AGENTS.md`, „Gestaltung von Orden“). Idee: nach Trainingsniveau staffeln oder schrittweise steigern. Zurückgestellt bis nach C.

## E. Compound-Vorrang in den Pools

Rangregel für Pools (ergänzt `docs/POOL-SLOTS.md`): tiefe Dehnung → beidseitig → **mehrgelenkig vor Isolation**. Isolationsübungen (Trizeps-Extensions, Rear Delt Flys, Curls) sind Ergänzung und werden zweitrangig befüllt. Nischenübungen (Wrist Curls, Wadenheben) fallen als Erste weg, wenn der Wochenplan Griff (Pull-Ups, Carries) und Waden (Sprünge, Sprints, Jumping Lunges) schon über Grundübungen trainiert. Besonders für Orden mit Richtung Functional Fitness.

- Tag `compound` je Pool-Mitglied; Muskelanteile aus `muscles.json` (Upright Rows seit 1.92: Schultern 1, Trapez 0,5, Bizeps 0,5).
- Prüfen: Kensei führt DB Wrist Curl und Single-Leg Calf Raise; beide sind Kandidaten zum Streichen, sobald Griff und Waden über Grundübungen abgedeckt sind.

## F. Freelancer

✓ 2.5.0 (`freelance.ts`). Entschieden (Friedrich, 23.12.2026): freie Tage aus den Pools, Sporttermine mit Körperkarte, Warm-up und Cool-down an festen Tagen abschaltbar.

**Idee:** Ein Orden aus 1–4 selbst gebauten Einheiten (etwa aus dem Personal Training), die Vorrang haben. Die App füllt die übrigen Tage so auf, dass die Ziele der Woche erreicht werden.

1. **Feste Einheiten bauen:** wie Warm-up/Cool-down bearbeiten, „+ Übung hinzufügen“ aus dem Katalog, Sätze/Wiederholungen je Übung. Gespeichert als eigene Rollen des Nutzers (nicht im Repo).
2. **Kurz-Wizard:** zeigt, was die festen Einheiten schon trainieren (Achsen: Kraft, Muskel, Ausdauer …), und fragt das Ziel: Priorität 1 und 2 (Muskelaufbau, Kraft, VO2max, anaerobe Ausdauer, Beweglichkeit …).
3. **Auffüllen:** Die freien Tage werden aus den Pools befüllt (Pool-Slots, Pakete 2–4), Richtung Ziel-Achsen, mit Erholungsregeln (kein schwerer gleicher Muskel an aufeinanderfolgenden Tagen), Cardio-Erhalt (A) und Zeitfenster je Tag.
4. Feste Einheiten verändert die App nie; sie zählen voll in Volumen und Achsen.

**Abhängigkeit:** Pools auflösen und befüllen (Pool-Slots, Pakete 2–4).

## G. Orden mittendrin wechseln

✓ 1.99.0 (`switchorder.ts`). Entschieden: Der neue Orden ordnet sich in den laufenden Fokus ein; Wochenzahl und Folgeorden rechnet die App neu, trägt er das Ziel nicht, geht der Fokus mit.

Gegen Program Hopping schützt das Jahresbild; trotzdem kommt das Leben dazwischen, und Ziele ändern sich.

- Im Plan an der laufenden Phase: „Orden wechseln“ mit zwei Wegen:
  1. **Ab nächster Woche:** Die laufende Woche bleibt; die Phase endet am Sonntag, der neue Orden beginnt Montag.
  2. **Sofort:** Erledigtes dieser Woche bleibt (eingefroren wie bei 1.88), die offenen Tage bekommen die Einheiten des neuen Ordens.
- Technisch: Phase am Stichtag teilen (`stack.ts` kann teilen), zweiter Teil bekommt den neuen Orden.
- Ein Schritt Reibung statt Sperre: kurze Begründung (Freitext, optional) und ein Hinweis, wie oft im Jahr schon gewechselt wurde. Kein Verbot.

## H. Fällt aus und Band zusammenlegen (entschieden, 22.12.2026)

✓ 1.99.0 (`weekdays.ts`).

Das Anpassen-Blatt bekommt „Diese Woche: 2 · 3 · 4 Tage“ (wirkt sofort, verdichtet die offenen Tage nach den bestehenden Regeln); „Fällt aus“ und „Diese Woche nur zwei/drei Tage“ entfallen. Das Band im Setup gilt ab der nächsten Woche (1.88).

## Bibliothek (laufend)

Vorschläge mit Status „neu“ in der Tabelle „Order-Pools“ (Bioneer-Stil, Olympic Lifts, Double KB, Anti-Rotation, Sprünge, Push Press, Good Morning, Back Extension). ✓ 2.0.0: am 23.12.2026 freigegeben, 56 Übungen im Katalog.

## I. Gedankenexperiment Sockel + Fokus (Friedrich, 22.12.2026, offen)

✓ 1.99.0: Skill-Erhalt, Grundmuster, Verdichtung mit Ausgleich der Tage, Sätze je Bewegungsmuster, Schwerpunkt entfernt. 2.0.0: Pools mit Kensei als Pilot, Übungen mit zwei Aufgaben, Verdichtung ab 60 Minuten. 2.5.0: Freelancer. Offen: Pools für die übrigen Orden nach dem Pilot.

**Idee:** Ein Sockel hält alle Fitness-Komponenten auf Erhaltungsniveau. Die übrige Zeit (1–2 Stunden pro Woche) füllt der Fokus der Saison: ein Ziel, bei Hybriden höchstens zwei. Das bisherige Schwerpunkt-Konzept entfällt.

**Erhaltungsdosis (Literatur, jüngere Erwachsene):**
- Ausdauer: 2 Einheiten pro Woche, Umfang bis −33–66 % (13–26 Min je Einheit), solange die Intensität bleibt; Daten bis 15 Wochen (Spiering et al., 2021). Sprints in einer ruhigen Einheit hielten bei Elite-Radfahrern VO₂max und 20-Min-Leistung (Almquist et al., 2020) – das Fahrtspiel-Prinzip.
- Kraft und Muskel: 1 Einheit pro Woche, 1 Satz je Übung (8–12 WH, hart) hielt Kraft und Muskelmasse 8–32 Wochen; Ältere brauchen 2 Einheiten und 2–3 Sätze (Spiering et al., 2021).
- Beweglichkeit: 1× pro Woche Contract-Relax hielt den Gewinn, 3–5× steigerten ihn (Wallin et al., 1985). Hamstring-Daten mit statischem Dehnen sprechen eher für 3× pro Woche.
- Schnellkraft, Sprint, Kondition, Skill: kaum Erhaltungsstudien; geringe Menge bei hoher Intensität ist plausibel, aber eine Setzung.

**Überschlag Sockel:** 8 Grundmuster × 1–2 harte Sätze (20–35 Min) + Fahrtspiel 30 Min + kurze harte Einheit 15–20 Min + Sprünge/Sprints 5–10 Min + Beweglichkeit 10 Min (Cool-down) + Skill 10 Min ≈ 90–125 Min pro Woche, etwa 15 Elemente. Mit Fokus 1–2 h: 2,5–4 h pro Woche, bei vier Tagen 40–60 Min je Tag. Zwei Tage tragen nur den Sockel; ab drei Tagen bleibt Raum für den Fokus.

**Sätze je Bewegungsmuster statt je Muskel:** machbar als Sprache und Planungseinheit (die Pools sind schon Bewegungsaufgaben, Isolationsmuster wie Fly = horizontale Adduktion, Seitheben = Abduktion gehören dazu). Die Volumen-Dosis-Forschung zur Hypertrophie rechnet je Muskel; darum bleibt die Muskelrechnung unter der Haube als Kontrolle, Grundübungen zählen anteilig auf mehrere Muster.

**Entschieden (Friedrich, 22.12.2026):** Die Orden bleiben als kuratierte Fokus-Pakete auf dem Sockel. Das Schwerpunkt-Konzept (automatischer Schwachstellen-Slot und manuelle Schwerpunkte) entfällt.

**Entwurf:**
1. **Sockel als Deckungsprüfung je Domäne** – die Verallgemeinerung des Cardio-Erhalts (1.93): Für jede Domäne prüft die Engine, ob die Ordenswoche die Erhaltungsdosis schon trägt. Nur Lücken werden gefüllt. Ein Orden, der eine Domäne ohnehin trainiert, bekommt dort nichts dazu.
   - Ausdauer: eine Einheit ≥ 30 Min (✓ 1.93) und eine zweite kurze, harte Einheit (✓ 1.98.0, `hardkeep.ts`: die klassische Bestie auf Zeit, mindestens fünf Minuten).
   - Kraft/Muskel: jedes Grundmuster mindestens 1–2 harte Sätze pro Woche (Musterliste aus den Pools).
   - Schnellkraft: einmal pro Woche frische Sprünge, Würfe oder Sprints. ✓ 1.97.0 (`powerkeep.ts`); abweichend vom ersten Entwurf zählen die Spitzen im Fahrtspiel nicht mit, weil sie ermüdet und submaximal laufen.
   - Beweglichkeit: einmal pro Woche große Dehnungen (Cool-down zählt).
   - Skill: einmal pro Woche ~10 Min (Kurzschwert zählt).
2. **Orden = Fokus:** Hauptachse plus höchstens eine Nebenachse – das ist schon das Reinheits-Gate (1.56). Hybride sind die Orden mit zwei Zielen; mehr als zwei gibt es nicht.
3. **Schwerpunkt raus:** Schwachstellen-Slot, `sharpen`-Automatik und manuelle Schwerpunkte entfallen; Skill-Module, die zum Orden gehören (Kensei), bleiben Ordensinhalt. Migration: gespeicherte Schwerpunkt-Wahlen werden ignoriert, nicht gelöscht.
4. **Sätze je Bewegungsmuster** als Sprache in Stand und Plan; die Muskelrechnung bleibt als Kontrolle unter der Haube.
5. **Freelancer (F)** wird einfacher: Feste Einheiten zählen auf den Sockel, die freien Tage füllen Sockel-Lücken und dann die gewählten Ziele.

**Entschieden (Friedrich, 22.12.2026):**
- Sockel-Lücken kommen **zusätzlich**, der Tag darf länger werden. Ergänzungs- und Isolationsübungen des Ordens werden nicht verdrängt (keine Verwässerung).
- **Automatische Verdichtung ab 70 Minuten** (mit Warm-up und Cool-down): ohne Abstriche verdichten, etwa Supersets an derselben Station. Dafür darf eine Variante getauscht werden (DB Triceps Extension → Cable Triceps Extension, damit sie mit Cable Upright Rows zusammengeht).
- **Skill-Erhalt:** Das Kurzschwert-Modul bleibt (außer ohne Schwert). Dazu einmal pro Woche an anderer Stelle ein Satz aus jeder Stern-Domäne, die aktuelle Stufe der Leiter (Planche, Archer Pull-Up, Muscle-Up …), etwa 1 Minute je Übung, zusammen ~5 Minuten. Übungen, die ohnehin oft vorkommen (Pistol Squats in Bestien), zählen und werden ausgelassen.
- **Stand:** oben Jahresnetz, darunter Leistung gegen Normen mit Bronze/Silber/Gold aus Geschlecht und Alter, dann gesteigerte Einheiten, Befinden, Dauer. Das Volumen Soll-Ist mit Bändern und Strichen fällt weg. ✓ 1.94.0 (22.12.2026).

## J. Testen, ohne zu testen (Friedrich, 22.12.2026)

✓ 1.97.0: Weitsprung (Trägerübung in 21 von 25 Orden), Crunches, Medizinball als erster Satz einer verwandten Übung (`messkin.ts`). ✓ 1.99.0: 500 m Rudern in der harten Einheit, VO₂max aus dem Puls. Offen: Sprint. Rumpfbeugung im Sockel erhöht die Abdeckung für Crunches.


Ziel: Werte aus dem lesen, was ohnehin trainiert wird; eigene Testkarten nur, wo es nicht anders geht.
- Schon so: Kniebeuge, Bankdrücken, Liegestütze, Klimmzüge (Log).
- Vorschlag: Weitsprung, Medizinball, Crunches, 500 m Rudern als erster Satz einer Übung, die der Plan ohnehin enthält (vorhandener Dual-Use über `slot.checkpoint`, 1.82).
- Vorschlag: VO₂max aus Ruhepuls und Maximalpuls (Uth et al., 2004) als Verlauf zwischen den Tests. Faktor 15,3 stammt von gut trainierten Männern.
- 1.96: Orden ohne Grundlageneinheit in der Woche (King, Conqueror, Gladiator) haben keinen Platz für den Ausdauertest.
- Aufräumen mit dem Schwerpunkt-Rückbau: `rowJoin` in `SessionView.tsx` greift seit 1.96 nicht mehr (2k Rudern steht nicht mehr am Ende).
