# Orden-Format (Schema 1)

Ein Orden ist eine JSON-Datei in `data/orders/`. Der Dateiname ist die `id`. Die vollständigen Typen stehen in `src/types.ts`; `npm run validate` prüft alles.

## Kopf

| Feld | Bedeutung |
|---|---|
| `id`, `name`, `tagline`, `description` | Kennung, Anzeigename, ein Satz, Beschreibung |
| `goals` | `primary` plus `secondary`: hypertrophy, strength, power, speed, conditioning, endurance, fatloss, skill, mobility, wellbeing, test |
| `nutrition` | deficit, maintenance, surplus, any |
| `load_fit` | Alltagslast, die der Orden verträgt: high, medium, low |
| `high_load` | Optional. Hohe Alltagslast: `odd`/`even` ersetzen gleichnamige Rollen in ungeraden/geraden Phasenwochen (Pilgrim: 3 × 4 Min, jede zweite Woche Grundlage), `note` erklärt es |
| `session_min`, `level` | typische Dauer, Niveau |
| `weeks` | `{ "min": 8, "max": 12 }` |
| `test_week` / `test_weeks` | letzte Woche ist Testwoche / explizite Wochen |
| `deload_weeks` | Wochen mit −1 Satz |
| `affect_rule` | Feeling Scale nach harten Tagen, nächste Bestie ggf. leichter |
| `travel` | hat eine brauchbare Reisevariante |
| `week_4`, `week_3` | Rollen in Reihenfolge der Trainingstage |
| `roles` | die Trainingstage |

Hat jemand mehr Trainingstage als `week_4` Rollen, kommen weitere Rollen aus `roles` dazu (z. B. eine optionale Wochenend-Einheit).

## Rolle

```json
"kraft_a": {
  "name": "Kraft A", "location": "gym", "minutes": 50,
  "warmup": ["base", "lower_prep"], "cooldown": ["cd_general"],
  "blocks": [ … ]
}
```

`location` (gym, home, reise) beschreibt den gedachten Ort; welche Übung wirklich kommt, entscheidet das Equipment-Profil des Tages. `warmup` und `cooldown` verweisen auf Listen in `data/modules/correctives.json`.

## Blöcke

| type | Inhalt |
|---|---|
| `single` | `slot` |
| `superset` | `slots`, `rest` nach der Runde; `sameStation: true`, wenn beide Übungen an derselben Kabelstation laufen (gleiche Höhe, gleicher Griff) – nur dann sind zwei Kabelübungen als Superset erlaubt |
| `contrast` | `heavy`, `explosive`, `transfer` (Standard 30 s), `rest` (Standard 180 s) |
| `beast` | `pool` (feste Liste) oder `classes` (plage, bestie, ungeheuer, uralte, verfluchte), `draw` rotate oder random, `benchmark_every` |
| `module` | `"module": "sword"`: Schwert-Variante aus `data/modules/sword.json`, nur wenn das Profil ein Schwert hat; sonst `fallback`-Slot |

Jeder Block kann `rotation: "A"` (ungerade Blockwoche) oder `"B"` tragen.

## Slot

```json
{"id": "cl-ua-2", "name": "Lat Pulldown",
 "home": {"name": "Pull-Up", "reps": "AMRAP-2", "prog": "reps"},
 "reise": {"name": "Band Pulldown", "reps": "12-15", "prog": "reps"},
 "sets": 3, "reps": "8-10", "prog": "double", "rest": 120}
```

- `name` ist die Studio-Übung. `home` und `reise` sind Ersatz (Text oder Objekt mit eigener Dosis). Fehlt `home`, gilt die Studio-Übung; fehlt `reise`, gilt `home`. `null` heißt: entfällt.
- Fehlt im Profil Equipment für die bevorzugte Stufe, nimmt die App die nächste machbare. Seit 1.82 gilt die Reihenfolge: verfügbarer manueller Tausch, Ordensvarianten, direkte und rekursive `instead`-Ketten mit regulären Ersatzübungen vor Notfällen, zuletzt ausdrücklich markierte Ordens-Notfallvarianten. Eine nicht verfügbare Übung erscheint niemals als aktive Karte; eine unaufgelöste Kraftübung wird sichtbar als entfallen gemeldet. Ersatz und Swap erben keine Timer, Checkpoints oder Originalanleitung.
- `reps`: `"8-10"`, `"12"`, `"10/Seite"`, `"AMRAP"`, `"AMRAP-2"` oder Freitext wie `"40 m"`.
- `amrapSeconds`: Sekunden für eine Zeitfahrt mit AMRAP-Eingabe. `checkpoint`: Id eines Messpunkts in `testweek.json`; seit 1.82 wird dieselbe Leistung beim Abschließen nur bei Fälligkeit nach dessen vorhandener 28-Tage-Logik zusätzlich als Checkpoint gespeichert. Der sichtbare verknüpfte Slot unterdrückt die separate Messpunktkarte.
- `kind`: strength (Standard), hold (`hold` Sekunden), timer (`minutes`), interval (`interval: {work, rest, rounds}`).
- `prog`: double, weight, topset, reps, ladder (`ladder: [Stufen]`), hold, minutes, none. `step` und `max` für hold/minutes.
- `gate_week`: erst ab dieser Blockwoche. `proposal: true`: Dosis noch nicht bestätigt.
- Die `id` trägt die Historie. Gleiche `id` und gleicher Übungsname heißt gleiche Historie.

## Progression

- **double**: Wiederholungen im Bereich hocharbeiten. Alle Sätze am oberen Ende oder Feedback »Leicht« → nächste vorhandene Laststufe, Wiederholungen wieder unten. »Sehr leicht« → zwei Stufen. Zweimal »Schwer« → −5 %.
- **weight**: feste Wiederholungen. OK hält, Leicht +1 Stufe, Sehr leicht +2, zweimal Schwer −5 %.
- **topset**: erster Satz Top-Satz wie weight, danach −10 %.
- **reps**: +1 Wiederholung, wenn alle Sätze geschafft und nicht Schwer.
- **ladder**: zweimal hintereinander alle Sätze am oberen Ende → nächste Stufe, zweimal Schwer → eine zurück.
- **hold / minutes**: +`step` bis `max`, wenn nicht Schwer.

Laststufen kommen aus dem Equipment-Profil: Kurzhanteln und Kettlebells als Liste, Langhantel als Stange plus zwei kleinste Scheiben, Kabel und Maschinen als Schrittweite, Weste als Liste.

### Lückenregel

Sind die Lasten grob gestuft, reicht der Wiederholungsbereich oft nicht, um den Sprung abzufangen (8–10 fängt etwa 7 % ab). Die App rechnet mit Epley aus, wie viele Wiederholungen bei der aktuellen Last nötig sind, um nach dem Sprung am unteren Ende zu landen, und hebt die Obergrenze bis dahin an (höchstens 20). Nach dem Sprung schätzt sie die Zielwiederholungen aus der letzten Leistung. Bei `weight` und `topset` gibt es bei Sprüngen über 7,5 % erst +1 bis +2 Wiederholungen.

## Geführte Varianten

`data/modules/guided.json` ordnet freien Übungen eine Maschinen- oder Kabelvariante zu. In Phasen mit Alltagslast „hoch“ tauscht die App etwa die Hälfte der freien Übungen eines Tages, beginnend bei den späteren; der erste freie Lift und schwere Sätze in Kontrastpaaren bleiben frei. Getauscht wird nur, wenn das Equipment-Profil Maschinen bzw. Kabel hat.

## Tauschgruppen

`data/modules/swaps.json` fasst Übungen mit ähnlichem Bewegungsmuster zu Gruppen zusammen. Tippt jemand im Training auf ⇄, bietet die App alle Übungen aus den Gruppen an, in denen die aktuelle Übung oder eine Alternative des Slots steht, dazu die Alternativen des Slots selbst und die geführte Variante. Eine Übung darf in mehreren Gruppen stehen. Die Wahl speichert die App je Slot-`id` und Equipment-Stufe; sie bleibt erhalten, solange die `id` bleibt. Getauschte Stellen werden bei hoher Alltagslast nicht zusätzlich geführt.

## Normen

`data/modules/norms.json` enthält Normen für die Tests der Testwoche. Jede Norm gilt für `sex` (`m`/`w`) und eine Altersspanne `age: [von, bis]`; Tests mit Varianten (z. B. Beinpresse oder Kniebeuge) tragen zusätzlich `variant`. `tier` A ist eine Bevölkerungs- oder Altersnorm, B eine Orientierung an einer ausgewählten Stichprobe. Formen: `pct` (Perzentil-Stützstellen), `bands` (Bronze/Silber/Gold), `cat` (Kategorien), `ms` (Mittelwert und Standardabweichung). `domains` ordnet Tests den Bereichen der Auswertung zu; `goal` bestimmt, welche Orden bei einem schwachen Bereich vorgeschlagen werden. Fehlt eine passende Norm, zeigt die App nur den Verlauf. Weitere Altersgruppen oder Normen für Frauen einfach als neue Einträge ergänzen.

## Skillcheck

`data/modules/skills.json` listet Skills mit Prüfkriterium (`test`). `exercises` sind Übungen, die den Skill voraussetzen; `regress` nennt je Übung leichtere Ersatzübungen in Reihenfolge. `start` sind Leiterstufen, die der Skill belegt: Mit dem Skill startet eine Leiter auf der höchsten davon. `beast` ist ein Suchausdruck für Übungen im Bestiarium; passende Bestien erscheinen nur mit dem Skill. Solange jemand keinen Skillcheck gemacht hat, filtert die App nichts.

## Bestien: Grundlagentempo, kein Laufen, hexed

- Ein Bestien-Block mit `"pace": "easy"` läuft im ruhigen Grundlagentempo; die Zeit zählt nicht für die Bestzeit. Muster für ruhige Orden: A-Woche eine kurze Bestie (`plage`), B-Woche eine lange (`ungeheuer`) mit `pace: easy`.
- Übungen mit `"run": true` in `exercises.json` gelten als Laufen. In einer Einheit mit Lauf kann man „Heute kein Laufen möglich“ anhaken; der Lauf wird dann zu einer Bestie ähnlicher Dauer.
- `hex` in `skills.json` ersetzt in Bestien eine Skill-Übung durch eine leichtere. Mit „Skills trainieren“ erscheinen Bestien mit fehlenden Skills als hexed-Variante mit eigener Bestzeit.

## Flows

`data/modules/flows.json` enthält geführte Flows. Jede Variante hat `drills` wie beim Schwert: `name` beschreibt die Kette (Haltung → Haltung → …), `mode` `reps` (Wiederholungen der Kette) oder `hold` (Sekunden), `sides` für links/rechts, `rep_s` für die Zeitschätzung. Eingebunden als `{"type": "module", "module": "flow", "variant": "yin"}`.

## Testwoche als eigener Block

Eine Phase mit `focusId: "test"` ist eine eigene Testwoche. Folgt sie direkt auf eine Phase, läuft deren letzte Woche mit −1 Satz, und eine Testwoche im Orden entfällt.

## Drei, vier, fünf Tage

`week_4` ist die Basis. Für drei Tage nennt `week_3` die Rollen, die bleiben; die App arbeitet den Rest ein (doppelte Bewegungsmuster fallen weg, Supersets und 15 s kürzere Pausen, bis die Einheit in etwa 60 Minuten passt, eine Bestie pro Woche bleibt erhalten). Rollen außerhalb von `week_4`, meist `bonus`, sind Zusatztage für fünf und mehr Tage; die App setzt sie zwischen die schweren Tage.

## Harlequin (medley)

Ein Orden mit `"medley": ["slayer", "pugilist", …]` hat keine eigenen Rollen: In Woche n läuft der n-te Orden der Liste, danach von vorn.

## Pausen

Die App kürzt `rest` aus den Orden um 15 s: ab 150 s nie unter 120 s, ab 75 s nie unter 60 s, kürzere Pausen bleiben. Superset- und Kontrastpausen bleiben wie angegeben.

## Muskeln und Wochenvolumen

`data/modules/muscles.json` ordnet Übungen Muskeln zu (1 = Hauptmuskel, 0,5 = mitbeteiligt): zuerst nach Name, dann nach Tauschgruppe, dann nach Suchmuster. Der Wochenüberblick im Log zählt abgeschlossene Sätze von Übungen mit Progression.

## Messfehler

`swc` an einem Test in `testweek.json` ist die kleinste Veränderung, die über dem Messfehler liegt. Kleinere Unterschiede zeigt die Auswertung als „gleich“.

## Schwerpunkt-Slot

`data/modules/sharpen.json` enthält je Bereich (`speed`, `power`, `mobility`, `ke`, `anaerob`, `aerob`, `skill`) eine kleine Erhaltungsdosis: `place` (`start` nach dem Warm-up oder `end` vor dem Cool-down), `days` (`all`, `1` am kürzesten Tag, `2` am ersten und mittleren Tag), `why` als Begründung und `drills` wie bei den Flows. Die App baut den Slot selbst ein, in Orden-Dateien steht nichts davon. Einen Slot bekommen Orden ab 45 Minuten ohne `medley` und ohne eigene Schwerpunkt-Menüs. Welcher Bereich automatisch wird, entscheidet die Defizitlogik (siehe `src/engine/sharpen.ts`). Eine Phase kann ihn mit `"sharpen": "mobility"` festlegen oder mit `"sharpen": "off"` abschalten.

Seit 1.82 überstimmt eine ausdrückliche manuelle Wahl die Abdeckung durch den Orden: Vorhandene Skill-Module werden mit `deep: true` auf drei statt zwei Sätze vertieft, ohne zweiten Skill-Block; manuell `aerob` darf trotz ordens-eigenem Skill genau einen Finisher setzen. Kurz, Deload und Zwei-Tage-Woche bleiben vorrangig, das Wochenbudget bleibt auf 25 % begrenzt. Beim Kensei-Piloten darf die manuelle Zusatzdosis das Rollenfenster bewusst erweitern: `expandKenseiManualWindows` setzt erst nach allen Tagesformen ein auf volle fünf Minuten aufgerundetes `cap` aus der echten Dauer des jeweiligen Tagesprofils. Automatik und andere Orden behalten ihre Fenster.

### Kensei-Speed-Rotation (1.83)

Nur die ausdrückliche manuelle Wahl `"sharpen": "speed"` beim Kensei erhält diese Fassung. Die Engine annotiert genau einen vorhandenen Schwerpunkt-Block mit `speedDomain`: `acceleration`, `maxVelocity`, `directionChange` oder `reactive`. Die Karte steht trotz der ordens-eigenen Skill-Module am kürzesten geeigneten Tag. Automatik und andere Orden behalten die klassische Dosis aus `sharpen.json` und erhalten keine Annotation.

`src/engine/speedProtocol.ts` löst Domäne und Equipment-Profil in einen Modus auf: `run10`, `fly20`, `cod505`, `bikeStart`, `bikeFly`, `shuttle242`, `swordCalls` oder `directionCalls`. `has.turns` ist dafür eine eigene, standardmäßig falsche Bestätigung einer sicheren, rutschfesten Wendestrecke. Ohne nutzbaren Modus bleibt eine Erklärkarte ohne Wert und ohne Rotationsabschluss. Kurz und Deload reduzieren die Runden, Schonend und Zwei-Tage-Woche lassen den Maximalreiz entfallen; das 25-%-Wochenbudget bleibt hart.

`AppState.speedRotation` speichert `completions`, `results` und `pace`. Der Wochenschlüssel ist der Montag der Kalenderwoche, nicht die Wochenzahl einer Ordensphase. Höchstens ein vollständiger Nachweis in einer erledigten Einheit schließt eine Kalenderwoche ab. Eine Pause verbraucht keine Domäne, ein Ordenswechsel setzt den Zähler nicht zurück. Die Zukunftsprojektion zählt offene Wochen nur für die Vorschau und persistiert sie nicht. Verläufe enthalten ausschließlich abgeschlossene Leistungen desselben Modus und derselben Messgröße.

Die reaktiven Varianten `speed_klinge` und `speed_schritte` stehen in `data/modules/calls.json`. `CallView` trägt optional `gap` und `speed`; `CallCard.tsx` nutzt daraus individuelle Pace-Level statt einer Reaktionszeitmessung. „Zu schwer“ senkt um eine Stufe, „schwer“ hält, andere Rückmeldungen steigern nur bei sauberer Ausführung und verstandenen Ansagen. Korrekturen lösen keine zweite Pace-Änderung aus. Die vierwöchentliche Rotation ist ein Pilot und kein belegter Nachweis, dass damit jeder Leistungsabbau verhindert wird.


## Start-Bestie

Ein Bestien-Block kann mit `"first": "<Bestien-Id>"` die Bestie der ersten Woche festlegen (Assassin: Undine). Fehlen Skills, kommt sie als hexed-Variante. Danach gilt `draw` wie gewohnt.

## Klassifikation und feste Regeln für geführte Varianten (1.50)
- `class`: `{"primary": "muskel", "secondary": "athletik"}` — genau ein Primär- und ein Sekundärziel aus muskel, kraft, athletik, kondition, ausdauer, skill, beweglichkeit, wohlbefinden (Harlequin: `mischung`, ohne Sekundärziel). Das Sekundärziel graut passende Schwerpunkte aus (athletik → Sprungkraft, Schnelligkeit; kondition → Anaerob; ausdauer → Ausdauer; skill → Skill).
- Slot `guided`: `"never"` bleibt bei hoher Last immer frei, `"high"` wird bei hoher Last immer geführt (auch als schwerer Kontrastpartner). Ohne Angabe gilt die Hälfte-Regel.
