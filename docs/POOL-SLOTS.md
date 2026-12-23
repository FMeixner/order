# Umbau Pool-Slots (Vorgabe, Friedrich, 21.12.2026)

Ziel: Orden beschreiben künftig **Bewegungsaufgaben**, nicht Übungen. Ein Slot sagt „Oberkörper drücken, horizontal“; die Übung kommt aus einem Pool. Der Pool ist zugleich die Ersatzleiter am Ort und die Liste zum selbst Tauschen. Ein Variabilitätsgewicht sorgt dafür, dass die Spitzenübung eines Pools nach längerer Nutzung beim nächsten Ordenswechsel nach unten rutscht und ein bis zwei Orden später wiederkommt.

**Pilot: Kensei** (2.0.0, Entscheidung Friedrich 23.12.2026, vorher Smith). Alle anderen Orden bleiben bis zum Rückblick nach dem Pilot unverändert.

Ein Paket je Release, in dieser Reihenfolge. Erledigte Pakete hier mit Version und Datum abhaken.

## Stand 2.0.0: wie es gebaut ist
Wo dieser Abschnitt vom Entwurf unten abweicht, gilt dieser.
- **Slot:** behält `name` (die kuratierte Übung führt den Pool an) und bekommt zusätzlich `pool`. Kein `prefer`, `avoid` oder `fixed`: Fest ist, was keinen `pool` hat. `home`/`reise` bleiben als Vorgabe je Ort stehen.
- **Mitglied:** `name`, `stretch`, `bilateral`, `group`, dazu `also` (zählt auch für diese Pools), `ladder` (Stufen), `need` (`{name, reps}`: erst mit geloggter Voraussetzung, von Hand immer wählbar), `form` (eigene Dosisform).
- **Rangliste:** `fillFor` beim Phasenstart und bei „Übernehmen“ (`freezePlan`, `refreeze`), gespeichert in `PlanBlock.fill`, angewendet in `blockFocus` (`withFill` → `slot.ranked`). Die eingefrorene Ordensfassung bleibt roh, damit `newerFocus` nicht anschlägt.
- **Score:** n − Position + 1 für die eigene Übung an Kernslots (0,5 an Ergänzungen) + Gerätecharakter − Abzug. Übungen mit zwei Aufgaben: +2 in funktionalen Orden, in Muskel- und Kraft-Orden nur am Ende (Ersatz).
- **Superset-Partner** bekommen kein Kabel, keine Maschine, kein Smith; Übungen anderer Stellen desselben Tages sind ausgeschlossen.
- **Fest bei Kensei:** BB Back Squat und Box Jump, Clap Push-Up (Kontrastpaare), Pike-Leiter, Nordic-Leiter, L-Sit, Hollow Hold, mechanischer Dropsatz, DB Wrist Curl, Handstand.
- Tests: `pools.test.ts`, `pools-2.0.test.ts`.

## Bestehende Regeln und wo sie im Pool-System wirken
Keine neuen Regeln: Das Pool-System macht die vorhandenen Vorgaben (AGENTS.md, „Gestaltung von Orden“) maschinenlesbar.

| Regel (Quelle) | wirkt über |
|---|---|
| Tiefe Dehnung, voller Bewegungsumfang (16.10.2026) | Grundrang im Pool, Tag `stretch` |
| Beidseitig vor einseitig, außer das Ziel verlangt es (16.10.2026) | Grundrang, Tag `bilateral`; Ausnahme „Seiten ausgleichen“ bleibt in `unilateral.ts` |
| Favoriten nur zwischen Gleichwertigen | Gleichstand im Score löst `favorites.json` |
| Gerätecharakter des Ordens (21.12.2026), bricht bei viel Wiederholung | `style` im Orden, halb an Ergänzungen |
| Lieber 4 Sätze einer Übung als 2 + 2 | Rollenaufbau, nicht Pool: ein Slot je Muster und Tag |
| Einseitig: Kraft/Hypertrophie Seite für Seite, Power/Kondition im Wechsel | Dosisform am Pool-Mitglied |
| Reihenfolge (Isolation vor Grundübung, Synergist, kein Griff-Ermüden …) | Rollenaufbau; Prüfung auf der Befüllung (Paket 5) |
| ~10 harte Sätze je Muskel und Woche | Rollenaufbau; Prüfung über `muscles` der Pools |
| Keine zwei Maschinen/Kabel im Superset, gleiche Satzzahl, Explosives vor Ausdauer | `validate.mjs` auf der Befüllung (Paket 5) |
| Reinheits-Gate (Haupt-/Nebenachse) | `axes.test.ts` auf der Befüllung (Paket 5) |
| Ortsregel Studio-Tage | unverändert in `klammer.ts` |
| Ersatzleiter Freigewicht (1.84) | nach dem Pool, wenn kein Mitglied am Ort geht |

## Leitlinien (gelten unverändert weiter)
- Vorrang für tiefe Dehnung und vollen Bewegungsumfang; beidseitig vor einseitig; lieber 4 Sätze einer Übung als 2 + 2.
- Favoriten (`favorites.json`) entscheiden nur zwischen Gleichwertigen.
- **Nomenklatur bleibt:** Keine Übung wird umbenannt. Neue Varianten sind eigene Katalogeinträge.
- Laufende Phasen sind eingefroren; Pools wirken erst ab der nächsten Befüllung.
- Usability: Der Nutzer sieht eine Übung, nicht einen Pool. Pool und Begründung nur auf Wunsch (Details, „i“).

## Datenmodell

### `data/modules/pools.json` (neu, ersetzt auf Dauer `swaps.json`)
```json
{
  "push_h": {
    "name": "Drücken horizontal",
    "muscles": {"Brust": 1, "Trizeps": 0.5, "Schulter vorn": 0.5},
    "members": [
      {"name": "DB Bench Press", "stretch": 3, "bilateral": true},
      {"name": "Ring Push-Up", "stretch": 3, "bilateral": true},
      {"name": "Cable Chest Press", "stretch": 2, "bilateral": true},
      {"name": "BB Bench Press", "stretch": 1, "bilateral": true},
      {"name": "Push-Up (Deficit)", "stretch": 3, "bilateral": true},
      {"name": "Band Chest Press", "stretch": 1, "bilateral": true}
    ]
  }
}
```
- **Reihenfolge der `members` = Grundrang** (Qualität nach den Leitlinien). Die Tags (`stretch` 1–3, `bilateral`) machen den Rang nachvollziehbar und prüfbar; sie ersetzen ihn nicht.
- Startbestand: die 28 Tauschgruppen aus `swaps.json`, aufgeteilt nach Muster (horizontal/vertikal drücken und ziehen, Kniebeuge, Hüftstreckung, einbeinig, Isolation je Muskel, Rumpf, Sprung, Wurf, Tragen). Erwartung: 35–45 Pools.
- Ersatz ohne Gerät bleibt Sache der Übung (`instead`, Zwilling, Körpergewicht mit Weste) und greift erst, wenn **kein** Mitglied des Pools am Ort geht.

### Slot im Orden
```json
{"id": "xx-d-1", "pool": "push_h", "core": true, "sets": 4, "reps": "6-10", "prog": "double", "rest": 120,
 "prefer": ["Cable Chest Press"], "avoid": ["Band Chest Press"]}
```
- `prefer`/`avoid`: Orden-Gewichtung im Pool (Kraft-Orden zieht etwa die Langhantel nach oben).
- `fixed: "Name"` als Ausnahme für Messpunkte, Skill-Leitern und Ordens-Signaturen (Kensei-Typ, Schwert). Muss im Orden begründet werden (`why`).
- Dosis bleibt am Slot. Übungsspezifisches (je Seite, Halten statt Wiederholungen, Leiter) trägt das Pool-Mitglied: `{"name": "...", "reps": "8-12/Seite"}` überschreibt nur die Form, nicht das Volumen.

## Auswahl (Befüllung)

**Wann:** genau einmal beim Start einer Ordensphase (und bei „Übernehmen“). Ergebnis wird im `PlanBlock` gespeichert:
```ts
PlanBlock.fill = { [slotId]: string[] }   // gerankte Liste je Slot, für die Phase eingefroren
```
Gespeichert wird die **ganze Rangliste**, nicht nur der Sieger: An jedem Ort gilt das erste Mitglied, das dort geht. So bleibt die Übung je Ort über die Phase stabil (Progression), und Unterwegs steigt man in derselben Reihenfolge ab.

**Score je Mitglied:**
```
score = Grundrang + Gerätecharakter + Ordensgewicht − Variabilitätsmalus
```
- Grundrang: aus der Reihenfolge, linear (erstes Mitglied = n, letztes = 1).
- **Gerätecharakter des Ordens** (Feld `style` im Orden, Friedrich 21.12.2026): Stufe je Gerätegruppe des Mitglieds, 2 = Charakter, 1 = Neigung, z. B. Kensei `{"calisthenics": 2, "dumbbell": 1}`, Mercenary `{"dumbbell": 2, "calisthenics": 1}`, Smith `{"barbell": 2}`. Gruppen: `calisthenics` (Körpergewicht, Ringe, TRX), `dumbbell`, `kettlebell`, `barbell`, `cable`, `machine`, `band`, `sandbag`, `smith`.
  - Bonus = Stufe an **Kernslots**, halbe Stufe an **Ergänzungen**.
  - **Der Charakter gewinnt nicht immer.** Lief die Spitzenübung lange, darf die Abwechslung aus dem Charakter ausbrechen, an Ergänzungen deutlich leichter als an Kernslots. Kalibrierung (Tests): Mercenary nach 4 Wochen DB Bench Press → bleibt DB Bench Press; nach etwa 10 Wochen → Push-Up (Deficit) darf übernehmen. Eine Ergänzung (z. B. Seitheben) kippt schon nach etwa 5 Wochen aus dem Charakter.
  - Ohne `style` gilt der reine Grundrang.
- Ordensgewicht je Slot: `prefer` +2, `avoid` −3.
- Variabilitätsmalus: siehe unten.
- Nebenbedingungen bei der Befüllung der ganzen Woche: dieselbe Übung nicht in zwei Slots eines Tages; keine zwei Maschinen/Kabel als Superset; Superset-Teile gleiche Satzzahl; Explosives vor Ausdauer.

## Variabilitätsgewicht

**Belastungskonto (Exposure) je Übung** aus dem Session-Log (`sessions[].entries`, Schlüssel `slot|Name`): je Kalenderwoche, in der die Übung mindestens einen erledigten Satz hatte, +1. Ältere Wochen zählen weniger:
```
E(x) = Σ_Wochen 0,5^(Wochen_her / H)        H = Halbwertszeit, Start 10 Wochen
Malus(x) = k · E(x)                          k = 0,5
```
**Kalibrierungsziel (wird als Test festgeschrieben):**
- Slayer mit DB Bench Press, 10 Wochen → beim nächsten Orden liegt DB Bench Press im Pool „Drücken horizontal“ **nicht mehr auf Platz 1**, aber in den Top 3.
- Ein Orden mit anderer Spitze, danach ist DB Bench Press **wieder auf Platz 1**.
- Eine Übung, die nur am Ort „Unterwegs“ lief (Ersatzleiter), zählt nur zur Hälfte: Sie war nicht gewählt.

**Dämpfung Hauptlifts (Entscheidung Friedrich, 21.12.2026):** Kernübungen in Kraft-Orden (`core` und `goals.primary = strength`) bekommen nur **ein Viertel** des Malus, mit langem Gedächtnis: Halbwertszeit 26 statt 10 Wochen, `prefer` +1 statt +2. Die Big Lifts bleiben damit stabil, rutschen aber, wenn derselbe Lift schon Monate am Stück lief.
```
Malus_core(x) = 0,25 · k · E_26(x)        E_26 mit Halbwertszeit 26 Wochen
```
Kalibrierungsziele (Tests):
- BB Bench Press 10 Wochen in Smith → im nächsten Kraft-Orden **weiter Platz 1**.
- BB Bench Press etwa 24 der letzten 26 Wochen → **Platz 2**, aber in den Top 3.
- Fehlt das Gerät am Ort, steigt der Slot unabhängig davon im Pool ab (Ersatzleiter), und das zählt nur halb ins Konto.

**Begründung sichtbar:** Unter „Details“ einer Übung: „Gewählt aus Drücken horizontal. DB Bench Press lief die letzten 10 Wochen, deshalb diesmal Cable Chest Press.“

## Betroffene Stellen im Code
| Bereich | Änderung |
|---|---|
| `resolve.ts` | Pool-Slot: Rangliste aus `fill` durchlaufen, erstes verfügbares Mitglied; danach bisherige Ersatzleiter (`twinOf`, `instead`, Notfall). |
| `swapOptions` | Tauschliste = Pool des Slots (Mitglieder, verfügbare zuerst). |
| `plan.ts` / `klammer.ts` | Befüllung beim Phasenstart, `PlanBlock.fill`, Exposure-Berechnung (neu: `engine/pools.ts`). |
| `weekplan.ts` | eingefrorene `fill` respektieren; alte Phasen ohne `fill` laufen weiter mit festen Namen. |
| `axes.ts`, `axes.test.ts` | Reinheits-Gate auf die aufgelöste Befüllung für drei Referenzprofile (Studio, Zuhause, Unterwegs). |
| `scripts/validate.mjs` | Pools prüfen (Mitglieder im Katalog, Tags vollständig); Pool-Orden über eine Referenzbefüllung auf Superset-, Satzzahl- und Explosiv-Regeln. |
| `duration.ts`, `volume.ts` | Schätzung über die Referenzbefüllung. |
| `progression.ts` | unverändert (Historie je Übungsname über alle Orte); Startgewicht neuer Spitzen über `transfer.json`. |
| UI | Details-Zeile „Gewählt aus …“, Tauschliste aus dem Pool; keine neuen Blöcke auf der Heute-Karte. |
| `docs/ORDER-FORMAT.md` | Slot-Format `pool`, `prefer`, `avoid`, `fixed`. |

## Pakete
1. [x] **Pools anlegen** (1.86.0, 21.12.2026; Entwurf in `data/modules/pools.json`, Übersicht `docs/POOLS-ENTWURF.md`, Bestätigung durch Friedrich offen): `pools.json` aus `swaps.json` und `muscles.json`, Tags `stretch`/`bilateral`, Gerätegruppe je Mitglied; `style` für alle Orden aus ihrem heutigen Inhalt ableiten und von Friedrich bestätigen lassen. Validierung. Keine Verhaltensänderung.
2. [x] (2.0.0) **Pool-Slots auflösen:** `pool` im Slot-Format, Auflösung ohne Variabilität, Tauschliste aus dem Pool. Tests mit einem synthetischen Orden.
3. [x] (2.0.0) **Befüllung und Einfrieren:** `PlanBlock.fill` beim Phasenstart, Details-Zeile „Gewählt aus …“. Migration: alte Phasen bleiben ohne `fill`.
4. [x] (2.0.0) **Variabilitätsgewicht:** `engine/pools.ts` (Exposure, Malus), Kalibrierungstests (Szenario Slayer → Knight → Slayer).
5. [x] (2.0.0, für Kensei) **Gates auf der Befüllung:** Reinheit, Superset-, Satzzahl- und Explosiv-Regeln für Pool-Orden.
6. [x] (2.0.0) **Pilot-Orden Kensei** statt Smith.
7. [ ] **Rückblick nach dem Pilot** (4–6 Wochen): Halbwertszeit und Dämpfung nachjustieren, dann Rollout je Orden.

## Smith (nach dem Pilot): was das bedeutet
Smith ist ein Kraft-Orden (Hauptachse Kraft, Nebenachse Muskel), vier Studio-Tage plus Bonus, Langhantel-lastig. Damit testet der Pilot genau die schwierige Stelle:
- **Hauptlifts** (BB Back Squat, BB Bench Press, BB Deadlift, BB Overhead Press, BB Front Squat): Kraft ist spezifisch, und Messpunkte hängen an diesen Lifts. Sie werden Pool-Slots mit `prefer` und Viertel-Abzug mit langem Gedächtnis (siehe Dämpfung), nicht `fixed`. Unterwegs steigen sie über den Pool ab (BB Bench Press → DB Bench Press → Ring Push-Up …).
- **Ergänzungen** (Rudern, Zug vertikal, Seitheben, Curls, Rumpf, Hinge-Varianten): voller Variabilitätsabzug; hier soll die Abwechslung zwischen Orden sichtbar werden.
- **Leiter** (Ab Wheel Rollout) bleibt als Pool-Mitglied mit eigener Leiter.
- **Bonus-Tag** (Technikvolumen) zieht aus denselben Pools wie die Haupttage und muss dieselbe Übung zeigen wie der zugehörige Haupttag (Technik übt man an der Wettkampfübung).
- **Zwei-Tage-Woche** (zwei Rollen) wird mit umgebaut.
- Gates: Reinheit (Kraft ≥ 40 %) muss auf der Befüllung für Studio halten; für Unterwegs ist sie nicht gefordert (Ersatz).

## Entscheidungen (Friedrich, 21.12.2026)
- Pilot: Smith, am 23.12.2026 auf Kensei geändert. Tabelle „Order-Pools“ am 23.12.2026 freigegeben (56 neue Übungen, Gerätecharakter, „Zählt auch für“).
- Pools (22.12.2026): Sprung und Anti-Rotation als eigene Pools, Sumo-Zug zu Swing („Swing und Zug“), Hammer Curls bleiben bei Bizeps.
- Gerätecharakter je Orden (`style`) gehört in den Score, gewinnt aber nicht immer: Abwechslung darf aus ihm ausbrechen, an Ergänzungen leichter als an Kernslots.
- Ergänzungen: Halbwertszeit 10 Wochen, Malus k = 0,5, `prefer` +2.
- Hauptlifts in Kraft-Orden: Viertel-Abzug, Halbwertszeit 26 Wochen, `prefer` +1.
- Alle Werte sind Startwerte; Nachjustieren im Rückblick (Paket 7).
- Pools erweitern (22.12.2026): Upright Rows bei Seitheben; Vorschläge mit Status „neu“ in der Tabelle „Order-Pools“ (Explosive Hüftstreckung mit Olympic Lifts, Anti-Rotation, Double KB, Sprünge, Push Press, Good Morning, Back Extension); Pistol und Shrimp Squat als Leiter-Mitglieder. Kettlebell-Paare über doppelte Gewichte (1.91).

## Evidenz (vor Aufnahme in `references.json` prüfen)
- Variation: moderate, systematische Übungsvariation schadet der Hypertrophie nicht und kann regional helfen; zufälliger Dauerwechsel eher nicht (Fonseca et al., 2014; Kassiano et al., 2022). **Ungeprüft.**
- Gedehnte Position: Training in langer Muskellänge zeigt teils mehr Hypertrophie (Maeo et al., 2021; Pedrosa et al., 2022). **Ungeprüft.**
- Das Variabilitätsgewicht selbst ist eine Setzung, kein belegter Wert.
