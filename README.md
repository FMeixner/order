# Order

Dein Trainingsjahr in Phasen. Du trägst ein, womit du trainierst und an welchen Tagen, teilst dein Jahr in Phasen und schließt dich für jede Phase einem Orden an. Die App sagt dir jeden Tag, welche Übung mit deinem Equipment passt, welches Gewicht als Nächstes kommt und wann die Pause vorbei ist.

Läuft im Browser und lässt sich auf dem Handy wie eine App installieren. Alle Daten bleiben auf deinem Gerät.

**Zur App:** https://fmeixner.github.io/order/

## So funktioniert es

1. **Equipment-Profile** (mindestens eins): Studio, Zuhause, Unterwegs. Du trägst ein, welche Kurzhanteln, Kettlebells, Scheiben, Bänder und Geräte es gibt. Die App steigert nur auf Gewichte, die es bei dir wirklich gibt.
2. **Wochenplan**: an welchen Tagen du trainierst und mit welchem Profil. Drei oder vier Tage sind Standard.
3. **Jahresplan**: Phasen mit Datum, Alltagslast und ob du viel unterwegs bist. Pro Phase ein Orden; die App zeigt, welche Orden passen.
4. **Trainieren**: Unter *Heute* steht die Einheit. Nach jedem Satz Wiederholungen und Gewicht eintragen, nach der Übung kurz Feedback geben (Schwer, OK, Leicht, Sehr leicht). Daraus kommt der Vorschlag fürs nächste Mal.
5. **Erzähler** (optional): Ein Rabe erzählt jeden Orden als Geschichte, mit Wochenbericht, Saga und der Testwoche als Turnier. Welt austauschbar.

## Die Orden

Wählbar sind seit 2.7 zehn: Kensei, Smith, Olympian, Dancer, Outrider, King, Skirmisher, Acrobat, Gladiator und Freelancer. Die übrigen liegen auf Halde (`"shelf": true` in der Ordensdatei) und kommen nach und nach zurück.

| Orden | Schwerpunkt |
|---|---|
| Knight | Muskelaufbau, Push · Pull · Legs mit Ganzkörper-Anteil, Oberkörper betont, jeder Muskel 2× pro Woche |
| Paladin | Sehnen, Gelenke und Belastbarkeit neben Schwert und Schreibtisch |
| Smith | Maximalkraft mit Top-Satz und Back-off |
| Olympian | Schnelligkeit und Sprungkraft |
| Scout | Reaktion, Richtungswechsel, Sprints und Sprünge |
| Pilgrim | Herz-Kreislauf und Ausdauer |
| Troubadour | Kraft und Ausdauer im Gleichgewicht |
| Herald | Einheiten unter 30 Minuten |
| Monk | Kraft, Yoga, Meditation |
| King | Harte, wechselnde Bestien, Kraft dazwischen |
| Magician | Beweglichkeit und Haltung, getragen von Atem |
| Acrobat | Körpergewichts-Skills und Flow |
| Dancer | Belastbare Endpositionen, Beweglichkeit unter Last |
| Huntsman | Parkour und wechselnde Circuits |
| Pugilist | Kampfrunden: Technik und Beinarbeit unter Ermüdung |
| Assassin | Fett verlieren, Kraft halten |
| Slayer | Muskelaufbau mit Kontrastpaaren, Gewichtsweste als Steigerung |
| Conqueror | Unterwegs belastbar bleiben |
| Harlequin | Jede Woche ein anderer Orden, gegen Langeweile |
| Barbarian | Masse ohne Studio, mit Kurzhanteln, Bändern und Körpergewicht |
| Gladiator | Kondition als Sport vor Zeugen: Lasten, Runde, Eisen, Spiel |
| Mercenary | Maximalkraft mit dem, was überall steht |
| Skirmisher | Sprungkraft und Antritt im Freien |

## Inhalte bearbeiten

Alle Inhalte liegen als lesbare JSON-Dateien in [`data/`](data):

- `data/orders/*.json`: ein Orden pro Datei. Eine neue Datei ist nach dem nächsten Build ein neuer Orden.
- `data/exercises.json`: Übungskatalog mit Equipment-Art und Beschreibung.
- `data/beasts.json`: das Bestiarium (86 Circuits).
- `data/narrative/generic.json`: die Welt des Erzählers (Szenen je Orden, Widersacher, Textstapel). Eigene Welten mit gleichem Aufbau lädt man in der App, sie müssen nicht ins Repo.
- `data/modules/`: Warm-up- und Cool-down-Listen, Schwert-Modul, Testwoche, geführte Varianten, Tauschgruppen (`swaps.json`) und Normen für die Testwoche (`norms.json`).

Das Format steht in [`docs/ORDER-FORMAT.md`](docs/ORDER-FORMAT.md). `npm run validate` prüft alle Dateien und meldet, was fehlt oder nicht passt.

## Entwickeln

```bash
npm install
npm run dev          # lokaler Server
npm run validate     # Daten prüfen
npm test             # Tests
npm run build        # Web-Ausgabe in dist/
npm run build:single # eine einzelne HTML-Datei in dist-single/
```

Versionen folgen [Semantic Versioning](https://semver.org/lang/de/). Jede Änderung auf `main` baut die App und veröffentlicht sie über GitHub Pages. Versionen stehen in `package.json` und als Releases auf GitHub. Änderungen stehen im [CHANGELOG](CHANGELOG.md).

## Auf dem Handy installieren

Link in Chrome (Android) oder Safari (iOS) öffnen, dann *Zum Startbildschirm hinzufügen*. Danach startet Order wie eine App und funktioniert auch offline. Unter *Setup → Sichern* regelmäßig eine Sicherung speichern.

## Grundlagen

Die Orden stützen sich, wo möglich, auf Studien; die Quellen stehen im jeweiligen Orden unter *Details*. Wo die Belege dünn sind, steht das in der Beschreibung. Order ersetzt keine ärztliche oder therapeutische Beratung.

## Lizenz

GNU Affero General Public License 3.0 (AGPL-3.0), siehe [LICENSE](LICENSE). Versionen bis einschließlich 0.71.0 stehen unter MIT.
