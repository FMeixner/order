# Changelog

Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionen nach [Semantic Versioning](https://semver.org/lang/de/).

## [1.58.0] – 2026-12-06

### Geändert
- **Der Stand ist eine Landkarte aus sieben Achsen.** Die Ruhe-Achse ist weg: Atemübungen, Bodyscan und Meditation bleiben spielbar, zählen aber auf keine Achse mehr. Jede Achsenzeile zeigt Anteil trainiert gegen Plan, einen Zustandspunkt (grün gut, gelb bald, rot fehlt) und das Dreieck bei Schwachstellen; Antippen klappt alles auf: die Uhr (Tage seit dem letzten Reiz, Budget), den Test (Punkte, Schätzung, Richtung) und die geplanten Wochen des nächsten halben Jahres. Schwachstellen, Schwerpunkt, Abwechslungswarnung und die Waage Spezialist ↔ Allrounder stehen direkt unter der Karte.
- **Bereiche werden Unterzeilen.** Die eigene Bereichs-Tabelle im Stand fällt weg. Kraftausdauer und Intervalle stehen unter Kondition, Grundausdauer unter Ausdauer, Sehnen unter Kraft — dieselben Messungen, eine Oberfläche weniger.
- **Spritzigkeit heißt jetzt Schnellkraft** („Sprünge, Würfe, Sprints, Reaktivkraft“). Ansage-Drills — Reaktion auf Zuruf, etwa beim Schwert — zahlen jetzt auf die Schnellkraft; Schattenboxen und der ruhige Stab-Drill bleiben Technik. Die Profile aller Orden haben den Gate-Test danach erneut bestanden.
- **Ernährungstipps je Orden.** Jeder Orden hat jetzt eigene Zeilen auf der Ordensebene (vorher nur die Klasse); die Zahlen bleiben dieselben, die Ausrichtung ist kuratiert. Zu sehen wie gehabt im Phasenblatt.

## [1.57.0] – 2026-12-06

### Geändert
- **Tageskarte entschlackt.** Das Datum im Kopf der Tageskarte ist weg (Wochentag und Datum stehen im System), die Ernährung zeigt nur noch die Tagesebene mit dem Ansatz im Köpfchen — die Ordensebene steht allein im Phasenblatt, wo sie hingehört, und wiederholt sich nicht mehr an jedem Tag.
- **Jahr nur noch im Jahr-Reiter.** Der Stand zeigt den Zeitstrahl nicht mehr doppelt; die Jahresbilanz steht dafür unter dem Zeitstrahl im Jahr-Reiter. Die Lastspur erklärt sich jetzt selbst: Farbe ist die Laststufe, schraffierte Wochen bedeuten Dauerlast (viele Wochen mittlerer Last).
- **Ein Tipp zur Schwachstellen-Planung.** In der letzten Woche jedes Ordens schlägt die Heute-Ansicht vor, den nächsten Orden nach Schwachstellen zu planen — ein Tipp mit den aktuellen Defiziten, ein Tipp öffnet „Jahr planen“ wie nach der Testwoche. Nie automatisch, immer nur der eine Vorschlag.
- **Befinden und letzte Woche in einer Karte.** Zwei Karten werden eins; beide Überschriften bleiben, der Rückblick klappt auf wie gehabt.

## [1.56.0] – 2026-12-05

### Geändert
- **Etiketten folgen dem Inhalt (Reinheits-Audit).** Vier Orden trugen ein Etikett, das ihr Training nicht hält — die Anzeige rechnet seit 1.53 aus dem Inhalt, jetzt ziehen Etikett und Zielbindung nach: Herald und Mercenary sind Muskel-Orden (75 % bzw. 57 % Muskelanteil), Assassin heißt Muskel (59 %, Muskelerhalt im Defizit), Troubadours zweiter Tag heißt „Masse B“.
- **Zielbindung denkt mit.** Mercenary trägt jetzt den Masse-Akzent und rückt im Bären nach vorn; Herald bleibt als Zeit-Orden unter 35 Minuten gedimpt. Ernährungstexte und Kalorien-Empfehlungen folgen den neuen Etiketten, Assassins Abnehm-Zweck bleibt unangetastet.
- **Reinheits-Gate im CI.** Jeder Nicht-Hybrid braucht eine Hauptachse von mindestens 40 % und höchstens eine weitere Achse über 20 %; Alchemist bleibt bewusst bei 35 % (1.54). Bewusste Hybride nehmen am Gate nicht teil und sind als solche geführt: Monk, Troubadour, Gladiator, Conqueror, Acrobat. Als Kurationsregel gilt: ein Orden lässt sich in einem Satz beschreiben, die Bestie bleibt Prise, Extras laufen nur über den Schwachstellen-Slot, und für jedes neue Element fliegt eins raus.

## [1.55.0] – 2026-12-05

### Geändert
- **Zugeklappter Start.** Übungen, Bestien und Messpunkte starten in der Einheit komplett zugeklappt als Zeile mit der Dosis; keine Übung öffnet sich mehr von selbst. Antippen öffnet die Karte, Erledigtes klappt wieder ein.
- **Schwert auf Teal.** Die Karten der Schwert-Module (Schwert, Langschwert, Stab) stehen in Teal statt Bernstein, wie die anderen Module; Flow und Sharpen bleiben Bernstein.
- **Messpunkte als Karten.** Jeder Messpunkt ist eine eigene klappbare Karte im Stil der Übungen: Titel mit Achsen-Symbol, „Heute“ und „zuletzt“ in der Zeile, „So geht's“, Timer und Eingabe im aufgeklappten Innenraum.
- **Zwei Bestien, zwei Karten.** Eine Einheit mit zwei Bestienteilen zeigt zwei eigene Karten mit je eigenem Fortschritt statt einer geteilten Karte.
- **Testwoche und Cups vorerst ausgesetzt.** Im Stand gibt es nur noch Messpunkte (keine Zeile „Letzte Testwoche“, keine Auswertung), im Almanach ist der Reiter „Cups“ weg. Vergangene Testwochen bleiben im Heute-View sichtbar und bedienbar; die Hilfe beschreibt sie unter „Wie lief eine Testwoche (bis 1.52)?“.

## [1.54.0] – 2026-12-05

### Hinzugefügt
- **Grundlage-Tag.** Eine gemeinsame Einheit für alle Orden: 30 Minuten locker in Zone 2 auf Rad, Rudergerät oder zu Fuß, wächst bis 45 Minuten. Ab sechs Trainingstagen ist sie dabei; für den fünften Tag wählst du im Ordensstart (oder in der Phase) zwischen Orden-Bonus und Grundlage. Im Falke nur auf Wunsch. Der Pulstest kommt an diesem Tag gleich am Anfang.

### Geändert
- **Heute, schlichter.** Oben Datum, Orden und Woche; je Einheit eine Zeile mit Ort, Dauer und Zahl der Übungen und den Achsen-Symbolen. Kurz, Intensiv, Leise und Kein Platz stehen als Chips direkt darunter, alles Weitere unter „Mehr“. Übungen sind eingeklappt: Offen ist nur die nächste, die anderen stehen als Zeile mit Dosis da und gehen per Antippen auf. Messpunkte zeigen nur noch Titel und Eingabe, die Anleitung steht unter „So geht's“.
- **King** konzentriert sich auf harte, wechselnde Bestien mit Kraft dazwischen. Der Redner-Tag heißt „Haltung und Kraft“ (Stab, Pullover, Deficit Push-Up, Face Pull, Chin Tuck); Atmung bleibt als kurzer Ausklang an Chaos A. Ansage-Drill und Stimme übt Anima. Statt des eigenen Bonus gibt es den Grundlage-Tag.
- **Alchemist** heißt im Kern „Ruhiger Stand, weite Gelenke“: Beweglichkeit und Haltung, getragen von Atem. Der Grundlage-Tag des Ordens wird zu „Weite“ (Jefferson Curl, KB Cossack Squat, Pancake mit Last, Dead Hang, Rückwärtsgehen); Grundlage gibt es über den gemeinsamen Grundlage-Tag.
- **Pugilist** übt Kampfrunden, die unter Ermüdung halten: Der Nacken-und-Rumpf-Tag wird zu Konditionsrunden B (Klinge auf Ansage, Beinarbeit, Bestie); Nacken einmal pro Woche; Rumpf wandert an den Krafttag; der Bonus hat eine Bestie statt zwei.
- **Scout** bleibt bei Reaktion und Richtungswechsel: neu der 5-10-5 Shuttle, der Seil-Tag heißt „Sprints und Sprünge“ (Pogo Hops zuerst, keine Bestie), der Klingen-Tag hat nur noch Klinge auf Ansage und Landmine Rotational Press; die Bestie der Woche steht am Ende des Krafttags.
- Laufende Phasen bleiben, wie sie sind; die neuen Fassungen gelten nach „Übernehmen“ im Plan.

## [1.53.0] – 2026-12-05

### Hinzugefügt
- **Achsen überall.** Acht Achsen mit festem Symbol und fester Farbe — Muskel, Kraft, Schnellkraft, Kondition, Ausdauer, Skill, Beweglichkeit, Ruhe. Das Profil eines Ordens rechnet die App aus seinem Inhalt (Trainingszeit der Woche je Achse), nicht aus dem Etikett. Die Einheit zeigt oben ihre Achsen, jeder Orden im Almanach seine Balken, jede Phase im Jahr ein Farbband.
- **Stand: Achsen-Karte oben.** Je Achse, was du in vier Wochen trainiert hast, gegen den Plan im Jahr um heute, mit Leistung aus Log oder Messpunkt; ein Kreis markiert eine Lücke. Die Bereiche-Tabelle steht aufklappbar darunter.
- **Jahr: „Bisher im Jahr“.** Ein Farbband aus deinen erledigten Einheiten — auch in Fettverlust- oder Urlaubsphasen sichtbar, was das Jahr schon enthielt.
- **Messpunkte statt Testwoche.** Getestet wird mitten im Training, nur was das Log nicht schon misst: alle vier Wochen Standweitsprung frisch nach dem Warm-up (an Tagen mit Sprintstrecke 30 m Sprint), Burpees 1 Minute und ein Pulstest (10 Minuten Rudern bei fester Wattzahl, Buchheit, 2014) vor dem Cool-down; alle acht Wochen 2000 m Rudern am Concept2 mit VO₂max-Schätzung (Hagerman-Formel). Je Einheit höchstens einer am Anfang und einer am Ende, „Nicht heute“ schiebt ihn weiter. Im Stand stehen alle Messpunkte mit letztem Wert und nächstem Termin.

### Geändert
- **Knight: Push, Pull, Legs mit Ganzkörper-Anteil.** Vier Tage, Oberkörper etwa 60 %, jeder Muskel zweimal pro Woche; Tag 4 ist Oberkörper-Pump zuhause mit Bestie, der Bonustag Unterarme und eine längere Bestie. Split oder Ganzkörper ist bei gleichem Volumen gleichwertig (Ramos-Campo et al., 2024). Wo eine Übung bleibt, zieht ihr Verlauf mit.
- **Keine Testwochen mehr.** Künftige Testwochen gehen an die Phase davor zurück, Orden mit eingebauter Testwoche laufen durch, die Zuspitzung davor entfällt. „Jahr planen“ fragt nicht mehr nach Testwochen. Vergangene Testwochen und ihre Auswertung bleiben.
- **Entlastung nur nach Bedarf.** Ohne Signal kommt keine Entlastung und keine Frage mehr; in der Rhythmus-Woche reicht ein Signal für die Empfehlung.
- **Lockere Ausdauer in Bär und Stier frei.** Der Schwerpunkt „Ausdauer“ ist jetzt auch in Muskel- und Kraftorden wählbar — sie stört dort im Mittel kaum (Schumann et al., 2022), am selben Tag am besten nach dem Krafttraining (Murlasits et al., 2018). Im Falke und für harte Intervalle bleibt die Sperre.
- Reiter „Plan“ heißt jetzt „Jahr“.

## [1.52.2] – 2026-12-03

### Behoben
- **Geschafft heißt nicht verfehlt.** Lag das vorgegebene Ziel nach einer Ortsumrechnung oder einem großen Sprung unter dem Bereich (etwa Seitheben 8 kg × 9 im Labor statt 7 kg zuhause), stufte die App trotz geschaffter Sätze eine Gewichtsstufe zurück, weil sie mit dem unteren Bereichsende verglich. Jetzt zählt das tatsächlich vorgegebene Ziel; zurück geht es erst ab 2 Wiederholungen darunter.

### Geändert
- **Slayer-Freitag: freie Grundübungen im Muskelbereich.** In den Wochen, in denen Back Squat, Bench Press, Romanian Deadlift und Barbell Row ohne Kontrastpartner laufen, gelten 10–12 Wiederholungen mit 120 s Pause. Die Kontrastpaare bleiben schwer. Die freien Fassungen haben eigene Stände; beim ersten Mal rechnet die App das Gewicht aus dem schweren Bereich um (Epley).

## [1.52.1] – 2026-12-01

### Geändert
- **Salz nur bei langen Einheiten.** „Ernährung heute“ nennt Salz nur noch an Tagen über einer Stunde; sonst steht es bedingt in der Trinkzeile („schwitzt du stark …“). Ersatz ist für Vielschwitzer und lange Einheiten belegt, nicht pauschal (Thomas et al., 2016).
- **How-to: Periodisierung ehrlich eingeordnet.** Unter „Was sind Zeichen?“ steht jetzt, wofür Zeichen und Orden da sind (Abwechslung, Motivation, Testwochen) und dass periodisiertes Training bei progressiver Steigerung nicht nachweislich mehr bringt (Currier et al., 2026, neue ACSM-Position).

## [1.52.0] – 2026-11-30

### Hinzugefügt
- **Ernährungstipps je Orden und je Tag.** Mit gewähltem Kalorienmodus zeigt das Phasenblatt das 80/20 für den Orden (Ansatz wie Lean Bulk, Eiweiß und Fett aus dem Körpergewicht, höchstens 10 Zeilen), unter der Einheit steht „Ernährung heute“ für Kraft-, Konditions-, leichte und Ruhetage (höchstens 8 Zeilen, Trinkmenge nach Trainingsdauer). Quellen: Iraki et al., 2019; Morton et al., 2018; Helms et al., 2014; Thomas et al., 2016; EFSA, 2010.
- **How-to & FAQ.** Die Anleitung ist jetzt nach Fragen gegliedert („Wie trage ich eine Übung ein?“, „Wann wähle ich Kurz, Intensiv …?“), in Rubriken sortiert, durchsuchbar, und als Reiter „How-to“ im Almanach.
- **AMRAP zum Einmessen.** Im Slayer messen Deficit Push-Ups und der Montags-Slot beim ersten Mal per AMRAP ein; danach gilt eine feste Zahl (schwächster Satz) mit normaler Steigerung. Andere Orden behalten AMRAP als Intensitätstechnik.

### Geändert
- **Sprungregel mit Mindest-Landung statt Obergrenze.** Die Wiederholungen steigen, bis das nächste Gewicht auf mindestens 4 (Kraft), 6 (Muskelaufbau) oder 8 (kleine Muskeln inkl. Rumpf) landet. Bei kleinen Hantelsprüngen wie Seitheben 8→12 kg heißt das bis etwa 27 Wiederholungen.
- **Weste nach Körpergewicht.** Körpergewichtsübungen bekommen die Weste (Gewicht aus der Equipment-Liste), sobald sie mit ihr auf der Mindestzahl landen. Im Superset entscheiden beide Übungen gemeinsam. Archer Ring Rows können wieder mit Weste laufen.
- Nach „Schwer“ wählt die Übergabe auf eine andere Übung kein schwereres Gewicht mehr.

### Entfernt
- Infotext über dem freiwilligen Slayer-Samstag.

## [1.51.17] – 2026-11-29

### Hinzugefügt
- **Ersatzkette für den Kokon.** Ohne Platten läuft der Rumpf-Kontrast des Slayer-Samstags weiter, statt zu entfallen: erst **KB Cocoon** (Kettlebell zwischen Händen und Füßen; ohne Kettlebell hält die Kurzhantel), dann **DB Crunches**, dann **Reverse Crunch** — jeweils mit den Jackknifes als explosivem Partner. Neue Übungen im Katalog: KB Cocoon, DB Crunches.

## [1.51.16] – 2026-11-29

### Geändert
- **Single-Leg Leg Extension läuft auf 6-10 Wiederholungen.** Die geführte Pistolen-Variante übernimmt nicht mehr den Bereich des freien Slots (3-6), sondern führt ihren eigenen: 6-10. In guided.json kann jede geführte Variante jetzt mit „reps" einen eigenen Bereich mitbringen.

### Hinzugefügt
- **Gewichtsplatten als eigenes Equipment im Profil.** Neues Feld „Gewichtsplatten (kg)" im Ausrüstungs-Editor, z. B. 5-25/5. Platten gelten auch als Gürtellast; Langhantel-Scheiben zählen automatisch mit.
- **Plate Cocoon braucht Platten.** Der Kokon läuft nur noch an Orten mit Platten (eigene oder Langhantel-Scheiben) und steigt in den echten Platten-Stufen des Profils.

## [1.51.15] – 2026-11-29

### Behoben
- **Festgehaltene Bestien weichen, wenn der Ort das Equipment nicht hergibt.** Eine ohne echte Zeit festgehaltene Bestie blieb stehen, selbst wenn das Equipment des Orts nicht mehr passte — etwa Sylphe (Ring Pushups) auf einem Studiotag ohne Ringe. Wie bei Leise und Kein Platz wird sie dann neu gewählt; mit eingetragener Zeit bleibt sie, wie sie war.
- **Geführte Pistol-Variante ist einbeinig.** Pistolen-Slots laufen bei hoher Alltagslast im Studio jetzt auf Single-Leg Leg Extension statt der beidseitigen Maschine — die einbeinige Fassung führt eigene Gewichte und übernimmt nicht die Lasten der beidseitigen. Gilt ordensübergreifend für alle Pistol-Slots (Slayer, Acrobat, Mercenary, Pilgrim); Zuhause bleibt die Pistole frei.

### Geändert
- **Slayer, freiwilliger fünfter Tag: Rumpf als Kontrastpaar.** Statt Jackknife-Sätzen erst Plate Cocoons (3 × 8-12, Scheibe zwischen Händen und Füßen; ohne Scheibe hält eine Kurzhantel), 20 s Pause, dann Jackknifes, 1 Min Pause, dreimal. Der Tag bleibt bei gut 45 Minuten.

### Hinzugefügt
- **Single-Leg Leg Extension** (Beinstrecker-Tauschgruppe) und **Plate Cocoon** im Übungskatalog. Die Option „Seiten ausgleichen" tauscht auch die beidseitige Leg Extension gegen die einbeinige Fassung.

## [1.51.14] – 2026-11-29

### Geändert
- **Slayer, freiwilliger fünfter Tag: dynamischer Unterkörper, Plage.** Die Beinarbeit läuft jetzt über KB Sumo High Pull (4 × 8-10, die Hüfte initiiert den Zug, die Schultern bekommen oben ihren Reiz; Zuhause über die Kurzhanteln, Unterwegs Band Upright Row), Pistol Squats als Leiter (Box → Gegengewicht → freie Pistole; bei hoher Alltagslast führt die App im Studio automatisch auf Leg Extension), direkt danach Deficit Calf Raise mit DB oder KB und Myo-Finish, dann Jackknife für den Kern (rotationsfrei, der Montag mit Russian Twist bleibt frisch). Danach eine kurze Plage. Der Lauf ist raus, die Wahl auf der Bestien-Karte entfällt damit, der Tag liegt mit Warm-up und Ausklang bei gut 45 Minuten und läuft zuhause wie im Studio.

### Hinzugefügt
- **KB Sumo High Pull, Jackknife und Deficit Calf Raise** im Übungskatalog; Deficit Calf Raise gehört zur Waden-Tauschgruppe, KB Sumo High Pull zur neu befüllten Sumo-Pull-Gruppe (Gesäß, Beinbeuger, Schultern). Pistol-Squat-Varianten bekommen Leg Extension als geführte Variante für Phasen mit hoher Alltagslast.

## [1.51.13] – 2026-11-26

### Geändert
- **Leichter nach Pause erst ab 21 Tagen:** 21–34 Tage 5 %, ab 35 Tagen 10 % (vorher ab 14 Tagen 10 %). Übungen im A/B-Wechsel, etwa das Kontrasttraining, verlieren damit nicht mehr bei jedem Mal 10 %.

## [1.51.12] – 2026-11-26

### Behoben
- **Abgeschlossene Einheiten bleiben, wie du sie gemacht hast.** Hatte eine Einheit Übungen von ausgefallenen Tagen übernommen (und dafür Langschwert und Bestie abgegeben), fiel dieser Ausgleich nach dem Abschließen wieder heraus: Langschwert und Bestie standen offen da, die übernommenen Übungen fehlten. Jetzt merkt sich die App beim Abschließen die Fassung der Einheit. Gilt für Einheiten, die ab jetzt abgeschlossen werden; eine schon abgeschlossene einmal „Wieder öffnen“ und neu abschließen.

## [1.51.11] – 2026-11-25

### Behoben
- Eine Einheit, die an einem trainingsfreien Tag nachgeholt wird (etwa die Donnerstags-Einheit am Mittwoch), springt nicht mehr auf den ersten Tag der Woche. Sie bleibt auf ihrem geplanten Tag; ausgefallene Einheiten bleiben auf ihren Tagen, statt mitzurutschen. Damit zeigt die erledigte Einheit auch wieder, was du tatsächlich gemacht hast.

## [1.51.10] – 2026-11-25

### Behoben
- **Archer Ring Rows:** Auf der höchsten Stufe steigen die Wiederholungen weiter (zuletzt 3 × 12 → heute 3 × 14), statt beim Bereichsende 10 stehen zu bleiben und auf Zusatzlast zu warten.
- Archer-Varianten (Ring Row, Push-Up, Pull-Up) zählen beide Seiten: Wiederholungen sind immer gerade, gesteigert wird um 2.

## [1.51.9] – 2026-11-25

### Behoben
- Wer nach Ausfällen schon die kurze Woche gewählt hatte, bekam den Wiedereinstieg nicht mehr angeboten. Jetzt steht oben „Stattdessen Wiedereinstieg“; die Kurz-Markierungen der offenen Einheiten fallen dann weg.

## [1.51.8] – 2026-11-25

### Neu
- **Wiedereinstieg nach Ausfällen:** Neben der kurzen Woche bietet die App nach zwei Ausfällen einen Wiedereinstieg an. Er läuft rollend: ab deiner nächsten Einheit vier Tage lang (sie eingeschlossen), wie eine Entlastung mit halben Sätzen, gleichen Gewichten und ohne Bestien. Fällt darin noch etwas aus, wird nichts verschoben. „Normal weiter“ beendet ihn.
- **Bauchatmung** in der Cool-down-Bibliothek: über ✎ hinzufügen, Minuten auf der Karte wählen (Standard 3).

### Geändert
- Das lockere Gehen (2 Minuten) vor dem Cool-down ist entfallen.

## [1.51.7] – 2026-11-23

### Neu
- **Geschätzte Dauer nach deinem Tempo:** Die App lernt aus den Uhrzeiten deiner Häkchen, wie lange Pause und Satz bei dir dauern, getrennt nach Übungsart (Kraft, Körpergewicht, explosiv) und Ausrichtung des Ordens. Median der letzten 30 Zyklen, Ausreißer zählen nicht.
- **Kurze Woche nach Ausfällen:** Fallen zwei Einheiten aus (diese oder letzte Woche), bietet die App an, die (übrige) Woche kurz zu trainieren.

### Geändert
- **Intensiv** ist immer wählbar und steigert jetzt auch Gewichts- und Körpergewichtsübungen um den nächsten Schritt (Gewicht oder Wiederholung).
- **Kurz** kürzt auch die Skill-Karte um einen Satz.
- **Anpassen-Menü entschlackt:** alle Tagesoptionen in einer Zeile, „Fällt aus“ eingeschlossen; keine Erklärsätze mehr (die stehen in der Hilfe).

### Behoben
- Bei hoher Alltagslast konnten nach dem Tausch in geführte Varianten zwei Maschinen im Superset landen. Jetzt laufen sie nacheinander.

## [1.51.6] – 2026-11-23

### Geändert
- **Bestien ausgefallener Einheiten zurück in den Pool:** Wer seine Woche loggt, für den zählt bei der Abwechslung nur noch, was wirklich lief. Die Bestie einer ausgefallenen oder nicht gemachten Einheit kann gleich wieder gezogen werden und zählt auch nicht zur Dosis. Ohne jedes Log in einer Woche zählt weiter die Planung.

## [1.51.5] – 2026-11-22

### Behoben
- **Einheit fällt aus:** Bleiben in der Woche noch mehrere Einheiten, wird der letzte offene Tag nicht mehr zum zusammengewürfelten Ganzkörpertag (beim Slayer: Donnerstag aus → der Kontrast-Freitag verlor seine Sprünge). Ganzkörper nur noch, wenn in der ganzen Woche nur eine Einheit stattfindet.
- Eine Übung wandert nicht mehr an einen Tag, der dasselbe Bewegungsmuster schon hat (etwa Deficit Push-Ups zum Bankdrücken). Fehlt dadurch Volumen, stockt die App dort einen Satz auf.
- Freiwillige Tage (Slayer am Samstag) übernehmen nichts mehr von ausgefallenen Tagen.
- Ein ausgefallener Tag zeigt keinen Schwerpunkt mehr.

## [1.51.4] – 2026-11-16

### Neu
- **Sterne händisch abhaken:** Unter Setup › Können lässt sich jedes Kriterium abhaken, das du schon kannst. Eingetragene bleiben fest abgehakt.

### Behoben
- Leitern auf der höchsten Stufe (etwa Archer Ring Row): Die Schätzung aus dem Zug-Vermögen setzte das Ziel jedes Mal auf den Bereichsanfang (8) zurück. Jetzt gilt dein Stand: oben im Bereich, nach zweimal oben mit Zusatzlast. Letzte Stufen ohne Zusatzlast steigern ohne Obergrenze weiter.

## [1.51.3] – 2026-11-16

### Neu
- **Lernpfade für alle Skill-Sterne:** Jedes Kriterium hat Vorstufen, etwa zum einarmigen Klimmzug: Archer-Klimmzug → einarmig mit Band → mit Finger-Hilfe → einarmige Negative → einarmiger Klimmzug im Untergriff. Die Skill-Karte übt die erste offene Vorstufe. 21 neue Übungen dafür.
- **Sterne aufklappen:** Unter Setup › Können zeigt jeder Bereich alle Sterne mit ihren Kriterien, was geschafft ist und den Weg zum nächsten Stern.
- **Side Hyperextension** (seitlich auf der 45°-Bank) als Tauschoption für den KB Russian Twist: 24 Wiederholungen (12 je Seite) mit Körpergewicht, danach mit Scheibe.

### Geändert
- Ein Stern gilt erst, wenn **alle** seine Kriterien geschafft sind. Ein einzelnes Können-Häkchen (etwa Dragon Flag) gibt keine ganzen Sterne mehr.
- Skill-Karte: zwei Sätze statt drei. Sie bleibt in der laufenden Einheit stehen, auch wenn du dort ein Kriterium schaffst.
- Karten zeigen keine Pausen- und Übergangszeiten mehr in der Überschrift (der Timer läuft weiter).
- Leitern zeigen keinen Rechenhinweis zum Zug-Vermögen mehr.
- Skipping Jumps: Beschreibung korrigiert (Skipping auf der Stelle wie im Lauf-ABC).
- **Zwei Bestien in einem Slot:** je Bestie eine eigene Karte mit eigener Dauer, eigenem Timer, eigenen Runden und eigener Bestzeit.
- Cool-down nach Muskel-, Dehn- und Freitagseinheiten (u. a. Slayer): ohne Türrahmen-Dehnung am Ende.
- **Jede Einheit endet mit Trapez und Nacken lösen:** Duoball an der Wand, 60 s je Seite; ohne Ball Trapez-Dehnung mit Anspannen und Loslassen. Dafür sind einige kurze Einheiten (Herald, Scout Schwert, Pilgrim Intervalle, Alchemist Stab und Atem) mit 5 Minuten mehr angegeben.

## [1.51.2] – 2026-11-16

### Geändert
- **Slayer, Montag:** Der KB Russian Twist bleibt immer frei, auch in Wochen mit hoher Last (kein Tausch gegen den Cable Woodchopper mehr).
- **Warm-up bei Überkopfdrücken:** Zusätzlich Brustwirbelsäule strecken (Rolle, ohne Rolle im Stehen) und Latissimus an der Box dehnen. Beide begrenzen oft, wie weit die Arme über den Kopf kommen.

### Behoben
- Gewichte neben den Stufen eines Geräts (etwa Kabel 13,19 kg nach einer Umrechnung) landen jetzt auf der nächsten echten Stufe, auch beim nächsten Sprung.

## [1.51.1] – 2026-11-16

### Geändert
- **Slayer, Montag:** Bankdrücken mit Kurzhanteln statt Langhantel. Tiefere Dehnung, und das schwere Langhantel-Bankdrücken bleibt dem Freitag im Kontrastpaar. Das Startgewicht schätzt die App aus deinem Bankdrücken. Gilt für die laufende Phase nach „Übernehmen“ im Plan.

## [1.51.0] – 2026-11-16

### Neu
- **Skill-Sterne:** Drücken, Ziehen, Beine und Körperbeherrschung mit bis zu fünf Sternen (Drücken vier), je Stern ein oder mehrere Kriterien (z. B. Ziehen ★★: 5 Klimmzüge, Beine ★★★★: 5 Shrimp Squats, Beine ★★★★★: 5 Pistol Squats). Ein Stern ist verdient, sobald ein Kriterium im Training geloggt ist. Setup › Können zeigt Sterne und nächstes Ziel, Stand zeigt die Summe.
- **Schwerpunkt Skill:** übt an zwei Tagen zu Beginn der Einheit die Dimension mit den wenigsten Sternen auf den nächsten Stern hin, mit einer Übung, die am Ort geht.
- **Ordensstart:** Beim ersten Öffnen einer Phase fragt die App einmal, was mitwachsen soll (Empfehlung vorgewählt, Abgedecktes ausgegraut), und ob du die Seiten ausgleichen willst.
- **Seiten ausgleichen:** je Einheit eine Nebenübung für Oberkörper und eine für Beine einseitig, schwächere Seite zuerst. Hauptübungen bleiben beidseitig. Auch im Plan bei der Phase schaltbar.
- **Slayer, Samstag:** Über der Karte wählst du Bestie oder 30 Minuten lockere Grundlage. Gilt für eine laufende Slayer-Phase nach „Übernehmen“ im Plan.
- Neue Übungen für die Sterne: Wall Handstand Push-Up, One-Arm Push-Up, Muscle-Up, One-Arm Pull-Up, Front Lever, Shrimp Squat, Crow Pose, Tuck Planche, Planche, Dragon Flag; dazu Single-Leg Seated Leg Curl.

### Geändert
- Die Können-Häkchen zählen beim Umstieg als Sterne. Schwert, Langschwert und Stab bleiben Häkchen.
- Übungsleitern starten auf der Stufe deiner Sterne.
- Der automatische Schwerpunkt laufender Phasen wird einmal neu bestimmt, damit Skill wählbar ist. Beim Slayer ist das Skill.
- Freiwillige Tage (wie Slayer am Samstag) tragen keinen Schwerpunkt mehr, damit er nicht mit dem Tag ausfällt.

## [1.50.0] – 2026-11-16

### Neu
- **Slayer als Pilot des neuen Wochenaufbaus:**
  - **Montag (Oberkörper schwer):** Bankdrücken, Close-Grip Chin-ups mit Weste (bei hoher Last Close-Grip-Latzug), Dips, Reverse Fly – jetzt einzeln statt im Superset –, zum Schluss Skipping Jumps (30, so schnell wie möglich) im Wechsel mit KB Russian Twist (24 Wdh, 12 je Seite). Keine Bestie mehr.
  - **Dienstag (Arme und Schultern):** Schulterdrücken an der Multipresse, Curls, Trizeps über Kopf, Face Pull, Seitheben und neu Seated Cable Crunch mit Seil. Kein enges Bankdrücken, keine Dead Bugs.
  - **Donnerstag (Schwert, Muskel, Bestie):** Langschwert, Deficit Push-ups mit Ring Rows, Seitheben, dann die einzige Bestie der Woche. Sie füllt auf, was in der Woche fehlt – Bedarf vor Abwechslung, Rumpf eingeschlossen. Pallof Press und Rumpf-Superset entfallen.
  - **Freitag:** Kraft Kontrast wie zuletzt umgebaut.
  - Gilt für eine laufende Slayer-Phase nach „Übernehmen“ im Plan.
- **Warm-up je Einheit (zuerst im Slayer):** Die App stellt das Warm-up aus den Übungen des Tages zusammen – Cat-Cow jeden Tag, Nacken, Türrahmen-Dehnung und Ausschultern für den Oberkörper, Kneeling Knight, 90/90 und bei Kniebeuge oder Kreuzheben Frosch für die Beine. Ein reiner Oberkörpertag dehnt nichts an den Beinen.
- **Slayer, Montag:** Am Ende des Warm-ups 2 × 40 m Sprint, wo der Ort Sprints erlaubt, sonst 15 High Jumps.
- Neue Übungen: Close-Grip Chin-Up, Close-Grip-Latzug, Seated Cable Crunch, Skipping Jumps.

### Geändert
- Das Lastsymbol unter der Dauer ist weg; die Kopfzeile zeigt die Alltagslast schon.
- **Jeder Orden hat ein Primär- und ein Sekundärziel** (Muskel, Kraft, Athletik, Kondition, Ausdauer, Skill, Beweglichkeit, Wohlbefinden). Zu sehen im Almanach bei den Orden.
- **Schwerpunkt ausgegraut, wenn der Orden ihn schon trainiert:** Was das Sekundärziel abdeckt, steht im Schwerpunkt-Slot als „trainiert der Orden schon“ und wird nicht automatisch gewählt (Athletik = Sprungkraft und Schnelligkeit, Kondition = Anaerob, Ausdauer = Ausdauer). Beim Slayer bleibt damit vorerst kein Schwerpunkt übrig; die App füllt „mehr vom Ordensziel“ auf, bis der Schwerpunkt Skill kommt.
- **Slayer, Kraft Kontrast:** Die Kontrastpaare stehen in beiden Wochen am Anfang der Einheit (B-Woche: erst Kreuzheben mit Weitsprung und Rudern mit Jump Shrug, dann Kniebeuge und Bankdrücken). Bei hoher Last bleiben Kniebeuge und Bankdrücken immer frei, Kreuzheben und RDL werden immer zum Cable Pull-Through, Rudern zum Kabelrudern – auch als Kontrastpartner. Gilt für eine laufende Slayer-Phase nach „Übernehmen“ im Plan.
- **Steigern ohne feste Obergrenze:** Bei der doppelten Progression steigen die Wiederholungen jetzt so weit, bis der nächste Gewichtssprung nach Epley am unteren Ende des Bereichs oder höchstens 2 darunter landet. Beim Seitheben 12–15 mit 1,5-kg-Hanteln heißt das: mit 4 kg bis 25 Wiederholungen, dann 5,5 kg ab etwa 10. Die alte Grenze von 15 Wiederholungen entfällt. Ortswechsel bleiben wie gehabt.

### Behoben
- **Dip wieder wählbar, wenn die App die Dip-Maschine vorschlägt:** Ist eine Stelle an einem Tag mit hoher Last geführt, steht das freie Original im Tauschen-Menü. Wählst du es, bleibt es frei.
- **Schwerste Hantel am Ort erreicht:** Statt nach dem oberen Ende zurück auf das untere Ende zu fallen (4 kg × 28 → 4 kg × 12), steigen die Wiederholungen weiter, ohne Obergrenze. Die Karte sagt „Schwerer gibt es hier nicht“.

## [1.49.0] – 2026-11-13

### Geändert
- **Große Gewichtssprünge: schnell hoch statt viele Wiederholungen:** Liegt die nächste Hantel weit weg (etwa 4 → 6 kg beim Seitheben) und reicht deine Leistung schon darüber hinaus, schlägt die App gleich das höhere Gewicht vor, mit Wiederholungen unter dem Bereich (aus 4 kg × 28 wird 6 kg × 9), statt beim alten Gewicht 12–15 Wiederholungen. Das gilt auch, wenn der Stand aus einem anderen Wiederholungsbereich oder Ort kommt – außer, ein leichteres Gewicht passt noch in den Bereich.
- **Cups im Almanach ehrlich:** Ausgelassene Tests (etwa der Cooper-Test bei Eis) bleiben dort offen, bis sie einen Wert haben. Der Cup der Testwoche selbst bleibt verdient.
- **Frei testen:** Unter Almanach › Cups lässt sich jeder Test jederzeit machen, wie eine Bestie aus dem Bestiarium. Freie Werte zählen als Checkpoint: Sie stehen im Stand und können einen Schwerpunkt freigeben, gelten aber nicht als Testwoche.
- **Keine Erklärzeilen mehr unter Bestien und Finishern** (etwa „Rumpf-Finisher statt …“).
- Texte zur Testwoche: vier Cups an bis zu drei Tagen.
- **Isolationsübung ohne jeden Ersatz entfällt still:** Gibt es am Ort für einen Curl, ein Seitheben oder eine Trizepsübung gar nichts – keine Bänder, kein Kabel, keine Hanteln, keine Stange oder Ringe –, fällt sie weg und die Karte zeigt nur „entfällt (ohne Gerät)“. Mehrgelenkige Übungen bleiben mit dem Hinweis auf fehlendes Equipment stehen.

## [1.48.1] – 2026-11-13

### Geändert
- **Ersatz für jede Bandübung:** Ohne Bänder am Ort nimmt die App der Reihe nach Kabel, Kurzhanteln, Kettlebell, Langhantel, dann Stange oder Ringe, zuletzt Körpergewicht. Beispiele: Band Curl → Cable Curl, Kurzhantel-Curl, Langhantel-Curl, Ring Curl, Chin-Up; Band Row → Kabelrudern, Kurzhantelrudern, Ring Row, Table Row; Band Pallof Press → Dead Bug; assistierte Klimmzüge → negative Chin-Ups.
- Neue Übungen: **Ring Curl** (Bizeps an den Ringen, Körperwinkel steuert die Last) und **Außenrotation in Seitlage mit Kurzhantel** (Rotatorenmanschette).

## [1.48.0] – 2026-11-13

### Geändert
- **Bänder wieder echtes Equipment:** Unter Setup › Equipment sind Widerstandsbänder ein Häkchen wie Ringe oder Kabelzug; die Stärken stehen darunter, sobald es gesetzt ist. Ohne Häkchen gibt es am Ort keine Bandübungen und keine Band-Bestien. Ein Profil, das Stärken aus einer Vorlage geerbt hat, zeigt das Häkchen gesetzt – einmal abwählen genügt.
- **Ersatz ohne Bänder:** Band Curl wird zum Kurzhantel-Curl (oder Kabel-Curl), Band Face Pull zum Face Pull am Kabel (oder Kurzhantel-Reverse-Fly).

## [1.47.0] – 2026-11-13

### Geändert
- **Schlanke Testwoche:** Getestet wird nur noch, was das Training nicht selbst misst. Weg sind die 5RM-Tests, Klimmzüge, Liegestütze, Crunches, Dead Hang, Wall Sit, Sit and Reach, Stock-Durchführen und der Stichtest (mit ihnen der Durendal-Cup). Es bleiben: im Park Sprint, 5-10-5, Standweitsprung, Hochsprung, Medizinballwurf und der Cooper-Test; im Studio Körpergewicht, Burpees und 500 m Rudern; zuhause die Bestie auf Zeit. Draußen und Rudergerät liegen nie am selben Tag. Alte Werte bleiben im Verlauf.
- **Medizinballwurf nach Ausrüstung:** Ohne Medizinball im Profil des Park-Tags entfällt der Test von selbst und blockiert den Cup nicht.
- **Bestie auf Zeit als eigener Cup:** Arondight ist verdient, sobald die Zeit dieser Testwoche steht – oder du lässt ihn aus.
- **Laufender Stand statt Testwoche für Kraft und Kraftausdauer:** Nach jeder Einheit schätzt die App aus dem Log dein Maximum je Übung mit Gewicht (gegen deinen eigenen Bestwert) und deine Maximalwiederholungen in Liegestütz- und Klimmzug-Äquivalenten (mit Norm). Die Reserve kommt aus deiner Bewertung je Übung. Zu sehen im Stand, Spalte „Stand“ und aufgeklappt.
- **Päckchen aus dem Log:** Die Päckchengröße für Liegestütze und Klimmzüge in Bestien folgt laufend diesem Stand (60 %), nicht mehr nur der Testwoche.
- **Checkpoints im Schwerpunkt:** Bei Sprungkraft oder Schnelligkeit steht alle vier Wochen ein Versuch in der Schwerpunkt-Karte. Zweimal in Folge besser, dann wird der Schwerpunkt frei und der nächste Bereich rückt nach – mitten in der Phase, ohne hin- und herzuspringen.
- **Schwerpunkte nur noch, wo sie etwas bringen:** Schnelligkeit, Sprungkraft, Anaerob und Ausdauer. Kraftausdauer trainiert fast jeder Orden mit, Beweglichkeit halten Warm-up und Cool-down (aufbauen: Paladin oder Dancer). Eine laufende Phase mit einem dieser beiden bekommt automatisch eine neue Wahl.

### Behoben
- **Automatischer Schwerpunkt springt nicht mehr:** Sobald eine Phase läuft, hält die App ihre automatische Wahl fest. Testwerte, Trainingseinheiten und deine eigene Auswahl verschieben die Empfehlung danach nicht mehr; wer von einer eigenen Wahl auf „Automatisch“ zurückstellt, landet wieder bei derselben Empfehlung. Vorher rechnete die App die Wahl bei jedem Öffnen aus dem aktuellen Stand neu – frische Testergebnisse oder ein früheres Ende der Testwoche konnten sie kippen.

## [1.46.0] – 2026-11-13

### Geändert
- **Weste im Superset geteilt:** Trägt eine Übung die Weste, bekommt die Partnerübung dieselbe Weste, wenn sie Zusatzlast verträgt – mit Wiederholungen ab 6 (weiter Muskelaufbau-Bereich). So bleibt das Superset und mit ihm die Zeitersparnis; nur wenn das nicht geht, laufen beide nacheinander.
- **Slayer Donnerstag:** Deficit Push-Ups und Ring Rows im Superset mit gleich vielen Sätzen (je 3).

## [1.45.0] – 2026-11-13

### Geändert
- **Slayer Donnerstag ohne freies Üben:** Der Langschwert-Block zeigt nur noch den Inhalt deiner Stufe (auf der Meisterhieb-Stufe mit der 4-Minuten-Bahn); die 10 Minuten freies Üben fallen weg. Der Tag ist etwa 50 statt 60 Minuten lang.

## [1.44.0] – 2026-11-13

### Neu
- **Schwerpunkt-Tage selbst wählen:** Unter Plan › Deine Woche schaltest du je Trainingstag „Schwerpunkt“ an oder aus. Schwerpunkt-Karte und „Mehr vom Ordensziel“ landen nur an erlaubten Tagen; „erster und mittlerer Tag“ zählt jetzt nach Wochentagen.
- **Übertrag auf Leitern:** Wer genug Klimmzüge kann (Test, Log oder eigenes Päckchen), rudert nicht auf der Grundstufe: Ist die aktuelle Ringrudern-Stufe klar zu leicht, setzt die App sie hoch (bei 10 Klimmzügen: Archer Ring Row) und sagt, warum. Nur nach oben; die Anteile je Stufe sind Schätzungen.
- **Weste im Superset:** Tragen nicht alle Übungen eines Supersets die Weste, laufen sie nacheinander – kein An- und Ausziehen mitten im Superset.

### Geändert
- **Slayer verdichtet:** Montag Bankdrücken + Langhantelrudern und Dips + hinterer Delta + Seitheben als Supersets (etwa 52 statt 57 Minuten), Donnerstag Deficit Push-Ups + Ring Rows als Superset.

### Behoben
- Eigene Päckchen mit Bestien-Namen („Ring Rows“) greifen jetzt auch bei der Übung „Ring Row“.

## [1.43.0] – 2026-11-13

### Geändert
- **Slayer Dienstag neu (Schultern und Arme):** drei Supersets statt acht Blöcken, für Multipresse und Kurzhanteln: Band Face Pull (an der Multipresse) + Schulterdrücken an der Multipresse + Dead Bug, enges Bankdrücken an der Multipresse + Incline Curl, Overhead Triceps Extension + Hammer Curl (gleiches Gewicht). Seitheben, Reverse Curl, Upright Row und der Arm-Finisher fallen weg; etwa 45 statt 55 Minuten.
- **Slayer: weniger direktes Schultervolumen.** Seitheben und hinterer Delta je 6 Sätze pro Woche statt 9 (Seitheben Montag und Donnerstag, hinterer Delta Montag plus Face Pull am Dienstag); Drücken und Schwert tragen die Schulter mit.
- **Schwerpunkte überarbeitet (Auswahl des Nutzers):** Sprungkraft jetzt Strecksprünge + Pogo Hops (auf der Stelle); Kraftausdauer jetzt die Testübungen (je ein Satz Liegestütze und Klimmzüge bis 2 vor Schluss, Wall Sit 60 s, Dead Hang); Anaerob 6 × 15 s hart / 45 s locker. Schnelligkeit, Beweglichkeit und Ausdauer bleiben.

### Neu
- **Multipresse** als eigenes Gerät im Equipment-Profil (Hochschule ohne andere Maschinen); zwei neue Übungen: Schulterdrücken und enges Bankdrücken an der Multipresse.
## [1.42.0] – 2026-11-12

### Neu
- **Päckchen-Anker für Leitern:** Startet ein Leiter-Slot ohne eigenen Stand und liegt dein eigenes Päckchen über dem Wiederholungsbereich, beginnt die Leiter gleich eine Stufe höher (Ring Row mit Päckchen 15 und Bereich 8–10 startet bei „Füße erhöht" statt bei der Grundstufe). Die gezeigte Stufe wird mit der Einheit übernommen; verdiente Stände bleiben unberührt.
- **Ring-Row-Leitern enden in der Weste:** Ring Row, Ring Row (Füße erhöht) und Archer Ring Row gelten jetzt als vestenfähig. Zweimal am oberen Ende der letzten Stufe angelangt, läuft die Übung mit Weste oder Gürtel weiter wie eine Hantelübung.

### Geändert
- **Kontrastpaare überall gleich:** Übergang 20 Sekunden, Pause bis zum nächsten Paar 2:30 Minuten — jetzt in allen Orden (Huntsman und Olympian angeglichen, Slayer seit 1.41).

## [1.41.1] – 2026-11-12

### Behoben
- **Pausenanzeige bei Kontrastpaaren:** 2:30 Minuten Pause stand als „3 Min" da (kaufmännisch gerundet) — jetzt steht „2:30 Min", ganze Minuten bleiben „3 Min".

## [1.41.0] – 2026-11-12

### Geändert
- **Slayer-Kontrastpaare:** Der Übergang zwischen schwerer und explosiver Übung dauert 20 Sekunden, die Pause bis zum nächsten Paar 2:30 Minuten (zuvor 30 s / 3 Min).
- **Umrechnung am anderen Ort nie aufgebläht:** Gibt es das gespeicherte Gewicht am Ort nicht, rechnet die App wie bisher nach Epley um — aber nie über die Bereichsobergrenze hinaus (höchstens die Lücken-Obergrenze, 15/20 Wiederholungen). Passt keine Stufe in den Bereich, nimmt sie lieber die nächstschwerere Stufe und setzt die Wiederholungen etwas unter den Bereich, als leichteres Gewicht mit aufgeblähten Zahlen (DB Lateral Raise 3 × 27 war das Extrem). Ausnahme: Hat der Ort gar nichts Schwereres, etwa eine einzelne Kettlebell, bleibt es bei der höheren Zahl, begrenzt auf 30. Nach einer harten Einheit bleibt es bei der leichteren Stufe.

### Entfernt
- **Dosiszeile unter der Bestie:** In der Einheit steht unter der Bestie nur noch der Hinweis des Tages. Was die Bestien zur Woche beitragen, steht unter Stand — dort bleibt es, und es zählt genauso weiter.

## [1.40.0] – 2026-11-12

### Neu
- **Begründung der geführten Übungen einklappbar:** In der Einheit zeigt statt des Textklotzes nur noch das Lastsymbol (der Balken) an, dass heute an Maschine oder Kabel trainiert wird — ein Tippen klappt die Begründung auf.

### Behoben
- **Back Squat startet im Wiederholungsbereich:** Ein übernommener Stand mit Ziel über dem neuen Bereich (etwa 7 aus der Lückenleiter eines älteren Ordens bei „5–6“) startet umgerechnet im Bereich statt darüber — die Lückenleiter selbst bleibt unangetastet, nur der ordensfremde Start wird vorsichtig umgerechnet.

### Entfernt
- **Anlaufwochen-Hinweis in „Heute“:** Der Tag „Anlaufwoche · Tage ab …“ entfällt; die Woche zeigt ohnehin nur die Einheiten ab dem Beginntag.

## [1.39.0] – 2026-11-12

### Neu
- **Testwoche abschließen:** „Testwoche abschließen“ am Ende der Testwoche beendet sie vorfristig — die Woche endet gestern, der folgende Orden beginnt sofort als Anlaufwoche (die Einheiten ab heute, der Orden endet wie geplant). Stehen noch Cups aus, zeigt der Knopf die Zahl an; sie bleiben im Almanach nachholbar, das Urteil des Turniers bleibt der Testwoche selbst vorbehalten.

## [1.38.0] – 2026-11-12

### Neu
- **Cups nachholen:** Im Almanach unter „Cups“ lassen sich versäumte Tests jederzeit nachholen — die jüngste Testwoche mit offenen Cups, ohne Warm-up und Cool-down, unter Alltagsbedingungen. Ein Wert ersetzt wie in der Testwoche den alten („Korrigieren“), „Auslassen“ gilt auch hier; WHO-5 und das Urteil des Turniers bleiben der Testwoche selbst vorbehalten. Bei der Bestie auf Zeit zählt auch eine nachträglich gespeicherte Zeit zur Testwoche.
- **Anlaufwoche:** Beginnt ein Orden mitten in der Woche, zählt die Woche als volle Woche 1 — angezeigt und verbucht werden nur die Einheiten ab dem Beginntag („Anlaufwoche“ in „Heute“, Hinweis im Phasenblatt). Der Orden endet wie geplant; ein früher gesetztes Ende kürzt die letzte Woche symmetrisch. Flugblatt, WHO-5 und Wochenrückbuchung rechnen mit der kleineren Woche.

### Geändert
- Speichern und Auslassen von Testwerten läuft über eine gemeinsame Stelle in der Engine (Testwoche und Nachholen nutzen dieselben Regeln: ein Wert je Test, Variante und Testwoche).

## [1.37.0] – 2026-11-11

### Neu
- **Testwerte im Verlauf:** 5RM (als Satz mit fünf Wiederholungen, schätzt auch das 1RM), Max-Wiederholungen bei Klimmzügen und Liegestützen sowie Dead Hang und Wall Sit ziehen in den Verlauf der Übungen ein, markiert als „Test“.
- **Blick über die Testwoche hinaus:** › oben in der Testwoche zeigt die erste Woche des nächsten Ordens als Vorschau; ‹ führt zurück.
- **„Testtag geschafft“**, sobald alle Cups des Tages durch sind. Abschließen musst du einen Testtag nicht, jeder Wert ist sofort gespeichert.

### Geändert
- **Wohlbefinden (WHO-5) ist kein Cup mehr**, sondern kommt alle zwei Wochen am Ende der Trainingswoche (Woche 2, 4, … eines Ordens) unter der letzten Einheit; „Diesmal nicht“ überspringt. Die Auswertung der Testwoche nimmt den jüngsten Wert der vier Wochen davor.

## [1.36.0] – 2026-11-11

### Neu
- **Timer für Tests auf Zeit:** Start, 4 s, um in Position zu kommen, dann läuft die Zeit. Dead Hang und Wall Sit: Stopp tippen, die Sekunden stehen im Feld. Burpees 1 Min und Cooper 12 Min: stoppt von selbst mit Signal.
- **Korrigieren:** Ein gespeicherter Testwert lässt sich ersetzen (ein Wert je Test und Testwoche); bei der Bestie auf Zeit korrigiert erneutes Speichern die Zeit dieser Woche.
- **Auslassen:** Tests ohne Material lassen sich bewusst auslassen.

### Geändert
- **Ein Versuch je Test**, überall: Sit and Reach eingrooven und werten, was 2 s hält; Dead Hang und Wall Sit einmal, aufgewärmt ist der erste der beste. Sprints, Sprünge und Würfe vorher im Warm-up locker.
- **Ein Cup ist erst verdient, wenn er vollständig ist** (jeder Test mit Wert oder ausgelassen, im Joyeuse-Cup auch der WHO-5). Vorher gab es Haken und Urteil schon nach dem ersten Test.
- **Erledigte Tests klappen ein** wie Übungen in einer Einheit; antippen öffnet sie wieder.

## [1.35.0] – 2026-11-11

### Geändert
- **Mehr vom Ordensziel:** Findet „Automatisch“ keinen Schwerpunkt, legt die App an einem Tag etwas vom Hauptziel nach (Muskel: 2–3 Sätze für die größte Lücke; Kraft: ein schwerer Satz; Kondition: 10 Min Grundlage; Schnellkraft: zwei frische Sätze Sprünge; Skill und Beweglichkeit: eine Runde mehr im Flow) – nur, wenn es kein Junk-Volumen wäre. Auch kurze Orden ohne Schwerpunkt-Slot bekommen es.
- **„Für diesen Orden entfernen“** an Schwerpunkt- und Auffüll-Karte: schaltet beides für die Phase ab (wie ein Übungstausch, nur ohne Ersatz); zurück im Plan unter Schwerpunkt „Automatisch“.
- **Schwerpunkt-Karte nennt den echten Zweck** (Testdefizit, Erhalt, Double down, Sekundärziel, selbst gewählt) statt immer „Erhaltung“.
- **Schwerpunkt bleibt automatisch:** „Übernehmen“ in der Auswertung schreibt nichts mehr fest; einmalig gehen festgeschriebene Schwerpunkte, die ohnehin der automatischen Wahl entsprechen, zurück auf „Automatisch“.
- **Harlequin wählt je Phase:** Zu Beginn jeder Harlequin-Phase nimmt die App so viele Orden, wie die Phase Wochen hat – zuerst die, die in früheren Harlequin-Phasen am längsten nicht oder nie dran waren, bei Gleichstand die, die zum Zeichen passen. Bisher begann jede Phase wieder mit denselben vier Orden.

## [1.34.3] – 2026-11-11

### Geändert
- **Tagesknöpfe schmal, nur mit Wochentag** (✓ erledigt, × fällt aus). Darunter eine **Fokuszeile**: der Fokus der Einheit, der Ort und die Ausrüstung, die der Tag braucht (aus den Übungen am Ort, den Bestien und dem Waffenblock).
- Die Kurzlabels aus 1.34.0 sind verworfen; der Entwurf ist entfernt.

## [1.34.2] – 2026-11-11

### Geändert
- **Explosives nach vorn** in vier Orden: Huntsman (Shuttle Runs vor die Bestie), Olympian Bonus (Pogo Hops vor das Seil), Skirmisher Bonus (Pogo Hops vor die Bestie), Scout „Seil“ (Seilsprints vorn, Pogo Hops als kraftvolles Ende).
- **Kraftvolles Ende:** Ein kurzes Sprungstück ganz am Schluss ist erlaubt, wenn die Einheit explosiv beginnt – höchstens eine Rolle je Orden. Die Prüfung kennt keine Ausnahmen mehr.

### Neu
- **Ohne Springseil:** Jede Seilübung hat einen festen Ersatz (Seilsprints → High Knees auf der Stelle, Seilspringen → Pogo Hops bzw. leise Mountain Climber, Mischformen → die seilfreie Hälfte). In Bestien werden Single Unders zu Pogo Hops (mutiert).

## [1.34.1] – 2026-11-11

### Neu
- **Mutierte Lastbestie:** Passt das vorhandene Gewicht nicht zum Vorschlag (mehr als 10 % daneben), passt die App die Wiederholungen der Lastübungen an – schwerer Sack, weniger Wiederholungen, leichter, mehr. Mutierte Läufe zählen nicht als Rekord und steuern die Progression nicht.
- **Sandsäcke im Equipment-Profil:** eigene Gewichte eintragen (z. B. 15; 25). Ohne Liste wie bisher beliebig in 5-kg-Schritten.

### Geändert
- **King steigt bei den Muskeln** (statt sanft); Kondition bleibt sanft. Die langen Bestien passen damit ins Ziel statt darüber.
- **Tiamat:** keine Übung mehr doppelt; jetzt Bent-Over Row · Romanian Deadlift · Ground-to-Shoulder.

### Intern
- Stichprobe zur Obergrenze rechnet Entlastungswochen wie die App (reduziert); King wieder unter 15 %.

## [1.34.0] – 2026-11-11

### Neu
- **Notiz an der Übung:** Ein kleiner Stift neben dem Übungsnamen nimmt eine Zeile auf, die du beim nächsten Mal wieder brauchst („Sitz 4“, „Rolle auf Loch 6“). Sie steht grau unter dem Namen, gilt je Übung und Ort über alle Orden und Wochen; leer speichern löscht sie.
- **Hilfe mit Suche:** Suchfeld oben, Abschnitte aufklappbar und anfangs zu; die Suche öffnet die Treffer, blendet den Rest aus und markiert die Fundstellen. Die Quellenliste wird mit durchsucht.

### Geändert
- **Tagesknöpfe:** können ein kurzes Label tragen (höchstens 10 Zeichen, die volle Bezeichnung steht im Tooltip); lange Namen werden nicht mehr getrennt, notfalls zweizeilig. Die Labels für alle Orden liegen als Vorschlag zur Durchsicht bereit (`docs/TAGESLABELS-ENTWURF.md`) und kommen nach deiner Freigabe in die Orden.

## [1.33.0] – 2026-11-11

### Neu
- **Schätzwerte lernen aus deinem Log:** Trainierst du zwei Übungen einer Familie selbst (beide in den letzten 12 Wochen), rechnet die App mit deinem Verhältnis statt mit dem hinterlegten — automatisch, ohne Rückfrage. Beispiel: Bench Press und Chest Press gemessen, Incline Bench Press nicht: Die Schätzung geht über deine Bench Press und setzt 10 % tiefer an statt 15 %.
- **Entfernte Überträge:** Auch Isolationsübungen starten nicht mehr bei null — Rudern und Klimmzüge → Curls, Dips und Bankdrücken → Trizeps, Bank- und Schulterdrücken → Seitheben, Kniebeuge → Beinbeuger und Waden, Push-ups → Drücken. Nur wenn die Familie selbst nichts hat, mit 25 % Abschlag; aus Körpergewichtsübungen nur mit Körpergewicht. Die Übung sagt, woher die Schätzung kommt („Schätzung aus Dip mit Körpergewicht × 12, entfernt verwandt“).
- **Setup › Deine Verhältnisse:** was die App gelernt hat (hinterlegt → gemessen), dazu ein Feld fürs Körpergewicht (sonst gilt der Wert aus der Testwoche).

## [1.32.1] – 2026-11-11

### Neu
- **Neun neue Bestien gegen Lücken im Pool**, vor allem für unterwegs und für Zugarbeit ohne Studio:
  - nur Band: Bakhtak (kurz), Nasnas (Rumpf und Zug), Utukku (Zug und Beine), Lilitu (erste Bestie mit Beinbeugern als Schwerpunkt), Sila (langer Chipper);
  - Sandsack: Tiamat (Rudern und Hüftbeuge);
  - Stange: Draugr und Fossegrim (Klimmzüge);
  - Ringe: Myling (Ring Rows).

### Intern
- Stichprobe zur Obergrenze über 12 statt 8 Wochen; King liegt dabei öfter knapp über der Obergrenze (zwei lange Bestienplätze, sanfte Ziele, das Zeitfenster geht vor).

## [1.32.0] – 2026-11-11

### Geändert
- **Gladiator „Spiel“: Explosives frisch, Intervalle als Ausklang.** Neue Reihenfolge: 5-10-5 Shuttle → Pogo Hops + Skater Jumps → Medizinball-Brustpass → Sprint oder Seilspringen 10 × 30 s. Laufende Gladiator-Phasen übernehmen das erst mit „Übernehmen“ im Plan.
- **Falke:** Am Tag nach einem Sprint- oder Sprungtag wählt die App keine uralte oder verfluchte Bestie.
- Quelle Schumann et al. (2022) mit allen Autorinnen und Autoren, Band und Seiten.

### Intern
- Neue Datenprüfung „Explosives vor Ausdauer“ für alle Orden: kein Lauf-, Intervall- oder Bestienblock vor Sprung, Wurf oder Sprint. Vier bekannte Fälle (Huntsman, Olympian, Scout, Skirmisher) sind gelistet und warten auf deine Entscheidung.

## [1.31.0] – 2026-11-11

### Geändert
- **Zuspitzung vor der Testwoche:** Die Woche davor läuft nicht mehr mit −1 Satz, sondern spitzt deutlich zu: Sätze auf etwa 60 % (aufgerundet, mindestens zwei), Gewichte und Wiederholungen bleiben, keine Satzende-Techniken, Bestien eine Klasse kürzer. Sprünge, Würfe und Sprints bleiben vollständig — wenige, frische Versuche. Auf Heute steht „Zuspitzung vor der Testwoche“. Gilt in jeder Phase gleich, damit Testwochen vergleichbar bleiben (Bosquet et al., 2007).

## [1.30.0] – 2026-11-11

### Geändert
- **Entlastung nach Signalen:** Der Rhythmus (ab Woche 5 alle vier Wochen) ist nur noch ein Angebot. Geht es dir gut, steht in der Rhythmus-Woche die leise Frage „Entlastung wäre dran. Dir geht es gut: weiter, oder trotzdem entlasten?“ mit zwei gleichrangigen Knöpfen. Empfohlen wird nach Signalen der letzten zwei Wochen — dreimal „zu schwer“, Befinden im Mittel unter −1, zwei Kernübungen mit Rückgang, hohe Last der Woche —, mit Begründung in Worten („Zeit für eine Entlastung: dreimal zu schwer, Befinden zäh“). In der Rhythmus-Woche reicht ein Signal, sonst braucht es zwei.
- Die Dosis-Welle wendet zur geplanten Zeit auch, wenn du die Entlastung auslässt (Stufe + 1, Volumen zurück auf den Start).
- Quelle Coleman et al. (2024) mit allen Autorinnen und Autoren.

## [1.29.0] – 2026-11-11

### Neu
- **Ausklang:** Endet eine Einheit mit einer Bestie, einem Finisher oder einem verlängerten letzten Satz, heißt das Cool-down „Ausklang“ und beginnt mit zwei Minuten lockerem Gehen und ruhigem Atmen (Timer), danach die gewohnten Dehnungen. Sinkt die Intensität zum Ende, bleibt die Einheit angenehmer in Erinnerung (Hutchinson et al., 2020). Am Kurztag entfällt der Zusatzpunkt; sonst kommt nichts hinzu.

## [1.28.0] – 2026-11-11

### Neu
- **Defizit: „gehalten“ zählt.** In Phasen mit Kaloriendefizit zeigt eine Übung nach dem Abschluss ein grünes „gehalten“, wenn Gewicht und Wiederholungen so stehen wie beim letzten Mal. Der Wochenrückblick zählt mit („4 Übungen gehalten · 1 gesteigert“), Volumen und Verlauf im Stand tragen die Zeile „Defizit-Phase: Halten ist das Ziel.“
- **Hinweis bei Rückgang:** Gibt eine Kernübung zweimal in Folge nach, steht im Stand ein sachlicher Hinweis (Eiweiß und Schlaf, sonst eine Woche ohne Defizit). Einzelne schwache Tage bleiben still; die App ändert nichts von selbst.

## [1.27.0] – 2026-11-11

### Neu
- **Stand › Letzte Woche:** die zuletzt abgeschlossene Trainingswoche in einer Zeile, etwa „3 von 4 Einheiten · 1 verdichtet · Befinden +2 · 2 Gewichte gesteigert“; die laufende Woche erscheint, sobald sie geschafft ist. Ausgefallenes heißt „verdichtet“ (Fällt aus mit Ausgleich) oder „entfallen“. Antippen zeigt jede Einheit mit Tag, Dauer und Befinden und die gesteigerten Übungen. Keine Pflicht, nichts zum Wegklicken; auf Heute ändert sich nichts.

## [1.26.0] – 2026-11-11

### Neu
- **Ideenparkplatz:** Im Plan neben „+ Phase anhängen“ steht „Idee notieren“. Neue Ideen warten unter „Ideen für später“ (abhaken, löschen) und melden sich in der Testwoche („2 Ideen warten. Jetzt ist der Moment, sie einzuplanen.“) und in „Jahr planen“, Schritt 4, als aufklappbare Liste. Keine Sperre, keine Rückfrage: Laufende Phasen bleiben frei änderbar.

## [1.25.0] – 2026-11-11

### Neu
- **Stand › Volumen diese Woche:** je Muskel die harten Sätze der laufenden Woche — geplant als Umriss, erledigt gefüllt —, dahinter dein Richtwert als Feld und die Erhaltung als Linie, rechts „erledigt / geplant“. Darunter die Konditionsminuten der Woche. Wertneutral: unter der Erhaltung bernstein, sonst grün, über dem Feld keine Warnung (die Planung verhindert das Überschießen). Im Defizit reicht das Feld von der Erhaltung bis zum unteren Richtwert („Im Defizit hält weniger Volumen den Stand.“); in Entlastungs- und Testwochen zählt das Volumen nicht.

### Geändert
- Der Aufklapper im Stand heißt jetzt „Verlauf“ und zeigt Gewichte und Bestzeiten; der Wochenüberblick des Volumens ist in die neue Karte gewandert.

## [1.24.0] – 2026-11-11

### Neu
- **Befinden nach jeder Einheit:** Die Abschlusskarte fragt in jedem Orden „Wie hat sich die Einheit angefühlt?“ auf der Feeling Scale von −5 (sehr schlecht) bis +5 (sehr gut). Freiwillig; ein zweiter Tipp nimmt die Wahl zurück. Bisher fragte nur der King, und nur nach harten Tagen.
- **Stand › Befinden:** Mittel der letzten vier Wochen als Zahl und Wort (zäh, neutral, gut), je Tag der laufenden Phase die letzten sechs Werte als Punkte, vom besten zum schwächsten. Fühlt sich ein Tag dreimal in Folge zäh an, steht ein Hinweis da — die App ändert nichts von selbst.

### Geändert
- Quelle der Feeling Scale (Hardy & Rejeski, 1989) mit Band, Seiten und DOI.

## [1.23.0] – 2026-11-11

### Neu
- **Zeitstrahl:** Das Jahr passt ohne Scrollen auf den Bildschirm. „Jahr“ zeigt das ganze Trainingsjahr mit allem, was hinter dir liegt (blasser, aber farbig), „Ab heute“ zwei Wochen zurück bis ein halbes Jahr voraus; die Wahl bleibt gemerkt. Drei Bahnen: Last je Woche (Dauerlast schraffiert), Zeichen mit Kalorien und Orden; Testwochen als Kerbe, heute als Strich mit Datum, darüber die Monate.
- **Detailstreifen:** Ein Zeichen antippen zeigt darunter Zeitraum, Wochen, Kalorien, seine Orden und die Lebensabschnitte mit ihrer Last. Im Plan springt ein Orden dort zu seiner Karte und hebt sie kurz hervor.
- **Jahresbilanz** im Stand und in „Jahr planen“ (Schritt 4): je Zeichen die Wochen im Jahr, hinter dir und vor dir. In einer Defizit- oder Reisephase steht darunter, was das Jahr sonst trägt („Dieses Jahr: 18 Wochen Masse, 6 Wochen Explosiv. Das Nächste: …“).

### Geändert
- Die Namen der Lebensabschnitte stehen nicht mehr im Bild, sondern im Detailstreifen; die Last zeigt die schmale oberste Bahn.

## [1.22.2] – 2026-11-11

### Geändert
- **Rumpf in 13 Orden ergänzt:** Knight, Scout, Pilgrim, Troubadour, Herald, Monk, Magician, Dancer, Huntsman, Assassin, Barbarian, Gladiator und Mercenary bekommen je Woche eine bis drei Rumpfübungen, fast immer als Superset in einer vorhandenen Pause (Hollow Hold, Dead Bug, Hanging Leg Raise, Ab Wheel, Pallof Press, Copenhagen Plank, Russian Twist, Windshield Wipers, Band Woodchopper). Damit erreichen alle Orden das Rumpfziel oder liegen knapp darunter.
- **Side Planks ersetzt** durch dynamische, wechselseitige Übungen für die seitliche Rumpfmuskulatur: Russian Twist (Monk, King) und Lying Windshield Wipers (Pugilist).
- **Halten zählt:** Haltepositionen (Hollow Hold, Copenhagen Plank …) zählen in der Planung als Sätze, wie schon im Log und in den Bestien.
- **Dauer:** Sechs Einheiten sind durch das Rumpf-Superset 5 Minuten länger angegeben (Pilgrim Intervalle und Kraft kurz, Herald Flash B, Monk Kraft A, Huntsman Kraft/Sprung und freie Linie).

### Behoben
- Eine mutierte Bestie in einer Serie (Teil „~hex“) ließ die Einheit abstürzen, wenn einer ihrer Skills keinen Ersatz hat; sie wird jetzt mit den tauschbaren Skills gefunden.

## [1.22.1] – 2026-11-11

### Geändert
- **Bestien füllen in vier Gruppen auf:** Push, Pull, Beine, Rumpf. Die Ziele bleiben je Muskel, aber Klimmzüge in einer Bestie füllen jetzt Rücken oder Bizeps, Squats Quadrizeps oder Gesäß. Auch die Obergrenze gilt für die Bestien je Gruppe.
- **Festes Rumpfziel in jedem Orden:** unterer Richtwert deines Niveaus, unabhängig von Welle und Modus; die Entlastung halbiert es. Was die Bestienplätze nicht erreichen können, senkt das Ziel.

## [1.22.0] – 2026-11-11

### Neu
- **Dosis: Bestien zählen wie Sätze.** Eine Bestie zählt so, wie du sie brichst: Wiederholungen am Stück ergeben ein Päckchen, ein Päckchen ist ein halber Satz. Bisher zählte jede Übung je Runde gleich, egal ob 5 oder 50 Wiederholungen; Bestien mit vielen Wiederholungen waren damit stark unterschätzt. Volumen-Anzeige, Erhaltungsprüfung und Bestienwahl rechnen jetzt mit denselben Zahlen.
- **Päckchen in Setup:** Startwerte nach Niveau, Push-ups und Klimmzüge folgen nach jeder Testwoche deinem Testwert, eigene Werte schlagen beides.
- **Zwei Achsen je Orden:** Muskel und Kondition steigen, steigen sanft oder bleiben stark, je nach Ziel. Pilgrim: Ausdauer steigt, King: beides sanft, Magician: Ausdauer sanft.
- **Welle:** Zwischen zwei Entlastungen steigt das Ziel Woche für Woche vom unteren zum oberen Richtwert; danach eine Stufe schwerer (fortgeschrittene Bestien, dann Lastbestien) und zurück auf den Start. Geplant wird zu Beginn des Ordens; Unerreichbares senkt die Welle gleichmäßig.
- **Bestienwahl nach Dosis:** Die Bestien füllen auf, was die festen Übungen nicht abdecken, mit allen Formen (Partials ab einer Runde, Doppel, Triple, Serien), und schieben keinen Muskel mehr als 15 % über das Ziel, wo es anders geht. Abwechslung bleibt vorrangig. An jeder Bestie steht, was sie zur Woche beiträgt.
- **Intervalle wachsen mit:** In Orden, deren Kondition steigt, bekommen Intervalle über die Welle bis zu zwei Runden mehr, nie über das Zeitlimit des Tages.

### Geändert
- **Neue Ordenstexte:** Alle 23 Orden haben neue Taglines und Beschreibungen: Inhalte und ihr Verhältnis zueinander statt Tagen, Wiederholungsbereichen und Studio-Details.

## [1.21.1] – 2026-11-10

### Geändert
- Gladiator gehört jetzt zum Zeichen Wolf, als später Orden direkt vor der Testwoche (neben Conqueror, Pugilist und Assassin). Bisher stand er in keinem Zeichen und wurde kaum vorgeschlagen.

## [1.21.0] – 2026-11-10

### Neu
- **Neuer Orden: Gladiator.** Kondition als Sport vor Zeugen, nicht als Hintergrundlärm: vier Events die Woche — Lasten (Sandsack-Familie: Ground-to-Shoulder, Squat, Bent-Over Row, dazu Suitcase Carry), Runde (Seilsprints und Burpee-Intervalle im A/B-Wechsel, Swing-Superset), Eisen (Langhantel-Anker mit Rudern), Spiel (Shuttle auf Zeit, Sprints, Sprünge). Die Bestie sitzt als Finisher hinter den Lasten. Er bringt die sieben Sandbag-Übungen und zwei Carries erstmals zum Einsatz; wer keinen Sandsack hat, bekommt Kurzhantel- und Band-Varianten angezeigt. Szene: die Grube (Arena), Klassen plagen/bestie, intermediate, 8–10 Wochen, maintenance.
- Kanten: King, Pugilist, Conqueror und Harlequin können in die Grube führen; der Gladiator übergibt an Knight, Smith, Pilgrim und Troubadour.

### Geändert
- README: Tabelle der Orden komplett — Barbarian, Mercenary und Skirmisher standen bisher nicht darin.

## [1.20.0] – 2026-11-10

### Neu
- **Stand: ein Dashboard.** Schwachstellen, Jahresbalance und Testergebnis standen an vier Orten; jetzt gibt es einen Reiter. Oben das Jahr in drei Ebenen, dann jeder Bereich in einer Zeile mit Test (Punkte, Schätzung, Richtung) und Zustand (gut, bald, fehlt), Schwachstellen markiert. Darunter Schwerpunkt-Slot, Waage Spezialist ↔ Allrounder, letzte und nächste Testwoche, Volumen und Verlauf.
- **Neue Optik:** modern, klar, dunkel zuerst. Tiefe neutrale Flächen, Haarlinien statt Rahmen, ein frischer Akzent, Systemschrift, gefüllte Knöpfe für erledigte Sätze, Navigation mit Symbolen. Das helle Design zieht mit.

### Geändert
- Navigation: Heute · Plan · Stand · Almanach. Setup liegt oben rechts hinter dem Regler-Symbol.
- „Jahr planen“, Schritt 2: Lebensabschnitte als kompakte Zeilen, Antippen öffnet die Bearbeitung — die Zeichen stehen damit ohne langes Scrollen darunter.
- Anpassen: „Fällt aus“ erklärt sich in einem Satz. Das Status-Symbol im Plan sagt „1 bald“ statt nur einer Zahl und führt zum Stand.
- Volumen, Verlauf und Auswertung sind aus dem Log in den Stand gewandert; das Log zeigt die Einheiten.

## [1.19.0] – 2026-11-10

### Neu
- **Fast nichts startet mehr bei null:** Hat eine Übung noch kein Gewicht, schätzt die App es aus einer verwandten Übung (Chest Press aus Bench Press, Front Squat aus Back Squat, Kurzhantel aus Langhantel). Vorsichtig angesetzt (15 % Abschlag) und als Schätzung markiert; die erste Rückmeldung korrigiert.
- **Dauerlast formt das Training:** Der erste Orden eines mittleren Abschnitts läuft normal. Ein Orden, der nach fünf oder mehr Wochen mittlerer Last beginnt, wechselt auf geführt wie bei hoher Last. Auf der Heute-Karte steht dann „Dauerlast“.

### Geändert
- Läuft ein Orden acht Wochen oder länger in hoher Last, kommt ab seiner Mitte eine geführte Übung dazu. Der erste freie Lift des Tages bleibt immer frei.

## [1.18.0] – 2026-11-10

### Neu
- **Kompass auf der Heute-Karte:** Unter dem Ordensnamen steht, wo du im Jahr stehst — Zeichen, Kalorien-Modus, „Hohe Last“ (wenn die Woche so belastet ist) und was als Nächstes kommt („in 3 Wo.: Testwoche“).
- **Übergabe zwischen Orden:** Wechselt eine Übung den Wiederholungsbereich (Aufbau 8–12, dann Kraft 4–6), rechnet die App das Gewicht um, statt das alte zu übernehmen. Vorsichtig angesetzt, mit Hinweis an der Übung. Hat die Stelle schon einen eigenen Stand, bleibt der (schwerer und leichter Tag derselben Übung stören sich nicht mehr).
- **Alltagslast je Woche:** Prüfungswochen mitten in einer ruhigen Phase laufen in der Form für hohe Last (mehr geführte Übungen, Cluster-Sätze, Satzende nur an Ergänzungen), die Wochen danach wieder normal.

### Geändert
- **Jahresbogen:** Zeichen bauen aufeinander auf (Masse → Kraft → Explosiv → Kondition → Masse); die Folge bekommt beim Planen einen kleinen Vorrang.
- Im Stier steht wieder ein Kraft-Orden, auch wenn Muskelaufbau Ziel Nr. 1 ist (das Ziel wählt die Zeichen, es füllt nicht jedes mit Aufbau-Orden).
- Drei Orden in einem Zeichen: zwei Aufbau-Orden, die Umwandlung zuletzt vor der Testwoche.
