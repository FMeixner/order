# Changelog

Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionen nach [Semantic Versioning](https://semver.org/lang/de/).

## [1.56.0] â 2026-12-05

### GeÃ¤ndert
- **Etiketten folgen dem Inhalt (Reinheits-Audit).** Vier Orden trugen ein Etikett, das ihr Training nicht hÃ¤lt â die Anzeige rechnet seit 1.53 aus dem Inhalt, jetzt ziehen Etikett und Zielbindung nach: Herald und Mercenary sind Muskel-Orden (75 % bzw. 57 % Muskelanteil), Assassin heiÃt Muskel (59 %, Muskelerhalt im Defizit), Troubadours zweiter Tag heiÃt âMasse Bâ.
- **Zielbindung denkt mit.** Mercenary trÃ¤gt jetzt den Masse-Akzent und rÃ¼ckt im BÃ¤ren nach vorn; Herald bleibt als Zeit-Orden unter 35 Minuten gedimpt. ErnÃ¤hrungstexte und Kalorien-Empfehlungen folgen den neuen Etiketten, Assassins Abnehm-Zweck bleibt unangetastet.
- **Reinheits-Gate im CI.** Jeder Nicht-Hybrid braucht eine Hauptachse von mindestens 40 % und hÃ¶chstens eine weitere Achse Ã¼ber 20 %; Alchemist bleibt bewusst bei 35 % (1.54). Bewusste Hybride nehmen am Gate nicht teil und sind als solche gefÃ¼hrt: Monk, Troubadour, Gladiator, Conqueror, Acrobat. Als Kurationsregel gilt: ein Orden lÃ¤sst sich in einem Satz beschreiben, die Bestie bleibt Prise, Extras laufen nur Ã¼ber den Schwachstellen-Slot, und fÃ¼r jedes neue Element fliegt eins raus.

## [1.55.0] â 2026-12-05

### GeÃ¤ndert
- **Zugeklappter Start.** Ãbungen, Bestien und Messpunkte starten in der Einheit komplett zugeklappt als Zeile mit der Dosis; keine Ãbung Ã¶ffnet sich mehr von selbst. Antippen Ã¶ffnet die Karte, Erledigtes klappt wieder ein.
- **Schwert auf Teal.** Die Karten der Schwert-Module (Schwert, Langschwert, Stab) stehen in Teal statt Bernstein, wie die anderen Module; Flow und Sharpen bleiben Bernstein.
- **Messpunkte als Karten.** Jeder Messpunkt ist eine eigene klappbare Karte im Stil der Ãbungen: Titel mit Achsen-Symbol, âHeuteâ und âzuletztâ in der Zeile, âSo geht'sâ, Timer und Eingabe im aufgeklappten Innenraum.
- **Zwei Bestien, zwei Karten.** Eine Einheit mit zwei Bestienteilen zeigt zwei eigene Karten mit je eigenem Fortschritt statt einer geteilten Karte.
- **Testwoche und Cups vorerst ausgesetzt.** Im Stand gibt es nur noch Messpunkte (keine Zeile âLetzte Testwocheâ, keine Auswertung), im Almanach ist der Reiter âCupsâ weg. Vergangene Testwochen bleiben im Heute-View sichtbar und bedienbar; die Hilfe beschreibt sie unter âWie lief eine Testwoche (bis 1.52)?â.

## [1.54.0] â 2026-12-05

### HinzugefÃ¼gt
- **Grundlage-Tag.** Eine gemeinsame Einheit fÃ¼r alle Orden: 30 Minuten locker in Zone 2 auf Rad, RudergerÃ¤t oder zu FuÃ, wÃ¤chst bis 45 Minuten. Ab sechs Trainingstagen ist sie dabei; fÃ¼r den fÃ¼nften Tag wÃ¤hlst du im Ordensstart (oder in der Phase) zwischen Orden-Bonus und Grundlage. Im Falke nur auf Wunsch. Der Pulstest kommt an diesem Tag gleich am Anfang.

### GeÃ¤ndert
- **Heute, schlichter.** Oben Datum, Orden und Woche; je Einheit eine Zeile mit Ort, Dauer und Zahl der Ãbungen und den Achsen-Symbolen. Kurz, Intensiv, Leise und Kein Platz stehen als Chips direkt darunter, alles Weitere unter âMehrâ. Ãbungen sind eingeklappt: Offen ist nur die nÃ¤chste, die anderen stehen als Zeile mit Dosis da und gehen per Antippen auf. Messpunkte zeigen nur noch Titel und Eingabe, die Anleitung steht unter âSo geht'sâ.
- **King** konzentriert sich auf harte, wechselnde Bestien mit Kraft dazwischen. Der Redner-Tag heiÃt âHaltung und Kraftâ (Stab, Pullover, Deficit Push-Up, Face Pull, Chin Tuck); Atmung bleibt als kurzer Ausklang an Chaos A. Ansage-Drill und Stimme Ã¼bt Anima. Statt des eigenen Bonus gibt es den Grundlage-Tag.
- **Alchemist** heiÃt im Kern âRuhiger Stand, weite Gelenkeâ: Beweglichkeit und Haltung, getragen von Atem. Der Grundlage-Tag des Ordens wird zu âWeiteâ (Jefferson Curl, KB Cossack Squat, Pancake mit Last, Dead Hang, RÃ¼ckwÃ¤rtsgehen); Grundlage gibt es Ã¼ber den gemeinsamen Grundlage-Tag.
- **Pugilist** Ã¼bt Kampfrunden, die unter ErmÃ¼dung halten: Der Nacken-und-Rumpf-Tag wird zu Konditionsrunden B (Klinge auf Ansage, Beinarbeit, Bestie); Nacken einmal pro Woche; Rumpf wandert an den Krafttag; der Bonus hat eine Bestie statt zwei.
- **Scout** bleibt bei Reaktion und Richtungswechsel: neu der 5-10-5 Shuttle, der Seil-Tag heiÃt âSprints und SprÃ¼ngeâ (Pogo Hops zuerst, keine Bestie), der Klingen-Tag hat nur noch Klinge auf Ansage und Landmine Rotational Press; die Bestie der Woche steht am Ende des Krafttags.
- Laufende Phasen bleiben, wie sie sind; die neuen Fassungen gelten nach âÃbernehmenâ im Plan.

## [1.53.0] â 2026-12-05

### HinzugefÃ¼gt
- **Achsen Ã¼berall.** Acht Achsen mit festem Symbol und fester Farbe â Muskel, Kraft, Schnellkraft, Kondition, Ausdauer, Skill, Beweglichkeit, Ruhe. Das Profil eines Ordens rechnet die App aus seinem Inhalt (Trainingszeit der Woche je Achse), nicht aus dem Etikett. Die Einheit zeigt oben ihre Achsen, jeder Orden im Almanach seine Balken, jede Phase im Jahr ein Farbband.
- **Stand: Achsen-Karte oben.** Je Achse, was du in vier Wochen trainiert hast, gegen den Plan im Jahr um heute, mit Leistung aus Log oder Messpunkt; ein Kreis markiert eine LÃ¼cke. Die Bereiche-Tabelle steht aufklappbar darunter.
- **Jahr: âBisher im Jahrâ.** Ein Farbband aus deinen erledigten Einheiten â auch in Fettverlust- oder Urlaubsphasen sichtbar, was das Jahr schon enthielt.
- **Messpunkte statt Testwoche.** Getestet wird mitten im Training, nur was das Log nicht schon misst: alle vier Wochen Standweitsprung frisch nach dem Warm-up (an Tagen mit Sprintstrecke 30 m Sprint), Burpees 1 Minute und ein Pulstest (10 Minuten Rudern bei fester Wattzahl, Buchheit, 2014) vor dem Cool-down; alle acht Wochen 2000 m Rudern am Concept2 mit VOâmax-SchÃ¤tzung (Hagerman-Formel). Je Einheit hÃ¶chstens einer am Anfang und einer am Ende, âNicht heuteâ schiebt ihn weiter. Im Stand stehen alle Messpunkte mit letztem Wert und nÃ¤chstem Termin.

### GeÃ¤ndert
- **Knight: Push, Pull, Legs mit GanzkÃ¶rper-Anteil.** Vier Tage, OberkÃ¶rper etwa 60 %, jeder Muskel zweimal pro Woche; Tag 4 ist OberkÃ¶rper-Pump zuhause mit Bestie, der Bonustag Unterarme und eine lÃ¤ngere Bestie. Split oder GanzkÃ¶rper ist bei gleichem Volumen gleichwertig (Ramos-Campo et al., 2024). Wo eine Ãbung bleibt, zieht ihr Verlauf mit.
- **Keine Testwochen mehr.** KÃ¼nftige Testwochen gehen an die Phase davor zurÃ¼ck, Orden mit eingebauter Testwoche laufen durch, die Zuspitzung davor entfÃ¤llt. âJahr planenâ fragt nicht mehr nach Testwochen. Vergangene Testwochen und ihre Auswertung bleiben.
- **Entlastung nur nach Bedarf.** Ohne Signal kommt keine Entlastung und keine Frage mehr; in der Rhythmus-Woche reicht ein Signal fÃ¼r die Empfehlung.
- **Lockere Ausdauer in BÃ¤r und Stier frei.** Der Schwerpunkt âAusdauerâ ist jetzt auch in Muskel- und Kraftorden wÃ¤hlbar â sie stÃ¶rt dort im Mittel kaum (Schumann et al., 2022), am selben Tag am besten nach dem Krafttraining (Murlasits et al., 2018). Im Falke und fÃ¼r harte Intervalle bleibt die Sperre.
- Reiter âPlanâ heiÃt jetzt âJahrâ.

## [1.52.2] â 2026-12-03

### Behoben
- **Geschafft heiÃt nicht verfehlt.** Lag das vorgegebene Ziel nach einer Ortsumrechnung oder einem groÃen Sprung unter dem Bereich (etwa Seitheben 8 kg Ã 9 im Labor statt 7 kg zuhause), stufte die App trotz geschaffter SÃ¤tze eine Gewichtsstufe zurÃ¼ck, weil sie mit dem unteren Bereichsende verglich. Jetzt zÃ¤hlt das tatsÃ¤chlich vorgegebene Ziel; zurÃ¼ck geht es erst ab 2 Wiederholungen darunter.

### GeÃ¤ndert
- **Slayer-Freitag: freie GrundÃ¼bungen im Muskelbereich.** In den Wochen, in denen Back Squat, Bench Press, Romanian Deadlift und Barbell Row ohne Kontrastpartner laufen, gelten 10â12 Wiederholungen mit 120 s Pause. Die Kontrastpaare bleiben schwer. Die freien Fassungen haben eigene StÃ¤nde; beim ersten Mal rechnet die App das Gewicht aus dem schweren Bereich um (Epley).

## [1.52.1] â 2026-12-01

### GeÃ¤ndert
- **Salz nur bei langen Einheiten.** âErnÃ¤hrung heuteâ nennt Salz nur noch an Tagen Ã¼ber einer Stunde; sonst steht es bedingt in der Trinkzeile (âschwitzt du stark â¦â). Ersatz ist fÃ¼r Vielschwitzer und lange Einheiten belegt, nicht pauschal (Thomas et al., 2016).
- **How-to: Periodisierung ehrlich eingeordnet.** Unter âWas sind Zeichen?â steht jetzt, wofÃ¼r Zeichen und Orden da sind (Abwechslung, Motivation, Testwochen) und dass periodisiertes Training bei progressiver Steigerung nicht nachweislich mehr bringt (Currier et al., 2026, neue ACSM-Position).

## [1.52.0] â 2026-11-30

### HinzugefÃ¼gt
- **ErnÃ¤hrungstipps je Orden und je Tag.** Mit gewÃ¤hltem Kalorienmodus zeigt das Phasenblatt das 80/20 fÃ¼r den Orden (Ansatz wie Lean Bulk, EiweiÃ und Fett aus dem KÃ¶rpergewicht, hÃ¶chstens 10 Zeilen), unter der Einheit steht âErnÃ¤hrung heuteâ fÃ¼r Kraft-, Konditions-, leichte und Ruhetage (hÃ¶chstens 8 Zeilen, Trinkmenge nach Trainingsdauer). Quellen: Iraki et al., 2019; Morton et al., 2018; Helms et al., 2014; Thomas et al., 2016; EFSA, 2010.
- **How-to & FAQ.** Die Anleitung ist jetzt nach Fragen gegliedert (âWie trage ich eine Ãbung ein?â, âWann wÃ¤hle ich Kurz, Intensiv â¦?â), in Rubriken sortiert, durchsuchbar, und als Reiter âHow-toâ im Almanach.
- **AMRAP zum Einmessen.** Im Slayer messen Deficit Push-Ups und der Montags-Slot beim ersten Mal per AMRAP ein; danach gilt eine feste Zahl (schwÃ¤chster Satz) mit normaler Steigerung. Andere Orden behalten AMRAP als IntensitÃ¤tstechnik.

### GeÃ¤ndert
- **Sprungregel mit Mindest-Landung statt Obergrenze.** Die Wiederholungen steigen, bis das nÃ¤chste Gewicht auf mindestens 4 (Kraft), 6 (Muskelaufbau) oder 8 (kleine Muskeln inkl. Rumpf) landet. Bei kleinen HantelsprÃ¼ngen wie Seitheben 8â12 kg heiÃt das bis etwa 27 Wiederholungen.
- **Weste nach KÃ¶rpergewicht.** KÃ¶rpergewichtsÃ¼bungen bekommen die Weste (Gewicht aus der Equipment-Liste), sobald sie mit ihr auf der Mindestzahl landen. Im Superset entscheiden beide Ãbungen gemeinsam. Archer Ring Rows kÃ¶nnen wieder mit Weste laufen.
- Nach âSchwerâ wÃ¤hlt die Ãbergabe auf eine andere Ãbung kein schwereres Gewicht mehr.

### Entfernt
- Infotext Ã¼ber dem freiwilligen Slayer-Samstag.

## [1.51.17] â 2026-11-29

### HinzugefÃ¼gt
- **Ersatzkette fÃ¼r den Kokon.** Ohne Platten lÃ¤uft der Rumpf-Kontrast des Slayer-Samstags weiter, statt zu entfallen: erst **KB Cocoon** (Kettlebell zwischen HÃ¤nden und FÃ¼Ãen; ohne Kettlebell hÃ¤lt die Kurzhantel), dann **DB Crunches**, dann **Reverse Crunch** â jeweils mit den Jackknifes als explosivem Partner. Neue Ãbungen im Katalog: KB Cocoon, DB Crunches.

## [1.51.16] â 2026-11-29

### GeÃ¤ndert
- **Single-Leg Leg Extension lÃ¤uft auf 6-10 Wiederholungen.** Die gefÃ¼hrte Pistolen-Variante Ã¼bernimmt nicht mehr den Bereich des freien Slots (3-6), sondern fÃ¼hrt ihren eigenen: 6-10. In guided.json kann jede gefÃ¼hrte Variante jetzt mit âreps" einen eigenen Bereich mitbringen.

### HinzugefÃ¼gt
- **Gewichtsplatten als eigenes Equipment im Profil.** Neues Feld âGewichtsplatten (kg)" im AusrÃ¼stungs-Editor, z. B. 5-25/5. Platten gelten auch als GÃ¼rtellast; Langhantel-Scheiben zÃ¤hlen automatisch mit.
- **Plate Cocoon braucht Platten.** Der Kokon lÃ¤uft nur noch an Orten mit Platten (eigene oder Langhantel-Scheiben) und steigt in den echten Platten-Stufen des Profils.

## [1.51.15] â 2026-11-29

### Behoben
- **Festgehaltene Bestien weichen, wenn der Ort das Equipment nicht hergibt.** Eine ohne echte Zeit festgehaltene Bestie blieb stehen, selbst wenn das Equipment des Orts nicht mehr passte â etwa Sylphe (Ring Pushups) auf einem Studiotag ohne Ringe. Wie bei Leise und Kein Platz wird sie dann neu gewÃ¤hlt; mit eingetragener Zeit bleibt sie, wie sie war.
- **GefÃ¼hrte Pistol-Variante ist einbeinig.** Pistolen-Slots laufen bei hoher Alltagslast im Studio jetzt auf Single-Leg Leg Extension statt der beidseitigen Maschine â die einbeinige Fassung fÃ¼hrt eigene Gewichte und Ã¼bernimmt nicht die Lasten der beidseitigen. Gilt ordensÃ¼bergreifend fÃ¼r alle Pistol-Slots (Slayer, Acrobat, Mercenary, Pilgrim); Zuhause bleibt die Pistole frei.

### GeÃ¤ndert
- **Slayer, freiwilliger fÃ¼nfter Tag: Rumpf als Kontrastpaar.** Statt Jackknife-SÃ¤tzen erst Plate Cocoons (3 Ã 8-12, Scheibe zwischen HÃ¤nden und FÃ¼Ãen; ohne Scheibe hÃ¤lt eine Kurzhantel), 20 s Pause, dann Jackknifes, 1 Min Pause, dreimal. Der Tag bleibt bei gut 45 Minuten.

### HinzugefÃ¼gt
- **Single-Leg Leg Extension** (Beinstrecker-Tauschgruppe) und **Plate Cocoon** im Ãbungskatalog. Die Option âSeiten ausgleichen" tauscht auch die beidseitige Leg Extension gegen die einbeinige Fassung.

## [1.51.14] â 2026-11-29

### GeÃ¤ndert
- **Slayer, freiwilliger fÃ¼nfter Tag: dynamischer UnterkÃ¶rper, Plage.** Die Beinarbeit lÃ¤uft jetzt Ã¼ber KB Sumo High Pull (4 Ã 8-10, die HÃ¼fte initiiert den Zug, die Schultern bekommen oben ihren Reiz; Zuhause Ã¼ber die Kurzhanteln, Unterwegs Band Upright Row), Pistol Squats als Leiter (Box â Gegengewicht â freie Pistole; bei hoher Alltagslast fÃ¼hrt die App im Studio automatisch auf Leg Extension), direkt danach Deficit Calf Raise mit DB oder KB und Myo-Finish, dann Jackknife fÃ¼r den Kern (rotationsfrei, der Montag mit Russian Twist bleibt frisch). Danach eine kurze Plage. Der Lauf ist raus, die Wahl auf der Bestien-Karte entfÃ¤llt damit, der Tag liegt mit Warm-up und Ausklang bei gut 45 Minuten und lÃ¤uft zuhause wie im Studio.

### HinzugefÃ¼gt
- **KB Sumo High Pull, Jackknife und Deficit Calf Raise** im Ãbungskatalog; Deficit Calf Raise gehÃ¶rt zur Waden-Tauschgruppe, KB Sumo High Pull zur neu befÃ¼llten Sumo-Pull-Gruppe (GesÃ¤Ã, Beinbeuger, Schultern). Pistol-Squat-Varianten bekommen Leg Extension als gefÃ¼hrte Variante fÃ¼r Phasen mit hoher Alltagslast.

## [1.51.13] â 2026-11-26

### GeÃ¤ndert
- **Leichter nach Pause erst ab 21 Tagen:** 21â34 Tage 5 %, ab 35 Tagen 10 % (vorher ab 14 Tagen 10 %). Ãbungen im A/B-Wechsel, etwa das Kontrasttraining, verlieren damit nicht mehr bei jedem Mal 10 %.

## [1.51.12] â 2026-11-26

### Behoben
- **Abgeschlossene Einheiten bleiben, wie du sie gemacht hast.** Hatte eine Einheit Ãbungen von ausgefallenen Tagen Ã¼bernommen (und dafÃ¼r Langschwert und Bestie abgegeben), fiel dieser Ausgleich nach dem AbschlieÃen wieder heraus: Langschwert und Bestie standen offen da, die Ã¼bernommenen Ãbungen fehlten. Jetzt merkt sich die App beim AbschlieÃen die Fassung der Einheit. Gilt fÃ¼r Einheiten, die ab jetzt abgeschlossen werden; eine schon abgeschlossene einmal âWieder Ã¶ffnenâ und neu abschlieÃen.

## [1.51.11] â 2026-11-25

### Behoben
- Eine Einheit, die an einem trainingsfreien Tag nachgeholt wird (etwa die Donnerstags-Einheit am Mittwoch), springt nicht mehr auf den ersten Tag der Woche. Sie bleibt auf ihrem geplanten Tag; ausgefallene Einheiten bleiben auf ihren Tagen, statt mitzurutschen. Damit zeigt die erledigte Einheit auch wieder, was du tatsÃ¤chlich gemacht hast.

## [1.51.10] â 2026-11-25

### Behoben
- **Archer Ring Rows:** Auf der hÃ¶chsten Stufe steigen die Wiederholungen weiter (zuletzt 3 Ã 12 â heute 3 Ã 14), statt beim Bereichsende 10 stehen zu bleiben und auf Zusatzlast zu warten.
- Archer-Varianten (Ring Row, Push-Up, Pull-Up) zÃ¤hlen beide Seiten: Wiederholungen sind immer gerade, gesteigert wird um 2.

## [1.51.9] â 2026-11-25

### Behoben
- Wer nach AusfÃ¤llen schon die kurze Woche gewÃ¤hlt hatte, bekam den Wiedereinstieg nicht mehr angeboten. Jetzt steht oben âStattdessen Wiedereinstiegâ; die Kurz-Markierungen der offenen Einheiten fallen dann weg.

## [1.51.8] â 2026-11-25

### Neu
- **Wiedereinstieg nach AusfÃ¤llen:** Neben der kurzen Woche bietet die App nach zwei AusfÃ¤llen einen Wiedereinstieg an. Er lÃ¤uft rollend: ab deiner nÃ¤chsten Einheit vier Tage lang (sie eingeschlossen), wie eine Entlastung mit halben SÃ¤tzen, gleichen Gewichten und ohne Bestien. FÃ¤llt darin noch etwas aus, wird nichts verschoben. âNormal weiterâ beendet ihn.
- **Bauchatmung** in der Cool-down-Bibliothek: Ã¼ber â hinzufÃ¼gen, Minuten auf der Karte wÃ¤hlen (Standard 3).

### GeÃ¤ndert
- Das lockere Gehen (2 Minuten) vor dem Cool-down ist entfallen.

## [1.51.7] â 2026-11-23

### Neu
- **GeschÃ¤tzte Dauer nach deinem Tempo:** Die App lernt aus den Uhrzeiten deiner HÃ¤kchen, wie lange Pause und Satz bei dir dauern, getrennt nach Ãbungsart (Kraft, KÃ¶rpergewicht, explosiv) und Ausrichtung des Ordens. Median der letzten 30 Zyklen, AusreiÃer zÃ¤hlen nicht.
- **Kurze Woche nach AusfÃ¤llen:** Fallen zwei Einheiten aus (diese oder letzte Woche), bietet die App an, die (Ã¼brige) Woche kurz zu trainieren.

### GeÃ¤ndert
- **Intensiv** ist immer wÃ¤hlbar und steigert jetzt auch Gewichts- und KÃ¶rpergewichtsÃ¼bungen um den nÃ¤chsten Schritt (Gewicht oder Wiederholung).
- **Kurz** kÃ¼rzt auch die Skill-Karte um einen Satz.
- **Anpassen-MenÃ¼ entschlackt:** alle Tagesoptionen in einer Zeile, âFÃ¤llt ausâ eingeschlossen; keine ErklÃ¤rsÃ¤tze mehr (die stehen in der Hilfe).

### Behoben
- Bei hoher Alltagslast konnten nach dem Tausch in gefÃ¼hrte Varianten zwei Maschinen im Superset landen. Jetzt laufen sie nacheinander.

## [1.51.6] â 2026-11-23

### GeÃ¤ndert
- **Bestien ausgefallener Einheiten zurÃ¼ck in den Pool:** Wer seine Woche loggt, fÃ¼r den zÃ¤hlt bei der Abwechslung nur noch, was wirklich lief. Die Bestie einer ausgefallenen oder nicht gemachten Einheit kann gleich wieder gezogen werden und zÃ¤hlt auch nicht zur Dosis. Ohne jedes Log in einer Woche zÃ¤hlt weiter die Planung.

## [1.51.5] â 2026-11-22

### Behoben
- **Einheit fÃ¤llt aus:** Bleiben in der Woche noch mehrere Einheiten, wird der letzte offene Tag nicht mehr zum zusammengewÃ¼rfelten GanzkÃ¶rpertag (beim Slayer: Donnerstag aus â der Kontrast-Freitag verlor seine SprÃ¼nge). GanzkÃ¶rper nur noch, wenn in der ganzen Woche nur eine Einheit stattfindet.
- Eine Ãbung wandert nicht mehr an einen Tag, der dasselbe Bewegungsmuster schon hat (etwa Deficit Push-Ups zum BankdrÃ¼cken). Fehlt dadurch Volumen, stockt die App dort einen Satz auf.
- Freiwillige Tage (Slayer am Samstag) Ã¼bernehmen nichts mehr von ausgefallenen Tagen.
- Ein ausgefallener Tag zeigt keinen Schwerpunkt mehr.

## [1.51.4] â 2026-11-16

### Neu
- **Sterne hÃ¤ndisch abhaken:** Unter Setup âº KÃ¶nnen lÃ¤sst sich jedes Kriterium abhaken, das du schon kannst. Eingetragene bleiben fest abgehakt.

### Behoben
- Leitern auf der hÃ¶chsten Stufe (etwa Archer Ring Row): Die SchÃ¤tzung aus dem Zug-VermÃ¶gen setzte das Ziel jedes Mal auf den Bereichsanfang (8) zurÃ¼ck. Jetzt gilt dein Stand: oben im Bereich, nach zweimal oben mit Zusatzlast. Letzte Stufen ohne Zusatzlast steigern ohne Obergrenze weiter.

## [1.51.3] â 2026-11-16

### Neu
- **Lernpfade fÃ¼r alle Skill-Sterne:** Jedes Kriterium hat Vorstufen, etwa zum einarmigen Klimmzug: Archer-Klimmzug â einarmig mit Band â mit Finger-Hilfe â einarmige Negative â einarmiger Klimmzug im Untergriff. Die Skill-Karte Ã¼bt die erste offene Vorstufe. 21 neue Ãbungen dafÃ¼r.
- **Sterne aufklappen:** Unter Setup âº KÃ¶nnen zeigt jeder Bereich alle Sterne mit ihren Kriterien, was geschafft ist und den Weg zum nÃ¤chsten Stern.
- **Side Hyperextension** (seitlich auf der 45Â°-Bank) als Tauschoption fÃ¼r den KB Russian Twist: 24 Wiederholungen (12 je Seite) mit KÃ¶rpergewicht, danach mit Scheibe.

### GeÃ¤ndert
- Ein Stern gilt erst, wenn **alle** seine Kriterien geschafft sind. Ein einzelnes KÃ¶nnen-HÃ¤kchen (etwa Dragon Flag) gibt keine ganzen Sterne mehr.
- Skill-Karte: zwei SÃ¤tze statt drei. Sie bleibt in der laufenden Einheit stehen, auch wenn du dort ein Kriterium schaffst.
- Karten zeigen keine Pausen- und Ãbergangszeiten mehr in der Ãberschrift (der Timer lÃ¤uft weiter).
- Leitern zeigen keinen Rechenhinweis zum Zug-VermÃ¶gen mehr.
- Skipping Jumps: Beschreibung korrigiert (Skipping auf der Stelle wie im Lauf-ABC).
- **Zwei Bestien in einem Slot:** je Bestie eine eigene Karte mit eigener Dauer, eigenem Timer, eigenen Runden und eigener Bestzeit.
- Cool-down nach Muskel-, Dehn- und Freitagseinheiten (u. a. Slayer): ohne TÃ¼rrahmen-Dehnung am Ende.
- **Jede Einheit endet mit Trapez und Nacken lÃ¶sen:** Duoball an der Wand, 60 s je Seite; ohne Ball Trapez-Dehnung mit Anspannen und Loslassen. DafÃ¼r sind einige kurze Einheiten (Herald, Scout Schwert, Pilgrim Intervalle, Alchemist Stab und Atem) mit 5 Minuten mehr angegeben.

## [1.51.2] â 2026-11-16

### GeÃ¤ndert
- **Slayer, Montag:** Der KB Russian Twist bleibt immer frei, auch in Wochen mit hoher Last (kein Tausch gegen den Cable Woodchopper mehr).
- **Warm-up bei ÃberkopfdrÃ¼cken:** ZusÃ¤tzlich BrustwirbelsÃ¤ule strecken (Rolle, ohne Rolle im Stehen) und Latissimus an der Box dehnen. Beide begrenzen oft, wie weit die Arme Ã¼ber den Kopf kommen.

### Behoben
- Gewichte neben den Stufen eines GerÃ¤ts (etwa Kabel 13,19 kg nach einer Umrechnung) landen jetzt auf der nÃ¤chsten echten Stufe, auch beim nÃ¤chsten Sprung.

## [1.51.1] â 2026-11-16

### GeÃ¤ndert
- **Slayer, Montag:** BankdrÃ¼cken mit Kurzhanteln statt Langhantel. Tiefere Dehnung, und das schwere Langhantel-BankdrÃ¼cken bleibt dem Freitag im Kontrastpaar. Das Startgewicht schÃ¤tzt die App aus deinem BankdrÃ¼cken. Gilt fÃ¼r die laufende Phase nach âÃbernehmenâ im Plan.

## [1.51.0] â 2026-11-16

### Neu
- **Skill-Sterne:** DrÃ¼cken, Ziehen, Beine und KÃ¶rperbeherrschung mit bis zu fÃ¼nf Sternen (DrÃ¼cken vier), je Stern ein oder mehrere Kriterien (z. B. Ziehen ââ: 5 KlimmzÃ¼ge, Beine ââââ: 5 Shrimp Squats, Beine âââââ: 5 Pistol Squats). Ein Stern ist verdient, sobald ein Kriterium im Training geloggt ist. Setup âº KÃ¶nnen zeigt Sterne und nÃ¤chstes Ziel, Stand zeigt die Summe.
- **Schwerpunkt Skill:** Ã¼bt an zwei Tagen zu Beginn der Einheit die Dimension mit den wenigsten Sternen auf den nÃ¤chsten Stern hin, mit einer Ãbung, die am Ort geht.
- **Ordensstart:** Beim ersten Ãffnen einer Phase fragt die App einmal, was mitwachsen soll (Empfehlung vorgewÃ¤hlt, Abgedecktes ausgegraut), und ob du die Seiten ausgleichen willst.
- **Seiten ausgleichen:** je Einheit eine NebenÃ¼bung fÃ¼r OberkÃ¶rper und eine fÃ¼r Beine einseitig, schwÃ¤chere Seite zuerst. HauptÃ¼bungen bleiben beidseitig. Auch im Plan bei der Phase schaltbar.
- **Slayer, Samstag:** Ãber der Karte wÃ¤hlst du Bestie oder 30 Minuten lockere Grundlage. Gilt fÃ¼r eine laufende Slayer-Phase nach âÃbernehmenâ im Plan.
- Neue Ãbungen fÃ¼r die Sterne: Wall Handstand Push-Up, One-Arm Push-Up, Muscle-Up, One-Arm Pull-Up, Front Lever, Shrimp Squat, Crow Pose, Tuck Planche, Planche, Dragon Flag; dazu Single-Leg Seated Leg Curl.

### GeÃ¤ndert
- Die KÃ¶nnen-HÃ¤kchen zÃ¤hlen beim Umstieg als Sterne. Schwert, Langschwert und Stab bleiben HÃ¤kchen.
- Ãbungsleitern starten auf der Stufe deiner Sterne.
- Der automatische Schwerpunkt laufender Phasen wird einmal neu bestimmt, damit Skill wÃ¤hlbar ist. Beim Slayer ist das Skill.
- Freiwillige Tage (wie Slayer am Samstag) tragen keinen Schwerpunkt mehr, damit er nicht mit dem Tag ausfÃ¤llt.

## [1.50.0] â 2026-11-16

### Neu
- **Slayer als Pilot des neuen Wochenaufbaus:**
  - **Montag (OberkÃ¶rper schwer):** BankdrÃ¼cken, Close-Grip Chin-ups mit Weste (bei hoher Last Close-Grip-Latzug), Dips, Reverse Fly â jetzt einzeln statt im Superset â, zum Schluss Skipping Jumps (30, so schnell wie mÃ¶glich) im Wechsel mit KB Russian Twist (24 Wdh, 12 je Seite). Keine Bestie mehr.
  - **Dienstag (Arme und Schultern):** SchulterdrÃ¼cken an der Multipresse, Curls, Trizeps Ã¼ber Kopf, Face Pull, Seitheben und neu Seated Cable Crunch mit Seil. Kein enges BankdrÃ¼cken, keine Dead Bugs.
  - **Donnerstag (Schwert, Muskel, Bestie):** Langschwert, Deficit Push-ups mit Ring Rows, Seitheben, dann die einzige Bestie der Woche. Sie fÃ¼llt auf, was in der Woche fehlt â Bedarf vor Abwechslung, Rumpf eingeschlossen. Pallof Press und Rumpf-Superset entfallen.
  - **Freitag:** Kraft Kontrast wie zuletzt umgebaut.
  - Gilt fÃ¼r eine laufende Slayer-Phase nach âÃbernehmenâ im Plan.
- **Warm-up je Einheit (zuerst im Slayer):** Die App stellt das Warm-up aus den Ãbungen des Tages zusammen â Cat-Cow jeden Tag, Nacken, TÃ¼rrahmen-Dehnung und Ausschultern fÃ¼r den OberkÃ¶rper, Kneeling Knight, 90/90 und bei Kniebeuge oder Kreuzheben Frosch fÃ¼r die Beine. Ein reiner OberkÃ¶rpertag dehnt nichts an den Beinen.
- **Slayer, Montag:** Am Ende des Warm-ups 2 Ã 40 m Sprint, wo der Ort Sprints erlaubt, sonst 15 High Jumps.
- Neue Ãbungen: Close-Grip Chin-Up, Close-Grip-Latzug, Seated Cable Crunch, Skipping Jumps.

### GeÃ¤ndert
- Das Lastsymbol unter der Dauer ist weg; die Kopfzeile zeigt die Alltagslast schon.
- **Jeder Orden hat ein PrimÃ¤r- und ein SekundÃ¤rziel** (Muskel, Kraft, Athletik, Kondition, Ausdauer, Skill, Beweglichkeit, Wohlbefinden). Zu sehen im Almanach bei den Orden.
- **Schwerpunkt ausgegraut, wenn der Orden ihn schon trainiert:** Was das SekundÃ¤rziel abdeckt, steht im Schwerpunkt-Slot als âtrainiert der Orden schonâ und wird nicht automatisch gewÃ¤hlt (Athletik = Sprungkraft und Schnelligkeit, Kondition = Anaerob, Ausdauer = Ausdauer). Beim Slayer bleibt damit vorerst kein Schwerpunkt Ã¼brig; die App fÃ¼llt âmehr vom Ordenszielâ auf, bis der Schwerpunkt Skill kommt.
- **Slayer, Kraft Kontrast:** Die Kontrastpaare stehen in beiden Wochen am Anfang der Einheit (B-Woche: erst Kreuzheben mit Weitsprung und Rudern mit Jump Shrug, dann Kniebeuge und BankdrÃ¼cken). Bei hoher Last bleiben Kniebeuge und BankdrÃ¼cken immer frei, Kreuzheben und RDL werden immer zum Cable Pull-Through, Rudern zum Kabelrudern â auch als Kontrastpartner. Gilt fÃ¼r eine laufende Slayer-Phase nach âÃbernehmenâ im Plan.
- **Steigern ohne feste Obergrenze:** Bei der doppelten Progression steigen die Wiederholungen jetzt so weit, bis der nÃ¤chste Gewichtssprung nach Epley am unteren Ende des Bereichs oder hÃ¶chstens 2 darunter landet. Beim Seitheben 12â15 mit 1,5-kg-Hanteln heiÃt das: mit 4 kg bis 25 Wiederholungen, dann 5,5 kg ab etwa 10. Die alte Grenze von 15 Wiederholungen entfÃ¤llt. Ortswechsel bleiben wie gehabt.

### Behoben
- **Dip wieder wÃ¤hlbar, wenn die App die Dip-Maschine vorschlÃ¤gt:** Ist eine Stelle an einem Tag mit hoher Last gefÃ¼hrt, steht das freie Original im Tauschen-MenÃ¼. WÃ¤hlst du es, bleibt es frei.
- **Schwerste Hantel am Ort erreicht:** Statt nach dem oberen Ende zurÃ¼ck auf das untere Ende zu fallen (4 kg Ã 28 â 4 kg Ã 12), steigen die Wiederholungen weiter, ohne Obergrenze. Die Karte sagt âSchwerer gibt es hier nichtâ.

## [1.49.0] â 2026-11-13

### GeÃ¤ndert
- **GroÃe GewichtssprÃ¼nge: schnell hoch statt viele Wiederholungen:** Liegt die nÃ¤chste Hantel weit weg (etwa 4 â 6 kg beim Seitheben) und reicht deine Leistung schon darÃ¼ber hinaus, schlÃ¤gt die App gleich das hÃ¶here Gewicht vor, mit Wiederholungen unter dem Bereich (aus 4 kg Ã 28 wird 6 kg Ã 9), statt beim alten Gewicht 12â15 Wiederholungen. Das gilt auch, wenn der Stand aus einem anderen Wiederholungsbereich oder Ort kommt â auÃer, ein leichteres Gewicht passt noch in den Bereich.
- **Cups im Almanach ehrlich:** Ausgelassene Tests (etwa der Cooper-Test bei Eis) bleiben dort offen, bis sie einen Wert haben. Der Cup der Testwoche selbst bleibt verdient.
- **Frei testen:** Unter Almanach âº Cups lÃ¤sst sich jeder Test jederzeit machen, wie eine Bestie aus dem Bestiarium. Freie Werte zÃ¤hlen als Checkpoint: Sie stehen im Stand und kÃ¶nnen einen Schwerpunkt freigeben, gelten aber nicht als Testwoche.
- **Keine ErklÃ¤rzeilen mehr unter Bestien und Finishern** (etwa âRumpf-Finisher statt â¦â).
- Texte zur Testwoche: vier Cups an bis zu drei Tagen.
- **IsolationsÃ¼bung ohne jeden Ersatz entfÃ¤llt still:** Gibt es am Ort fÃ¼r einen Curl, ein Seitheben oder eine TrizepsÃ¼bung gar nichts â keine BÃ¤nder, kein Kabel, keine Hanteln, keine Stange oder Ringe â, fÃ¤llt sie weg und die Karte zeigt nur âentfÃ¤llt (ohne GerÃ¤t)â. Mehrgelenkige Ãbungen bleiben mit dem Hinweis auf fehlendes Equipment stehen.

## [1.48.1] â 2026-11-13

### GeÃ¤ndert
- **Ersatz fÃ¼r jede BandÃ¼bung:** Ohne BÃ¤nder am Ort nimmt die App der Reihe nach Kabel, Kurzhanteln, Kettlebell, Langhantel, dann Stange oder Ringe, zuletzt KÃ¶rpergewicht. Beispiele: Band Curl â Cable Curl, Kurzhantel-Curl, Langhantel-Curl, Ring Curl, Chin-Up; Band Row â Kabelrudern, Kurzhantelrudern, Ring Row, Table Row; Band Pallof Press â Dead Bug; assistierte KlimmzÃ¼ge â negative Chin-Ups.
- Neue Ãbungen: **Ring Curl** (Bizeps an den Ringen, KÃ¶rperwinkel steuert die Last) und **AuÃenrotation in Seitlage mit Kurzhantel** (Rotatorenmanschette).

## [1.48.0] â 2026-11-13

### GeÃ¤ndert
- **BÃ¤nder wieder echtes Equipment:** Unter Setup âº Equipment sind WiderstandsbÃ¤nder ein HÃ¤kchen wie Ringe oder Kabelzug; die StÃ¤rken stehen darunter, sobald es gesetzt ist. Ohne HÃ¤kchen gibt es am Ort keine BandÃ¼bungen und keine Band-Bestien. Ein Profil, das StÃ¤rken aus einer Vorlage geerbt hat, zeigt das HÃ¤kchen gesetzt â einmal abwÃ¤hlen genÃ¼gt.
- **Ersatz ohne BÃ¤nder:** Band Curl wird zum Kurzhantel-Curl (oder Kabel-Curl), Band Face Pull zum Face Pull am Kabel (oder Kurzhantel-Reverse-Fly).

## [1.47.0] â 2026-11-13

### GeÃ¤ndert
- **Schlanke Testwoche:** Getestet wird nur noch, was das Training nicht selbst misst. Weg sind die 5RM-Tests, KlimmzÃ¼ge, LiegestÃ¼tze, Crunches, Dead Hang, Wall Sit, Sit and Reach, Stock-DurchfÃ¼hren und der Stichtest (mit ihnen der Durendal-Cup). Es bleiben: im Park Sprint, 5-10-5, Standweitsprung, Hochsprung, Medizinballwurf und der Cooper-Test; im Studio KÃ¶rpergewicht, Burpees und 500 m Rudern; zuhause die Bestie auf Zeit. DrauÃen und RudergerÃ¤t liegen nie am selben Tag. Alte Werte bleiben im Verlauf.
- **Medizinballwurf nach AusrÃ¼stung:** Ohne Medizinball im Profil des Park-Tags entfÃ¤llt der Test von selbst und blockiert den Cup nicht.
- **Bestie auf Zeit als eigener Cup:** Arondight ist verdient, sobald die Zeit dieser Testwoche steht â oder du lÃ¤sst ihn aus.
- **Laufender Stand statt Testwoche fÃ¼r Kraft und Kraftausdauer:** Nach jeder Einheit schÃ¤tzt die App aus dem Log dein Maximum je Ãbung mit Gewicht (gegen deinen eigenen Bestwert) und deine Maximalwiederholungen in LiegestÃ¼tz- und Klimmzug-Ãquivalenten (mit Norm). Die Reserve kommt aus deiner Bewertung je Ãbung. Zu sehen im Stand, Spalte âStandâ und aufgeklappt.
- **PÃ¤ckchen aus dem Log:** Die PÃ¤ckchengrÃ¶Ãe fÃ¼r LiegestÃ¼tze und KlimmzÃ¼ge in Bestien folgt laufend diesem Stand (60 %), nicht mehr nur der Testwoche.
- **Checkpoints im Schwerpunkt:** Bei Sprungkraft oder Schnelligkeit steht alle vier Wochen ein Versuch in der Schwerpunkt-Karte. Zweimal in Folge besser, dann wird der Schwerpunkt frei und der nÃ¤chste Bereich rÃ¼ckt nach â mitten in der Phase, ohne hin- und herzuspringen.
- **Schwerpunkte nur noch, wo sie etwas bringen:** Schnelligkeit, Sprungkraft, Anaerob und Ausdauer. Kraftausdauer trainiert fast jeder Orden mit, Beweglichkeit halten Warm-up und Cool-down (aufbauen: Paladin oder Dancer). Eine laufende Phase mit einem dieser beiden bekommt automatisch eine neue Wahl.

### Behoben
- **Automatischer Schwerpunkt springt nicht mehr:** Sobald eine Phase lÃ¤uft, hÃ¤lt die App ihre automatische Wahl fest. Testwerte, Trainingseinheiten und deine eigene Auswahl verschieben die Empfehlung danach nicht mehr; wer von einer eigenen Wahl auf âAutomatischâ zurÃ¼ckstellt, landet wieder bei derselben Empfehlung. Vorher rechnete die App die Wahl bei jedem Ãffnen aus dem aktuellen Stand neu â frische Testergebnisse oder ein frÃ¼heres Ende der Testwoche konnten sie kippen.

## [1.46.0] â 2026-11-13

### GeÃ¤ndert
- **Weste im Superset geteilt:** TrÃ¤gt eine Ãbung die Weste, bekommt die PartnerÃ¼bung dieselbe Weste, wenn sie Zusatzlast vertrÃ¤gt â mit Wiederholungen ab 6 (weiter Muskelaufbau-Bereich). So bleibt das Superset und mit ihm die Zeitersparnis; nur wenn das nicht geht, laufen beide nacheinander.
- **Slayer Donnerstag:** Deficit Push-Ups und Ring Rows im Superset mit gleich vielen SÃ¤tzen (je 3).

## [1.45.0] â 2026-11-13

### GeÃ¤ndert
- **Slayer Donnerstag ohne freies Ãben:** Der Langschwert-Block zeigt nur noch den Inhalt deiner Stufe (auf der Meisterhieb-Stufe mit der 4-Minuten-Bahn); die 10 Minuten freies Ãben fallen weg. Der Tag ist etwa 50 statt 60 Minuten lang.

## [1.44.0] â 2026-11-13

### Neu
- **Schwerpunkt-Tage selbst wÃ¤hlen:** Unter Plan âº Deine Woche schaltest du je Trainingstag âSchwerpunktâ an oder aus. Schwerpunkt-Karte und âMehr vom Ordenszielâ landen nur an erlaubten Tagen; âerster und mittlerer Tagâ zÃ¤hlt jetzt nach Wochentagen.
- **Ãbertrag auf Leitern:** Wer genug KlimmzÃ¼ge kann (Test, Log oder eigenes PÃ¤ckchen), rudert nicht auf der Grundstufe: Ist die aktuelle Ringrudern-Stufe klar zu leicht, setzt die App sie hoch (bei 10 KlimmzÃ¼gen: Archer Ring Row) und sagt, warum. Nur nach oben; die Anteile je Stufe sind SchÃ¤tzungen.
- **Weste im Superset:** Tragen nicht alle Ãbungen eines Supersets die Weste, laufen sie nacheinander â kein An- und Ausziehen mitten im Superset.

### GeÃ¤ndert
- **Slayer verdichtet:** Montag BankdrÃ¼cken + Langhantelrudern und Dips + hinterer Delta + Seitheben als Supersets (etwa 52 statt 57 Minuten), Donnerstag Deficit Push-Ups + Ring Rows als Superset.

### Behoben
- Eigene PÃ¤ckchen mit Bestien-Namen (âRing Rowsâ) greifen jetzt auch bei der Ãbung âRing Rowâ.

## [1.43.0] â 2026-11-13

### GeÃ¤ndert
- **Slayer Dienstag neu (Schultern und Arme):** drei Supersets statt acht BlÃ¶cken, fÃ¼r Multipresse und Kurzhanteln: Band Face Pull (an der Multipresse) + SchulterdrÃ¼cken an der Multipresse + Dead Bug, enges BankdrÃ¼cken an der Multipresse + Incline Curl, Overhead Triceps Extension + Hammer Curl (gleiches Gewicht). Seitheben, Reverse Curl, Upright Row und der Arm-Finisher fallen weg; etwa 45 statt 55 Minuten.
- **Slayer: weniger direktes Schultervolumen.** Seitheben und hinterer Delta je 6 SÃ¤tze pro Woche statt 9 (Seitheben Montag und Donnerstag, hinterer Delta Montag plus Face Pull am Dienstag); DrÃ¼cken und Schwert tragen die Schulter mit.
- **Schwerpunkte Ã¼berarbeitet (Auswahl des Nutzers):** Sprungkraft jetzt StrecksprÃ¼nge + Pogo Hops (auf der Stelle); Kraftausdauer jetzt die TestÃ¼bungen (je ein Satz LiegestÃ¼tze und KlimmzÃ¼ge bis 2 vor Schluss, Wall Sit 60 s, Dead Hang); Anaerob 6 Ã 15 s hart / 45 s locker. Schnelligkeit, Beweglichkeit und Ausdauer bleiben.

### Neu
- **Multipresse** als eigenes GerÃ¤t im Equipment-Profil (Hochschule ohne andere Maschinen); zwei neue Ãbungen: SchulterdrÃ¼cken und enges BankdrÃ¼cken an der Multipresse.
## [1.42.0] â 2026-11-12

### Neu
- **PÃ¤ckchen-Anker fÃ¼r Leitern:** Startet ein Leiter-Slot ohne eigenen Stand und liegt dein eigenes PÃ¤ckchen Ã¼ber dem Wiederholungsbereich, beginnt die Leiter gleich eine Stufe hÃ¶her (Ring Row mit PÃ¤ckchen 15 und Bereich 8â10 startet bei âFÃ¼Ãe erhÃ¶ht" statt bei der Grundstufe). Die gezeigte Stufe wird mit der Einheit Ã¼bernommen; verdiente StÃ¤nde bleiben unberÃ¼hrt.
- **Ring-Row-Leitern enden in der Weste:** Ring Row, Ring Row (FÃ¼Ãe erhÃ¶ht) und Archer Ring Row gelten jetzt als vestenfÃ¤hig. Zweimal am oberen Ende der letzten Stufe angelangt, lÃ¤uft die Ãbung mit Weste oder GÃ¼rtel weiter wie eine HantelÃ¼bung.

### GeÃ¤ndert
- **Kontrastpaare Ã¼berall gleich:** Ãbergang 20 Sekunden, Pause bis zum nÃ¤chsten Paar 2:30 Minuten â jetzt in allen Orden (Huntsman und Olympian angeglichen, Slayer seit 1.41).

## [1.41.1] â 2026-11-12

### Behoben
- **Pausenanzeige bei Kontrastpaaren:** 2:30 Minuten Pause stand als â3 Min" da (kaufmÃ¤nnisch gerundet) â jetzt steht â2:30 Min", ganze Minuten bleiben â3 Min".

## [1.41.0] â 2026-11-12

### GeÃ¤ndert
- **Slayer-Kontrastpaare:** Der Ãbergang zwischen schwerer und explosiver Ãbung dauert 20 Sekunden, die Pause bis zum nÃ¤chsten Paar 2:30 Minuten (zuvor 30 s / 3 Min).
- **Umrechnung am anderen Ort nie aufgeblÃ¤ht:** Gibt es das gespeicherte Gewicht am Ort nicht, rechnet die App wie bisher nach Epley um â aber nie Ã¼ber die Bereichsobergrenze hinaus (hÃ¶chstens die LÃ¼cken-Obergrenze, 15/20 Wiederholungen). Passt keine Stufe in den Bereich, nimmt sie lieber die nÃ¤chstschwerere Stufe und setzt die Wiederholungen etwas unter den Bereich, als leichteres Gewicht mit aufgeblÃ¤hten Zahlen (DB Lateral Raise 3 Ã 27 war das Extrem). Ausnahme: Hat der Ort gar nichts Schwereres, etwa eine einzelne Kettlebell, bleibt es bei der hÃ¶heren Zahl, begrenzt auf 30. Nach einer harten Einheit bleibt es bei der leichteren Stufe.

### Entfernt
- **Dosiszeile unter der Bestie:** In der Einheit steht unter der Bestie nur noch der Hinweis des Tages. Was die Bestien zur Woche beitragen, steht unter Stand â dort bleibt es, und es zÃ¤hlt genauso weiter.

## [1.40.0] â 2026-11-12

### Neu
- **BegrÃ¼ndung der gefÃ¼hrten Ãbungen einklappbar:** In der Einheit zeigt statt des Textklotzes nur noch das Lastsymbol (der Balken) an, dass heute an Maschine oder Kabel trainiert wird â ein Tippen klappt die BegrÃ¼ndung auf.

### Behoben
- **Back Squat startet im Wiederholungsbereich:** Ein Ã¼bernommener Stand mit Ziel Ã¼ber dem neuen Bereich (etwa 7 aus der LÃ¼ckenleiter eines Ã¤lteren Ordens bei â5â6â) startet umgerechnet im Bereich statt darÃ¼ber â die LÃ¼ckenleiter selbst bleibt unangetastet, nur der ordensfremde Start wird vorsichtig umgerechnet.

### Entfernt
- **Anlaufwochen-Hinweis in âHeuteâ:** Der Tag âAnlaufwoche Â· Tage ab â¦â entfÃ¤llt; die Woche zeigt ohnehin nur die Einheiten ab dem Beginntag.

## [1.39.0] â 2026-11-12

### Neu
- **Testwoche abschlieÃen:** âTestwoche abschlieÃenâ am Ende der Testwoche beendet sie vorfristig â die Woche endet gestern, der folgende Orden beginnt sofort als Anlaufwoche (die Einheiten ab heute, der Orden endet wie geplant). Stehen noch Cups aus, zeigt der Knopf die Zahl an; sie bleiben im Almanach nachholbar, das Urteil des Turniers bleibt der Testwoche selbst vorbehalten.

## [1.38.0] â 2026-11-12

### Neu
- **Cups nachholen:** Im Almanach unter âCupsâ lassen sich versÃ¤umte Tests jederzeit nachholen â die jÃ¼ngste Testwoche mit offenen Cups, ohne Warm-up und Cool-down, unter Alltagsbedingungen. Ein Wert ersetzt wie in der Testwoche den alten (âKorrigierenâ), âAuslassenâ gilt auch hier; WHO-5 und das Urteil des Turniers bleiben der Testwoche selbst vorbehalten. Bei der Bestie auf Zeit zÃ¤hlt auch eine nachtrÃ¤glich gespeicherte Zeit zur Testwoche.
- **Anlaufwoche:** Beginnt ein Orden mitten in der Woche, zÃ¤hlt die Woche als volle Woche 1 â angezeigt und verbucht werden nur die Einheiten ab dem Beginntag (âAnlaufwocheâ in âHeuteâ, Hinweis im Phasenblatt). Der Orden endet wie geplant; ein frÃ¼her gesetztes Ende kÃ¼rzt die letzte Woche symmetrisch. Flugblatt, WHO-5 und WochenrÃ¼ckbuchung rechnen mit der kleineren Woche.

### GeÃ¤ndert
- Speichern und Auslassen von Testwerten lÃ¤uft Ã¼ber eine gemeinsame Stelle in der Engine (Testwoche und Nachholen nutzen dieselben Regeln: ein Wert je Test, Variante und Testwoche).

## [1.37.0] â 2026-11-11

### Neu
- **Testwerte im Verlauf:** 5RM (als Satz mit fÃ¼nf Wiederholungen, schÃ¤tzt auch das 1RM), Max-Wiederholungen bei KlimmzÃ¼gen und LiegestÃ¼tzen sowie Dead Hang und Wall Sit ziehen in den Verlauf der Ãbungen ein, markiert als âTestâ.
- **Blick Ã¼ber die Testwoche hinaus:** âº oben in der Testwoche zeigt die erste Woche des nÃ¤chsten Ordens als Vorschau; â¹ fÃ¼hrt zurÃ¼ck.
- **âTesttag geschafftâ**, sobald alle Cups des Tages durch sind. AbschlieÃen musst du einen Testtag nicht, jeder Wert ist sofort gespeichert.

### GeÃ¤ndert
- **Wohlbefinden (WHO-5) ist kein Cup mehr**, sondern kommt alle zwei Wochen am Ende der Trainingswoche (Woche 2, 4, â¦ eines Ordens) unter der letzten Einheit; âDiesmal nichtâ Ã¼berspringt. Die Auswertung der Testwoche nimmt den jÃ¼ngsten Wert der vier Wochen davor.

## [1.36.0] â 2026-11-11

### Neu
- **Timer fÃ¼r Tests auf Zeit:** Start, 4 s, um in Position zu kommen, dann lÃ¤uft die Zeit. Dead Hang und Wall Sit: Stopp tippen, die Sekunden stehen im Feld. Burpees 1 Min und Cooper 12 Min: stoppt von selbst mit Signal.
- **Korrigieren:** Ein gespeicherter Testwert lÃ¤sst sich ersetzen (ein Wert je Test und Testwoche); bei der Bestie auf Zeit korrigiert erneutes Speichern die Zeit dieser Woche.
- **Auslassen:** Tests ohne Material lassen sich bewusst auslassen.

### GeÃ¤ndert
- **Ein Versuch je Test**, Ã¼berall: Sit and Reach eingrooven und werten, was 2 s hÃ¤lt; Dead Hang und Wall Sit einmal, aufgewÃ¤rmt ist der erste der beste. Sprints, SprÃ¼nge und WÃ¼rfe vorher im Warm-up locker.
- **Ein Cup ist erst verdient, wenn er vollstÃ¤ndig ist** (jeder Test mit Wert oder ausgelassen, im Joyeuse-Cup auch der WHO-5). Vorher gab es Haken und Urteil schon nach dem ersten Test.
- **Erledigte Tests klappen ein** wie Ãbungen in einer Einheit; antippen Ã¶ffnet sie wieder.

## [1.35.0] â 2026-11-11

### GeÃ¤ndert
- **Mehr vom Ordensziel:** Findet âAutomatischâ keinen Schwerpunkt, legt die App an einem Tag etwas vom Hauptziel nach (Muskel: 2â3 SÃ¤tze fÃ¼r die grÃ¶Ãte LÃ¼cke; Kraft: ein schwerer Satz; Kondition: 10 Min Grundlage; Schnellkraft: zwei frische SÃ¤tze SprÃ¼nge; Skill und Beweglichkeit: eine Runde mehr im Flow) â nur, wenn es kein Junk-Volumen wÃ¤re. Auch kurze Orden ohne Schwerpunkt-Slot bekommen es.
- **âFÃ¼r diesen Orden entfernenâ** an Schwerpunkt- und AuffÃ¼ll-Karte: schaltet beides fÃ¼r die Phase ab (wie ein Ãbungstausch, nur ohne Ersatz); zurÃ¼ck im Plan unter Schwerpunkt âAutomatischâ.
- **Schwerpunkt-Karte nennt den echten Zweck** (Testdefizit, Erhalt, Double down, SekundÃ¤rziel, selbst gewÃ¤hlt) statt immer âErhaltungâ.
- **Schwerpunkt bleibt automatisch:** âÃbernehmenâ in der Auswertung schreibt nichts mehr fest; einmalig gehen festgeschriebene Schwerpunkte, die ohnehin der automatischen Wahl entsprechen, zurÃ¼ck auf âAutomatischâ.
- **Harlequin wÃ¤hlt je Phase:** Zu Beginn jeder Harlequin-Phase nimmt die App so viele Orden, wie die Phase Wochen hat â zuerst die, die in frÃ¼heren Harlequin-Phasen am lÃ¤ngsten nicht oder nie dran waren, bei Gleichstand die, die zum Zeichen passen. Bisher begann jede Phase wieder mit denselben vier Orden.

## [1.34.3] â 2026-11-11

### GeÃ¤ndert
- **TagesknÃ¶pfe schmal, nur mit Wochentag** (â erledigt, Ã fÃ¤llt aus). Darunter eine **Fokuszeile**: der Fokus der Einheit, der Ort und die AusrÃ¼stung, die der Tag braucht (aus den Ãbungen am Ort, den Bestien und dem Waffenblock).
- Die Kurzlabels aus 1.34.0 sind verworfen; der Entwurf ist entfernt.

## [1.34.2] â 2026-11-11

### GeÃ¤ndert
- **Explosives nach vorn** in vier Orden: Huntsman (Shuttle Runs vor die Bestie), Olympian Bonus (Pogo Hops vor das Seil), Skirmisher Bonus (Pogo Hops vor die Bestie), Scout âSeilâ (Seilsprints vorn, Pogo Hops als kraftvolles Ende).
- **Kraftvolles Ende:** Ein kurzes SprungstÃ¼ck ganz am Schluss ist erlaubt, wenn die Einheit explosiv beginnt â hÃ¶chstens eine Rolle je Orden. Die PrÃ¼fung kennt keine Ausnahmen mehr.

### Neu
- **Ohne Springseil:** Jede SeilÃ¼bung hat einen festen Ersatz (Seilsprints â High Knees auf der Stelle, Seilspringen â Pogo Hops bzw. leise Mountain Climber, Mischformen â die seilfreie HÃ¤lfte). In Bestien werden Single Unders zu Pogo Hops (mutiert).

## [1.34.1] â 2026-11-11

### Neu
- **Mutierte Lastbestie:** Passt das vorhandene Gewicht nicht zum Vorschlag (mehr als 10 % daneben), passt die App die Wiederholungen der LastÃ¼bungen an â schwerer Sack, weniger Wiederholungen, leichter, mehr. Mutierte LÃ¤ufe zÃ¤hlen nicht als Rekord und steuern die Progression nicht.
- **SandsÃ¤cke im Equipment-Profil:** eigene Gewichte eintragen (z. B. 15; 25). Ohne Liste wie bisher beliebig in 5-kg-Schritten.

### GeÃ¤ndert
- **King steigt bei den Muskeln** (statt sanft); Kondition bleibt sanft. Die langen Bestien passen damit ins Ziel statt darÃ¼ber.
- **Tiamat:** keine Ãbung mehr doppelt; jetzt Bent-Over Row Â· Romanian Deadlift Â· Ground-to-Shoulder.

### Intern
- Stichprobe zur Obergrenze rechnet Entlastungswochen wie die App (reduziert); King wieder unter 15 %.

## [1.34.0] â 2026-11-11

### Neu
- **Notiz an der Ãbung:** Ein kleiner Stift neben dem Ãbungsnamen nimmt eine Zeile auf, die du beim nÃ¤chsten Mal wieder brauchst (âSitz 4â, âRolle auf Loch 6â). Sie steht grau unter dem Namen, gilt je Ãbung und Ort Ã¼ber alle Orden und Wochen; leer speichern lÃ¶scht sie.
- **Hilfe mit Suche:** Suchfeld oben, Abschnitte aufklappbar und anfangs zu; die Suche Ã¶ffnet die Treffer, blendet den Rest aus und markiert die Fundstellen. Die Quellenliste wird mit durchsucht.

### GeÃ¤ndert
- **TagesknÃ¶pfe:** kÃ¶nnen ein kurzes Label tragen (hÃ¶chstens 10 Zeichen, die volle Bezeichnung steht im Tooltip); lange Namen werden nicht mehr getrennt, notfalls zweizeilig. Die Labels fÃ¼r alle Orden liegen als Vorschlag zur Durchsicht bereit (`docs/TAGESLABELS-ENTWURF.md`) und kommen nach deiner Freigabe in die Orden.

## [1.33.0] â 2026-11-11

### Neu
- **SchÃ¤tzwerte lernen aus deinem Log:** Trainierst du zwei Ãbungen einer Familie selbst (beide in den letzten 12 Wochen), rechnet die App mit deinem VerhÃ¤ltnis statt mit dem hinterlegten â automatisch, ohne RÃ¼ckfrage. Beispiel: Bench Press und Chest Press gemessen, Incline Bench Press nicht: Die SchÃ¤tzung geht Ã¼ber deine Bench Press und setzt 10 % tiefer an statt 15 %.
- **Entfernte ÃbertrÃ¤ge:** Auch IsolationsÃ¼bungen starten nicht mehr bei null â Rudern und KlimmzÃ¼ge â Curls, Dips und BankdrÃ¼cken â Trizeps, Bank- und SchulterdrÃ¼cken â Seitheben, Kniebeuge â Beinbeuger und Waden, Push-ups â DrÃ¼cken. Nur wenn die Familie selbst nichts hat, mit 25 % Abschlag; aus KÃ¶rpergewichtsÃ¼bungen nur mit KÃ¶rpergewicht. Die Ãbung sagt, woher die SchÃ¤tzung kommt (âSchÃ¤tzung aus Dip mit KÃ¶rpergewicht Ã 12, entfernt verwandtâ).
- **Setup âº Deine VerhÃ¤ltnisse:** was die App gelernt hat (hinterlegt â gemessen), dazu ein Feld fÃ¼rs KÃ¶rpergewicht (sonst gilt der Wert aus der Testwoche).

## [1.32.1] â 2026-11-11

### Neu
- **Neun neue Bestien gegen LÃ¼cken im Pool**, vor allem fÃ¼r unterwegs und fÃ¼r Zugarbeit ohne Studio:
  - nur Band: Bakhtak (kurz), Nasnas (Rumpf und Zug), Utukku (Zug und Beine), Lilitu (erste Bestie mit Beinbeugern als Schwerpunkt), Sila (langer Chipper);
  - Sandsack: Tiamat (Rudern und HÃ¼ftbeuge);
  - Stange: Draugr und Fossegrim (KlimmzÃ¼ge);
  - Ringe: Myling (Ring Rows).

### Intern
- Stichprobe zur Obergrenze Ã¼ber 12 statt 8 Wochen; King liegt dabei Ã¶fter knapp Ã¼ber der Obergrenze (zwei lange BestienplÃ¤tze, sanfte Ziele, das Zeitfenster geht vor).

## [1.32.0] â 2026-11-11

### GeÃ¤ndert
- **Gladiator âSpielâ: Explosives frisch, Intervalle als Ausklang.** Neue Reihenfolge: 5-10-5 Shuttle â Pogo Hops + Skater Jumps â Medizinball-Brustpass â Sprint oder Seilspringen 10 Ã 30 s. Laufende Gladiator-Phasen Ã¼bernehmen das erst mit âÃbernehmenâ im Plan.
- **Falke:** Am Tag nach einem Sprint- oder Sprungtag wÃ¤hlt die App keine uralte oder verfluchte Bestie.
- Quelle Schumann et al. (2022) mit allen Autorinnen und Autoren, Band und Seiten.

### Intern
- Neue DatenprÃ¼fung âExplosives vor Ausdauerâ fÃ¼r alle Orden: kein Lauf-, Intervall- oder Bestienblock vor Sprung, Wurf oder Sprint. Vier bekannte FÃ¤lle (Huntsman, Olympian, Scout, Skirmisher) sind gelistet und warten auf deine Entscheidung.

## [1.31.0] â 2026-11-11

### GeÃ¤ndert
- **Zuspitzung vor der Testwoche:** Die Woche davor lÃ¤uft nicht mehr mit â1 Satz, sondern spitzt deutlich zu: SÃ¤tze auf etwa 60 % (aufgerundet, mindestens zwei), Gewichte und Wiederholungen bleiben, keine Satzende-Techniken, Bestien eine Klasse kÃ¼rzer. SprÃ¼nge, WÃ¼rfe und Sprints bleiben vollstÃ¤ndig â wenige, frische Versuche. Auf Heute steht âZuspitzung vor der Testwocheâ. Gilt in jeder Phase gleich, damit Testwochen vergleichbar bleiben (Bosquet et al., 2007).

## [1.30.0] â 2026-11-11

### GeÃ¤ndert
- **Entlastung nach Signalen:** Der Rhythmus (ab Woche 5 alle vier Wochen) ist nur noch ein Angebot. Geht es dir gut, steht in der Rhythmus-Woche die leise Frage âEntlastung wÃ¤re dran. Dir geht es gut: weiter, oder trotzdem entlasten?â mit zwei gleichrangigen KnÃ¶pfen. Empfohlen wird nach Signalen der letzten zwei Wochen â dreimal âzu schwerâ, Befinden im Mittel unter â1, zwei KernÃ¼bungen mit RÃ¼ckgang, hohe Last der Woche â, mit BegrÃ¼ndung in Worten (âZeit fÃ¼r eine Entlastung: dreimal zu schwer, Befinden zÃ¤hâ). In der Rhythmus-Woche reicht ein Signal, sonst braucht es zwei.
- Die Dosis-Welle wendet zur geplanten Zeit auch, wenn du die Entlastung auslÃ¤sst (Stufe + 1, Volumen zurÃ¼ck auf den Start).
- Quelle Coleman et al. (2024) mit allen Autorinnen und Autoren.

## [1.29.0] â 2026-11-11

### Neu
- **Ausklang:** Endet eine Einheit mit einer Bestie, einem Finisher oder einem verlÃ¤ngerten letzten Satz, heiÃt das Cool-down âAusklangâ und beginnt mit zwei Minuten lockerem Gehen und ruhigem Atmen (Timer), danach die gewohnten Dehnungen. Sinkt die IntensitÃ¤t zum Ende, bleibt die Einheit angenehmer in Erinnerung (Hutchinson et al., 2020). Am Kurztag entfÃ¤llt der Zusatzpunkt; sonst kommt nichts hinzu.

## [1.28.0] â 2026-11-11

### Neu
- **Defizit: âgehaltenâ zÃ¤hlt.** In Phasen mit Kaloriendefizit zeigt eine Ãbung nach dem Abschluss ein grÃ¼nes âgehaltenâ, wenn Gewicht und Wiederholungen so stehen wie beim letzten Mal. Der WochenrÃ¼ckblick zÃ¤hlt mit (â4 Ãbungen gehalten Â· 1 gesteigertâ), Volumen und Verlauf im Stand tragen die Zeile âDefizit-Phase: Halten ist das Ziel.â
- **Hinweis bei RÃ¼ckgang:** Gibt eine KernÃ¼bung zweimal in Folge nach, steht im Stand ein sachlicher Hinweis (EiweiÃ und Schlaf, sonst eine Woche ohne Defizit). Einzelne schwache Tage bleiben still; die App Ã¤ndert nichts von selbst.

## [1.27.0] â 2026-11-11

### Neu
- **Stand âº Letzte Woche:** die zuletzt abgeschlossene Trainingswoche in einer Zeile, etwa â3 von 4 Einheiten Â· 1 verdichtet Â· Befinden +2 Â· 2 Gewichte gesteigertâ; die laufende Woche erscheint, sobald sie geschafft ist. Ausgefallenes heiÃt âverdichtetâ (FÃ¤llt aus mit Ausgleich) oder âentfallenâ. Antippen zeigt jede Einheit mit Tag, Dauer und Befinden und die gesteigerten Ãbungen. Keine Pflicht, nichts zum Wegklicken; auf Heute Ã¤ndert sich nichts.

## [1.26.0] â 2026-11-11

### Neu
- **Ideenparkplatz:** Im Plan neben â+ Phase anhÃ¤ngenâ steht âIdee notierenâ. Neue Ideen warten unter âIdeen fÃ¼r spÃ¤terâ (abhaken, lÃ¶schen) und melden sich in der Testwoche (â2 Ideen warten. Jetzt ist der Moment, sie einzuplanen.â) und in âJahr planenâ, Schritt 4, als aufklappbare Liste. Keine Sperre, keine RÃ¼ckfrage: Laufende Phasen bleiben frei Ã¤nderbar.

## [1.25.0] â 2026-11-11

### Neu
- **Stand âº Volumen diese Woche:** je Muskel die harten SÃ¤tze der laufenden Woche â geplant als Umriss, erledigt gefÃ¼llt â, dahinter dein Richtwert als Feld und die Erhaltung als Linie, rechts âerledigt / geplantâ. Darunter die Konditionsminuten der Woche. Wertneutral: unter der Erhaltung bernstein, sonst grÃ¼n, Ã¼ber dem Feld keine Warnung (die Planung verhindert das ÃberschieÃen). Im Defizit reicht das Feld von der Erhaltung bis zum unteren Richtwert (âIm Defizit hÃ¤lt weniger Volumen den Stand.â); in Entlastungs- und Testwochen zÃ¤hlt das Volumen nicht.

### GeÃ¤ndert
- Der Aufklapper im Stand heiÃt jetzt âVerlaufâ und zeigt Gewichte und Bestzeiten; der WochenÃ¼berblick des Volumens ist in die neue Karte gewandert.

## [1.24.0] â 2026-11-11

### Neu
- **Befinden nach jeder Einheit:** Die Abschlusskarte fragt in jedem Orden âWie hat sich die Einheit angefÃ¼hlt?â auf der Feeling Scale von â5 (sehr schlecht) bis +5 (sehr gut). Freiwillig; ein zweiter Tipp nimmt die Wahl zurÃ¼ck. Bisher fragte nur der King, und nur nach harten Tagen.
- **Stand âº Befinden:** Mittel der letzten vier Wochen als Zahl und Wort (zÃ¤h, neutral, gut), je Tag der laufenden Phase die letzten sechs Werte als Punkte, vom besten zum schwÃ¤chsten. FÃ¼hlt sich ein Tag dreimal in Folge zÃ¤h an, steht ein Hinweis da â die App Ã¤ndert nichts von selbst.

### GeÃ¤ndert
- Quelle der Feeling Scale (Hardy & Rejeski, 1989) mit Band, Seiten und DOI.

## [1.23.0] â 2026-11-11

### Neu
- **Zeitstrahl:** Das Jahr passt ohne Scrollen auf den Bildschirm. âJahrâ zeigt das ganze Trainingsjahr mit allem, was hinter dir liegt (blasser, aber farbig), âAb heuteâ zwei Wochen zurÃ¼ck bis ein halbes Jahr voraus; die Wahl bleibt gemerkt. Drei Bahnen: Last je Woche (Dauerlast schraffiert), Zeichen mit Kalorien und Orden; Testwochen als Kerbe, heute als Strich mit Datum, darÃ¼ber die Monate.
- **Detailstreifen:** Ein Zeichen antippen zeigt darunter Zeitraum, Wochen, Kalorien, seine Orden und die Lebensabschnitte mit ihrer Last. Im Plan springt ein Orden dort zu seiner Karte und hebt sie kurz hervor.
- **Jahresbilanz** im Stand und in âJahr planenâ (Schritt 4): je Zeichen die Wochen im Jahr, hinter dir und vor dir. In einer Defizit- oder Reisephase steht darunter, was das Jahr sonst trÃ¤gt (âDieses Jahr: 18 Wochen Masse, 6 Wochen Explosiv. Das NÃ¤chste: â¦â).

### GeÃ¤ndert
- Die Namen der Lebensabschnitte stehen nicht mehr im Bild, sondern im Detailstreifen; die Last zeigt die schmale oberste Bahn.

## [1.22.2] â 2026-11-11

### GeÃ¤ndert
- **Rumpf in 13 Orden ergÃ¤nzt:** Knight, Scout, Pilgrim, Troubadour, Herald, Monk, Magician, Dancer, Huntsman, Assassin, Barbarian, Gladiator und Mercenary bekommen je Woche eine bis drei RumpfÃ¼bungen, fast immer als Superset in einer vorhandenen Pause (Hollow Hold, Dead Bug, Hanging Leg Raise, Ab Wheel, Pallof Press, Copenhagen Plank, Russian Twist, Windshield Wipers, Band Woodchopper). Damit erreichen alle Orden das Rumpfziel oder liegen knapp darunter.
- **Side Planks ersetzt** durch dynamische, wechselseitige Ãbungen fÃ¼r die seitliche Rumpfmuskulatur: Russian Twist (Monk, King) und Lying Windshield Wipers (Pugilist).
- **Halten zÃ¤hlt:** Haltepositionen (Hollow Hold, Copenhagen Plank â¦) zÃ¤hlen in der Planung als SÃ¤tze, wie schon im Log und in den Bestien.
- **Dauer:** Sechs Einheiten sind durch das Rumpf-Superset 5 Minuten lÃ¤nger angegeben (Pilgrim Intervalle und Kraft kurz, Herald Flash B, Monk Kraft A, Huntsman Kraft/Sprung und freie Linie).

### Behoben
- Eine mutierte Bestie in einer Serie (Teil â~hexâ) lieÃ die Einheit abstÃ¼rzen, wenn einer ihrer Skills keinen Ersatz hat; sie wird jetzt mit den tauschbaren Skills gefunden.

## [1.22.1] â 2026-11-11

### GeÃ¤ndert
- **Bestien fÃ¼llen in vier Gruppen auf:** Push, Pull, Beine, Rumpf. Die Ziele bleiben je Muskel, aber KlimmzÃ¼ge in einer Bestie fÃ¼llen jetzt RÃ¼cken oder Bizeps, Squats Quadrizeps oder GesÃ¤Ã. Auch die Obergrenze gilt fÃ¼r die Bestien je Gruppe.
- **Festes Rumpfziel in jedem Orden:** unterer Richtwert deines Niveaus, unabhÃ¤ngig von Welle und Modus; die Entlastung halbiert es. Was die BestienplÃ¤tze nicht erreichen kÃ¶nnen, senkt das Ziel.

## [1.22.0] â 2026-11-11

### Neu
- **Dosis: Bestien zÃ¤hlen wie SÃ¤tze.** Eine Bestie zÃ¤hlt so, wie du sie brichst: Wiederholungen am StÃ¼ck ergeben ein PÃ¤ckchen, ein PÃ¤ckchen ist ein halber Satz. Bisher zÃ¤hlte jede Ãbung je Runde gleich, egal ob 5 oder 50 Wiederholungen; Bestien mit vielen Wiederholungen waren damit stark unterschÃ¤tzt. Volumen-Anzeige, ErhaltungsprÃ¼fung und Bestienwahl rechnen jetzt mit denselben Zahlen.
- **PÃ¤ckchen in Setup:** Startwerte nach Niveau, Push-ups und KlimmzÃ¼ge folgen nach jeder Testwoche deinem Testwert, eigene Werte schlagen beides.
- **Zwei Achsen je Orden:** Muskel und Kondition steigen, steigen sanft oder bleiben stark, je nach Ziel. Pilgrim: Ausdauer steigt, King: beides sanft, Magician: Ausdauer sanft.
- **Welle:** Zwischen zwei Entlastungen steigt das Ziel Woche fÃ¼r Woche vom unteren zum oberen Richtwert; danach eine Stufe schwerer (fortgeschrittene Bestien, dann Lastbestien) und zurÃ¼ck auf den Start. Geplant wird zu Beginn des Ordens; Unerreichbares senkt die Welle gleichmÃ¤Ãig.
- **Bestienwahl nach Dosis:** Die Bestien fÃ¼llen auf, was die festen Ãbungen nicht abdecken, mit allen Formen (Partials ab einer Runde, Doppel, Triple, Serien), und schieben keinen Muskel mehr als 15 % Ã¼ber das Ziel, wo es anders geht. Abwechslung bleibt vorrangig. An jeder Bestie steht, was sie zur Woche beitrÃ¤gt.
- **Intervalle wachsen mit:** In Orden, deren Kondition steigt, bekommen Intervalle Ã¼ber die Welle bis zu zwei Runden mehr, nie Ã¼ber das Zeitlimit des Tages.

### GeÃ¤ndert
- **Neue Ordenstexte:** Alle 23 Orden haben neue Taglines und Beschreibungen: Inhalte und ihr VerhÃ¤ltnis zueinander statt Tagen, Wiederholungsbereichen und Studio-Details.

## [1.21.1] â 2026-11-10

### GeÃ¤ndert
- Gladiator gehÃ¶rt jetzt zum Zeichen Wolf, als spÃ¤ter Orden direkt vor der Testwoche (neben Conqueror, Pugilist und Assassin). Bisher stand er in keinem Zeichen und wurde kaum vorgeschlagen.

## [1.21.0] â 2026-11-10

### Neu
- **Neuer Orden: Gladiator.** Kondition als Sport vor Zeugen, nicht als HintergrundlÃ¤rm: vier Events die Woche â Lasten (Sandsack-Familie: Ground-to-Shoulder, Squat, Bent-Over Row, dazu Suitcase Carry), Runde (Seilsprints und Burpee-Intervalle im A/B-Wechsel, Swing-Superset), Eisen (Langhantel-Anker mit Rudern), Spiel (Shuttle auf Zeit, Sprints, SprÃ¼nge). Die Bestie sitzt als Finisher hinter den Lasten. Er bringt die sieben Sandbag-Ãbungen und zwei Carries erstmals zum Einsatz; wer keinen Sandsack hat, bekommt Kurzhantel- und Band-Varianten angezeigt. Szene: die Grube (Arena), Klassen plagen/bestie, intermediate, 8â10 Wochen, maintenance.
- Kanten: King, Pugilist, Conqueror und Harlequin kÃ¶nnen in die Grube fÃ¼hren; der Gladiator Ã¼bergibt an Knight, Smith, Pilgrim und Troubadour.

### GeÃ¤ndert
- README: Tabelle der Orden komplett â Barbarian, Mercenary und Skirmisher standen bisher nicht darin.

## [1.20.0] â 2026-11-10

### Neu
- **Stand: ein Dashboard.** Schwachstellen, Jahresbalance und Testergebnis standen an vier Orten; jetzt gibt es einen Reiter. Oben das Jahr in drei Ebenen, dann jeder Bereich in einer Zeile mit Test (Punkte, SchÃ¤tzung, Richtung) und Zustand (gut, bald, fehlt), Schwachstellen markiert. Darunter Schwerpunkt-Slot, Waage Spezialist â Allrounder, letzte und nÃ¤chste Testwoche, Volumen und Verlauf.
- **Neue Optik:** modern, klar, dunkel zuerst. Tiefe neutrale FlÃ¤chen, Haarlinien statt Rahmen, ein frischer Akzent, Systemschrift, gefÃ¼llte KnÃ¶pfe fÃ¼r erledigte SÃ¤tze, Navigation mit Symbolen. Das helle Design zieht mit.

### GeÃ¤ndert
- Navigation: Heute Â· Plan Â· Stand Â· Almanach. Setup liegt oben rechts hinter dem Regler-Symbol.
- âJahr planenâ, Schritt 2: Lebensabschnitte als kompakte Zeilen, Antippen Ã¶ffnet die Bearbeitung â die Zeichen stehen damit ohne langes Scrollen darunter.
- Anpassen: âFÃ¤llt ausâ erklÃ¤rt sich in einem Satz. Das Status-Symbol im Plan sagt â1 baldâ statt nur einer Zahl und fÃ¼hrt zum Stand.
- Volumen, Verlauf und Auswertung sind aus dem Log in den Stand gewandert; das Log zeigt die Einheiten.

## [1.19.0] â 2026-11-10

### Neu
- **Fast nichts startet mehr bei null:** Hat eine Ãbung noch kein Gewicht, schÃ¤tzt die App es aus einer verwandten Ãbung (Chest Press aus Bench Press, Front Squat aus Back Squat, Kurzhantel aus Langhantel). Vorsichtig angesetzt (15 % Abschlag) und als SchÃ¤tzung markiert; die erste RÃ¼ckmeldung korrigiert.
- **Dauerlast formt das Training:** Der erste Orden eines mittleren Abschnitts lÃ¤uft normal. Ein Orden, der nach fÃ¼nf oder mehr Wochen mittlerer Last beginnt, wechselt auf gefÃ¼hrt wie bei hoher Last. Auf der Heute-Karte steht dann âDauerlastâ.

### GeÃ¤ndert
- LÃ¤uft ein Orden acht Wochen oder lÃ¤nger in hoher Last, kommt ab seiner Mitte eine gefÃ¼hrte Ãbung dazu. Der erste freie Lift des Tages bleibt immer frei.

## [1.18.0] â 2026-11-10

### Neu
- **Kompass auf der Heute-Karte:** Unter dem Ordensnamen steht, wo du im Jahr stehst â Zeichen, Kalorien-Modus, âHohe Lastâ (wenn die Woche so belastet ist) und was als NÃ¤chstes kommt (âin 3 Wo.: Testwocheâ).
- **Ãbergabe zwischen Orden:** Wechselt eine Ãbung den Wiederholungsbereich (Aufbau 8â12, dann Kraft 4â6), rechnet die App das Gewicht um, statt das alte zu Ã¼bernehmen. Vorsichtig angesetzt, mit Hinweis an der Ãbung. Hat die Stelle schon einen eigenen Stand, bleibt der (schwerer und leichter Tag derselben Ãbung stÃ¶ren sich nicht mehr).
- **Alltagslast je Woche:** PrÃ¼fungswochen mitten in einer ruhigen Phase laufen in der Form fÃ¼r hohe Last (mehr gefÃ¼hrte Ãbungen, Cluster-SÃ¤tze, Satzende nur an ErgÃ¤nzungen), die Wochen danach wieder normal.

### GeÃ¤ndert
- **Jahresbogen:** Zeichen bauen aufeinander auf (Masse â Kraft â Explosiv â Kondition â Masse); die Folge bekommt beim Planen einen kleinen Vorrang.
- Im Stier steht wieder ein Kraft-Orden, auch wenn Muskelaufbau Ziel Nr. 1 ist (das Ziel wÃ¤hlt die Zeichen, es fÃ¼llt nicht jedes mit Aufbau-Orden).
- Drei Orden in einem Zeichen: zwei Aufbau-Orden, die Umwandlung zuletzt vor der Testwoche.
- Orden kehren im Jahr seltener wieder. Mit zwei Studio-Tagen rÃ¼cken Orden ohne Studio in BÃ¤r und Stier zurÃ¼ck; auf Reisen rÃ¼cken Reise-Orden vor, und es gibt dort kein Defizit-Fenster.

## [1.17.0] â 2026-11-09

### Neu
- **Ansage-Drill** als eigenes Modul (`call`, data/modules/calls.json): Die App ruft zufÃ¤llig eine Richtung, einen Hieb oder einen Schlag, per Sprache und in groÃer Schrift, mit fester Farbe je Richtung. Du entscheidest im Moment: Aus einer geschlossenen Aufgabe wird eine offene. WÃ¤hlbar: Ton und Schrift, nur Ton oder nur Schrift. Bildschirm bleibt an, Runden haken sich nach ihrer Arbeitszeit selbst ab.
  - Varianten: Richtung (Scout), Antritt drauÃen (Skirmisher), Klinge (Scout; ohne Schwert und Stock kommen Richtungen), Schattenboxen (Pugilist), Stab (King, ruhig und genau; ohne Stock entfÃ¤llt er).
  - Stufen: Richtungen und Schattenboxen steigern sich Ã¼ber die Wochen (Schritte und Serien, dann Gegenteil-Ansagen und Konter). Klinge und Stab folgen dem Lernweg: Gerufen wird nur, was du schon gelernt hast.
  - Kurztag: halbe Runden. Leichtere Wochen: eine Runde weniger.
  - Belege: Tomporowski & Pesce (2019), Ludyga et al. (2020). Dass gerade dieses Format mehr bringt als normales Training, ist nicht direkt belegt; die App nennt es âEntscheiden unter Zeitdruckâ.

## [1.16.0] â 2026-11-09

### Neu
- **FÃ¤llt aus (Woche verdichten):** Unter â Anpassen lÃ¤sst sich eine Einheit absagen. Ihr Wichtigstes wandert auf die offenen Tage danach: erst die KernÃ¼bungen, dann was fÃ¼r die Erhaltung fehlt (4 SÃ¤tze je Muskel und Woche, Bickel et al., 2011), der Rest entfÃ¤llt. Platz schaffen die Tage Ã¼ber Supersets, dann Ã¼ber ihre Bestie, dann Ã¼ber einen Satz weniger an ErgÃ¤nzungsÃ¼bungen (nie unter die Erhaltung), zuletzt Ã¼ber ein Modul.
  - Schwere GrundÃ¼bungen nie im Superset, nie zwei Beintage direkt hintereinander.
  - Kein Tag Ã¼ber seinem Zeitlimit; beim AuslÃ¶sen lassen sich bis zu 15 Minuten mehr erlauben.
  - Bleibt nur eine Einheit: GanzkÃ¶rper aus den KernÃ¼bungen beider Tage, je zwei SÃ¤tze.
  - Die ausgefallene Einheit zeigt, was wohin gewandert ist und was entfÃ¤llt; âDoch trainierenâ nimmt es zurÃ¼ck. Sie zÃ¤hlt fÃ¼r âWoche geschafftâ als erledigt.

## [1.15.1] â 2026-11-09

### GeÃ¤ndert
- Monk lÃ¤uft 4 bis 12 Wochen statt fest 12 und passt damit auch in die Hirsch-Atempause. Die antidepressive Wirkung von Bewegung hÃ¤ngt an durchgehender AktivitÃ¤t Ã¼ber Wochen, und die lÃ¤uft im Jahresplan ohnehin das ganze Jahr.

## [1.15.0] â 2026-11-09

### GeÃ¤ndert
- **Erhaltungsdosis in jedem Orden:** Jeder Orden hÃ¤lt jetzt jeden groÃen Muskel mit mindestens 4 harten SÃ¤tzen pro Woche (Arme mindestens 2), bei vier und bei drei Trainingstagen. Wo es fehlte, kamen kompakte GrundÃ¼bungen dazu, mit dem Hinweis âErhaltung: schwer genug, 2 Wiederholungen Reserveâ:
  - Magician: Erhaltungsblock (Goblet Squat + Chin-Up, DB Romanian Deadlift).
  - Monk, Paladin, Dancer, King, Pilgrim, Acrobat, Huntsman, Pugilist, Scout, Troubadour, Herald: einzelne Ãbungen oder SÃ¤tze, meist als Superset mit dem Gegenspieler.
- **Hirsch Â· Erneuerung statt Erholung:** Der Hirsch ist jetzt eine Atempause von 4â6 Wochen ohne eigene Testwoche. Er bereitet das nÃ¤chste Zeichen vor, das direkt danach kommt und mit der Testwoche endet. Nur wenn Beweglichkeit oder Erholung dein wichtigstes Ziel ist, bleibt er ein volles Zeichen.
- Im Hirsch hÃ¤lt der Schwerpunkt-Slot dein wichtigstes Jahresziel warm (Erhalt).

## [1.14.0] â 2026-11-09

### Neu
- **SchÃ¤tzung der Maximalkraft ohne Norm:** Testest du an der Maschine (keine belastbare Norm), schÃ¤tzt die App den Bereich aus KlimmzÃ¼gen, LiegestÃ¼tzen und Standweitsprung. Die SchÃ¤tzung erscheint mit â~â und gestricheltem Balken, als Rangfolge, nicht als Perzentil.
  - Als Schwachstelle zÃ¤hlt sie nur, wenn sie klar hinten liegt (bis 25 Punkte), und dann halb so stark wie ein gemessenes Defizit.
  - Ist Kraftausdauer oder Sprungkraft schon selbst ein Defizit, zÃ¤hlt die SchÃ¤tzung nicht doppelt.
  - Die Tagesbilanz sagt nach dem Studio-Cup, dass die SchÃ¤tzung mit Zuhause- und Park-Cup folgt, und zeigt sie, sobald sie da ist.

## [1.13.0] â 2026-11-09

### Neu
- **Werkzeug in jedem Orden:** Jeder Orden arbeitet mindestens einmal pro Woche mit Stab, Schwert oder langem Stock.
  - Neue Ãbungen mit Klinge oder Stock, mit Handgelenkgewicht schwerer: **Klingen-Seitheben** (seitliche Schulter, langer Hebel), **Schwert-Hebeln** (Unterarme) und **Klingen-AuÃenrotation** (Rotatorenmanschette). Ohne Schwert im Profil kommen Kurzhantel, Band oder Wrist Curl.
  - Knight und Barbarian bekommen Klingen-Seitheben, Barbarian und Mercenary Schwert-Hebeln. Olympian endet den Sprinttag mit Langschwert-Hieben.
  - Neues Warm-up âStabâ (Stabkreise, Zepterhaltung mit Atem) fÃ¼r Smith, Herald, Skirmisher, Acrobat und Monk; neues Cool-down âStab-Zeitlupeâ fÃ¼r Pilgrim, Huntsman und Troubadour.
- **Ortsregel im Planer:** Studio-Orden (Smith, Knight, Olympian und alle mit Studio-Tagen) brauchen mindestens die HÃ¤lfte ihrer Studio-Tage im Studio. Hat deine Woche weniger Studio-Tage, oder lÃ¤uft der Abschnitt auf Reisen, schlÃ¤gt der Planer die GegenstÃ¼cke ohne Studio vor: Mercenary statt Smith, Barbarian statt Knight, Skirmisher statt Olympian. Von Hand bleibt alles wÃ¤hlbar.

## [1.12.2] â 2026-11-09

### GeÃ¤ndert
- Brustpresse und Beinpresse vergeben keine Normpunkte mehr. Die Vergleichswerte des Cooper Institute stammen von alten Universal-DVR-GerÃ¤ten; heutige Maschinen haben andere Hebel, so dass etwa 100 kg an der Brustpresse fÃ¤lschlich als P99 erschienen. Der Wert steht weiter als Orientierung da, der Bereich Maximalkraft zÃ¤hlt nur noch Kniebeuge und BankdrÃ¼cken mit Punkten. Dein eigener Verlauf bleibt der MaÃstab.
- Werte mit Orientierungsnorm sind in der Tagesbilanz als solche gekennzeichnet.

## [1.12.1] â 2026-11-09

### GeÃ¤ndert
- Testwoche klappt automatisch ein wie eine Einheit: Warm-up und Cool-down, sobald alles abgehakt ist, ein Cup, sobald jeder Test gespeichert ist. Fertiges trÃ¤gt ein â und lÃ¤sst sich jederzeit wieder aufklappen.

## [1.12.0] â 2026-11-09

### Neu
- **Tagesbilanz:** Unter jedem Testtag steht, sobald ein Wert gespeichert ist, wie du abschneidest: Wert, Punkte gegen die Altersnorm und Vergleich mit dem letzten Test.
- **Ergebnis der Testwoche:** Sind alle Cups eingetragen (oder ist die Woche vorbei), steht oben eine Zusammenfassung: Bereiche gegen die Norm als Balken, was besser wurde, stÃ¤rkster Bereich und Baustelle. Beim ErzÃ¤hler folgt der Ausgang des Turniers.
- **Orden nach Schwachstellen optimieren:** Der Knopf unter dem Ergebnis Ã¶ffnet âJahr planenâ mit den Defiziten aus der Testwoche. Ohne Jahresziel startet der Assistent mit âDefizite zuerstâ.

### GeÃ¤ndert
- Testwoche aufgerÃ¤umt: Hinweis und Turnier-Einleitung liegen hinter Symbolen (i und Feder) wie bei jedem Orden, nicht mehr als Karten Ã¼ber den Cups.
- Nach der Testwoche kein âWillkommen zurÃ¼ckâ mit â1 Satz mehr: Testwerte zÃ¤hlen als Training, die Testwoche ist die Pause.

## [1.11.0] â 2026-11-09

### Neu
- **Zeichen neu setzen:** Ãnderst du in âJahr planenâ, Schritt 2, die Lebensabschnitte, erscheint ein Knopf âZeichen neu setzenâ. Er ordnet Zeichen, Orden und Kalorien neu nach Zielen und ZeitrÃ¤umen; eigene Wahl aus dem Assistenten und alte Festlegungen kÃ¼nftiger Phasen fallen dabei weg. Wer weiterblÃ¤ttert oder Ã¼bernimmt, ohne zu tippen, bekommt die neue Zuordnung automatisch.
- **Testwoche wie eine Einheit:** Jeder Testtag hat ein Warm-up zum Abhaken mit Timer, einmal fÃ¼r den ganzen Tag (der zweite Cup am Ort braucht keins), und am Ende ein Cool-down. Die Ãbungen selbst bleiben gleich, damit die Testwerte vergleichbar bleiben.
- **Cluster-SÃ¤tze:** Smith macht Kniebeugen und Deadlift in Phasen mit hoher Alltagslast in Portionen mit 20 s Pause (Deadlift als Einzelwiederholungen). Scout macht den Hang Power Clean immer so. Gleiche Anpassung, weniger ErmÃ¼dung, schnellere Wiederholungen.

### GeÃ¤ndert
- Zeichen sitzen genauer auf den Abschnittsgrenzen: Passt eine Grenze in 8â16 Wochen, schneidet das Zeichen den Abschnitt nicht mehr an.

## [1.10.1] â 2026-11-09

### GeÃ¤ndert
- Assassin: Drop-Set am letzten Satz von Lat Pulldown, Cable Overhead Triceps Extension und Cable Chest Fly. Im Defizit sinkt das Volumen; Drop-Sets halten den Muskelreiz in kurzer Zeit.

## [1.10.0] â 2026-11-09

### Neu
- **Satzende-Techniken** fÃ¼r Orden mit KÃ¶rpergewicht, Band und Kurzhantel. Der letzte Satz ausgewÃ¤hlter Ãbungen lÃ¤uft verlÃ¤ngert, ein Zeichen am Namen zeigt es an:
  - **Myo-Reps** an IsolationsÃ¼bungen: drei AtemzÃ¼ge Pause, dann 3â5 Wiederholungen, bis zu vier Mini-SÃ¤tze.
  - **Drop-Set** an Kurzhantel-Seitheben: etwa ein Viertel leichter, sofort weiter, zweimal.
  - **Mechanischer Drop** an Push-Ups und KlimmzÃ¼gen: zum Beispiel Deficit Push-Up â Push-Up â Incline Push-Up oder Pull-Up â Chin-Up â Negativ.
  - Bei Barbarian an Band Fly, Seitheben, Pullover, Waden und Leg Curl; bei Conqueror an Deficit und Pike Push-Up; bei Mercenary nur an den EinstiegsÃ¼bungen (Kraft bleibt sauber).
  - In Entlastungswochen entfÃ¤llt das Satzende. Bei hoher Alltagslast bleibt es nur an kleinen ErgÃ¤nzungsÃ¼bungen. Power-Orden wie Skirmisher bekommen keines.
- Scout spielt beim ErzÃ¤hler in der Wildnis.

## [1.9.0] â 2026-11-09

### Neu
- **Barbarian**, ein BÃ¤r-Orden ohne Studio: Muskelaufbau mit Kurzhanteln, BÃ¤ndern, Stange und eigenem KÃ¶rper. OberkÃ¶rper und UnterkÃ¶rper im Wechsel, jeder Muskel zweimal pro Woche. Ãbungen mit tiefer Dehnung (Deficit Push-Up, Bulgarian Split Squat, DB RDL, DB Pullover, Ãberkopf-Trizeps) und je eine Isolation zum Einstieg. Unterwegs gibt es Band-Varianten. Er passt zu hoher Alltagslast und zÃ¤hlt im Stier halb.

## [1.8.0] â 2026-11-09

### Neu
- **Skirmisher**, ein Falke-Orden fÃ¼r drauÃen: SprÃ¼nge (Broad Jump, Skater, Split Jump), Sprints und Richtungswechsel, explosives Ziehen und DrÃ¼cken an Stange und Boden (Chest-to-Bar, Clap Push-Up) und ein Kettlebell-Tag (Swing, Press, Cossack Squat, Get-Up). Das braucht nur den eigenen KÃ¶rper, ein Band und eine Klimmzugstange. Wenige Wiederholungen und volle Pausen machen ihn auch fÃ¼r volle Wochen vertrÃ¤glich. Reisetauglich, mit Nordic Curls zum Schutz der hinteren Oberschenkel.
- Damit hat der Falke einen Orden fÃ¼r hohe Alltagslast und fÃ¼r den Urlaub. Im Fuchs und im Stier zÃ¤hlt Skirmisher halb.

## [1.7.1] â 2026-11-09

### GeÃ¤ndert
- Mercenary heiÃt Mercenary und ist reisetauglich: Kurzhanteln stehen zu Hause, im Studio und in jedem Hotel-Gym.

## [1.7.0] â 2026-11-09

### Neu
- **Mercenary**, ein Kraft-Orden fÃ¼r zu Hause: etwa 70 % Kurzhantel (DB Bench Press, Goblet Reverse Lunge, Staggered Stance RDL, SchulterdrÃ¼cken, Rudern) und 30 % Skill-Kraft (Archer Pull-Ups, Archer Push-Ups, Pistol Squats). Dazu ein Power-Tag mit DB Snatches und Supermen. Ohne schwere Last vom Boden passt er auch zu hoher Alltagslast. Heimat ist der Stier; im Fuchs lÃ¤uft er frÃ¼h mit, in BÃ¤r und Wolf zÃ¤hlt er halb.
- Neue Ãbungen: Archer Pull-Up, Staggered Stance DB RDL, DB Snatch, Superman, Goblet Reverse Lunge.

### GeÃ¤ndert
- Keine Entlastung in der Woche direkt vor der Testwoche eines Zeichens: Die Testwoche entlastet selbst, und eine Entlastung davor wÃ¼rde die Testwerte schÃ¶nen.
- âBauchrollerâ heiÃt wieder âBauchrollerâ.

## [1.6.0] â 2026-11-09

### GeÃ¤ndert
- **Warm-up macht nur bereit.** Jeder Tag wÃ¤rmt gezielt auf, was er trainiert: OberkÃ¶rper, UnterkÃ¶rper, SprÃ¼nge, Lauf oder Schwert. Kraft- und AufbauÃ¼bungen sind aus dem Warm-up verschwunden. Neck Curl Complex und RumpfÃ¼bungen laufen jetzt im Trainingsteil, wo sie hingehÃ¶ren. An Bestientagen gibt es ein knappes GanzkÃ¶rper-Warm-up (World's Greatest Stretch, Inchworm).
- **Cool-down dehnt, was trainiert wurde,** mit wenigen groÃen Dehnungen, die viel auf einmal erfassen, 45â60 Sekunden zum Hineinsinken: Puppy Pose und TÃ¼rrahmen nach OberkÃ¶rpertagen, Couch Stretch, Pigeon und Wall Hinge nach Beintagen.
- **Isolation zum Einstieg:** Viele Kraft- und Muskelorden beginnen mit ein bis zwei IsolationsÃ¼bungen, zum Beispiel Cable Fly vor Bench Press, Leg Extension vor Leg Press oder Leg Curl vor Front Squat. Das wÃ¤rmt vor, die GrundÃ¼bung danach braucht einen AufwÃ¤rmsatz weniger. Kraftorden wÃ¤hlen dafÃ¼r Muskeln, die der erste Lift nicht braucht.
- **Neue AusrÃ¼stung:** Black Roll und Black-Roll-Ball (Setup âº Equipment). Ohne Rolle kommt ein Ersatz im Stehen. 

## [1.5.0] â 2026-11-09

### GeÃ¤ndert
- **Kurz verdichtet statt zu streichen.** Ein Kurztag behÃ¤lt bis zu fÃ¼nf Ãbungen, paart Gegenspieler als Supersets (Brust/RÃ¼cken, Quadrizeps/Beinbeuger, Bizeps/Trizeps) und nimmt erst dann SÃ¤tze weg. Ziel sind 30 statt 35 Minuten.
- **Kurz in der Entlastungswoche:** Die Entlastung hat Vorrang. Kurz kÃ¼rzt dann nur noch auf die vier KernÃ¼bungen und ein knappes Warm-up, ohne Supersets und ohne Ausgleich an anderen Tagen.
- **Entlastung am Ordenswechsel:** Der Vorschlag alle vier Wochen rastet auf die erste Woche eines neuen Ordens ein, wenn der Wechsel hÃ¶chstens zwei Wochen daneben liegt. So unterbricht die Entlastung keinen Orden mitten im Aufbau.
- **Herald** bleibt der Orden fÃ¼r Wochen mit wenig Zeit, ohne dass du âKurzâ wÃ¤hlen musst. Er passt halb zu Stier und BÃ¤r, wird aber nie vorgeschlagen: Du wÃ¤hlst ihn bewusst.

## [1.4.6] â 2026-11-09

### GeÃ¤ndert
- Smith passt jetzt auch zu hoher Alltagslast. Im Studio lÃ¤uft dann etwa die HÃ¤lfte der KraftÃ¼bungen an Maschine oder Kabel (Leg Press, Chest Press, Lat Pulldown â¦). Die erste HauptÃ¼bung des Tages bleibt frei. Damit hat der Stier bei hoher Last zwei passende Orden.

## [1.4.5] â 2026-11-08

### GeÃ¤ndert
- King ist der Bestien-Orden, auch fÃ¼r volle Wochen:
  - Neu: Chaos C mit Bestie, ATG Split Squat und Table Row.
  - Redner und Haltung sind ein gemeinsamer Tag: Resonanzatmung, Stab, Pullover mit Deficit Push-Up, Face Pull mit Chin Tuck, lockere Grundlage.
  - Bei hoher Alltagslast lÃ¤uft Chaos B mit Seil im mittleren Puls statt Sprints.
  - Laufende King-Phasen behalten ihre Fassung bis âÃbernehmenâ.

## [1.4.4] â 2026-11-08

### GeÃ¤ndert
- FÃ¼nf Orden passen jetzt auch zu hoher Alltagslast: Pugilist, King, Dancer, Huntsman und Conqueror. Sie arbeiten mit KÃ¶rpergewicht, Runden und Bestien statt schwerer Langhantel. Solche Einheiten bei mittlerem bis hÃ¶herem Puls tun auch in vollen Wochen gut, solange die Kalorien reichen. Schwere GrundÃ¼bungen (Smith, Olympian, Scout) bleiben bei mittlerer Last.
- Damit passen bei hoher Last 14 statt 9 Orden. Wolf, Fuchs und Hirsch brauchen dort keine LÃ¼ckenfÃ¼ller mehr.

## [1.4.3] â 2026-11-08

### GeÃ¤ndert
- Assassin braucht mittlere Alltagslast. Bei hoher Last plant die App kein Defizit, und ohne Defizit verliert der Orden seinen Zweck. Er rutscht deshalb nicht mehr in Phasen mit hoher Last; von Hand geht er weiter.

## [1.4.2] â 2026-11-08

### GeÃ¤ndert
- Pilgrim passt zu hoher Alltagslast. In solchen Phasen wird der Intervalltag kÃ¼rzer (3 Ã 4 Minuten statt 4 Ã 4) und jede zweite Woche zur lockeren Grundlage. Lockere Ausdauer kostet wenig Erholung, harte Intervalle viel. Damit hat der Wolf bei hoher Last einen Orden, der das Ziel trÃ¤gt, nicht nur Assassin.

## [1.4.1] â 2026-11-08

### GeÃ¤ndert
- Paladin wechselt vom Wolf zum Hirsch: Hauptziel Beweglichkeit und Belastbarkeit (Sehnen, Gelenke), Nebenziele Kraft und Kondition. Er passt jetzt auch zu hoher Alltagslast, weil er Ã¼ber Halten und Positionen arbeitet, nicht Ã¼ber schwere SÃ¤tze. Der Hirsch braucht dort keine LÃ¼ckenfÃ¼ller mehr.

## [1.4.0] â 2026-11-08

### Neu
- Sechstes Zeichen: **Fuchs Â· Skill** (Turnen, Parkour, Kampfsport). Heimat von Acrobat, Huntsman und Pugilist; Dancer lÃ¤uft spÃ¤t mit. Saison FrÃ¼hling und Herbst, Erhaltung, reisetauglich.

### GeÃ¤ndert
- Pugilist hat Skill als Hauptziel und den Fuchs als Heimat (vorher Wolf).
- MitlÃ¤ufer eines Zeichens rÃ¼cken vor, wenn ihr Hauptziel ein Jahresziel ist: z. B. Dancer im Fuchs bei Ziel Beweglichkeit, Smith im BÃ¤r bei Ziel Kraft. Fremde Orden zieht ein Jahresziel nicht ins Zeichen.
- Falke: Acrobat und Huntsman laufen nur noch mit.

## [1.3.2] â 2026-11-08

### GeÃ¤ndert
- Bereiche: eine Spalte âim Blickâ statt zwei Punkten. Jeder Bereich zeigt âgutâ oder den Grund (âfehlt im Planâ, âfÃ¤lligâ, ânoch nie trainiertâ, âknapp im Planâ, âbald fÃ¤lligâ). Beide Messungen stehen beim Antippen.
- Status-Symbol im Plan zÃ¤hlt âbaldâ und âfehltâ wie die Liste.

## [1.3.1] â 2026-11-08

### GeÃ¤ndert
- Testwoche sieht aus wie jede andere Woche: Tage als KnÃ¶pfe oben (Tag, Ort, Cups, â wenn erledigt), der gewÃ¤hlte Tag zeigt seine Cups. VorgewÃ¤hlt ist heute, sonst der nÃ¤chste offene Testtag.
- Almanach: Orden zeigen alle Zeichen, in denen sie sinnvoll sind â voll, wo sie das Ziel tragen; blass, wo sie im Verlauf kuratiert mitlaufen (z. B. Smith: Stier voll, BÃ¤r blass; Olympian: Falke voll, Stier blass).
- Assistent Schritt 2: Jedes Zeichen sagt, warum es so geschnitten ist (wo es endet, ob es einen Abschnitt teilt) und warum es so viele Orden hat.

## [1.3.0] â 2026-11-08

### Neu
- Bereiche statt Residual-Uhren, DomÃ¤nen-Bilanz und Jahresbalance: eine Liste mit neun Bereichen in Alltagssprache (Kraft, Muskel, Spritzigkeit, Kraftausdauer, Intervalle, Grundausdauer, Beweglichkeit, Sehnen, Skill) und je zwei Punkten â Frische (wie lange der letzte Reiz her ist; frisch, bald fÃ¤llig, fÃ¤llig) und Im Plan (Wochen im nÃ¤chsten halben Jahr; Richtwert 4, sonst knapp oder fehlt). Darunter Tipps fÃ¼r fÃ¤llige Bereiche, die Abwechslungs-Regel und die Waage Spezialist â Allrounder. Schritt 3 im Assistenten heiÃt jetzt âBereicheâ.
- Mehrere Jahresziele mit PrioritÃ¤t 1â3: In Reihenfolge antippen; PrioritÃ¤t 1 zÃ¤hlt dreifach, 2 doppelt, 3 einfach bei der Wahl der Zeichen. Ohne Ziel gilt Allround oder âDefizite zuerstâ.
- Testwoche auf Tage verteilt: Studio, Zuhause und Park liegen auf deinen Trainingstagen (Studio zuerst, Park gern am Wochenende); der heutige Test-Cup ist aufgeklappt. Ab dem Wochenende davor (oder wenn die Woche geschafft ist) ist die Testwoche echt geplant und eintragbar, nicht mehr nur Vorschau.

- Schwerpunkt: ein Slot je Orden, in der Jahresgesamtschau befÃ¼llt â mit genau einem Zweck: Testdefizit, Double down (im Zeichen des wichtigsten Ziels), Erhalt (was der Plan sonst verfallen lieÃe; Hochrechnung der Uhren Ã¼ber Orden, Bestien und frÃ¼here Slots) oder SekundÃ¤rziel. Nie gegen den Orden (Interferenz bleibt ausgeschlossen), derselbe Bereich nicht zweimal in Folge. Schwerpunkt 2 entfÃ¤llt. Der Slot steht im Phasenblatt mit Zweck (nicht mehr unter âMehrâ), im Assistenten unter jedem Orden und zÃ¤hlt halb fÃ¼r âIm Planâ.
- Bestien-Budget rechnet immer mit vollen SÃ¤tzen: â1 Satz Ã¤ndert die Bestie nicht mehr.

### GeÃ¤ndert (Modelljahre geprÃ¼ft)
- Defizite werden wieder planbar: Dauerlast zÃ¤hlt nur zusammenhÃ¤ngende Wochen mittlerer Last; âhohe Lastâ heiÃt jetzt: mehr als die HÃ¤lfte der Wochen. Ein Defizit-Zeichen bleibt in einzelnen Orden mit hoher Last auf Erhaltung. Sommer ohne hohe Last zieht Zeichen, die ein Defizit tragen; Saison nach Anteil der Wochen statt nach Fenstermitte. Im Semesterjahr landet so ein Wolf mit zehn Wochen Defizit in der Sommerpause.
- Ein Zeichen ohne passenden TrÃ¤ger fÃ¼r die Alltagslast ist praktisch ausgeschlossen, auch wenn es Ziel Nr. 1 ist (Falke im Hochlast-Semester bekam vorher Acrobat und Herald statt eines Schnellkraft-Ordens).
- Abwechslung Ã¼bers Jahr: Jede frÃ¼here Verwendung eines Ordens im letzten Jahr kostet bei der Wahl (Troubadour war LÃ¼ckenfÃ¼ller in fast jedem Zeichen).
- HÃ¶chstens zwei Ãberschuss-Zeichen im Jahr.
- Bestien zÃ¤hlen in der Bilanz: ein Viertel Woche Kraftausdauer und Intervalle je Woche mit Bestie (Erhaltungsdosis).
- GPP / Wolf bevorzugt Juni bis August.
- Assistent Schritt 2: Lebensabschnitte stehen oben und fÃ¼hren, die Zeichen darunter.
- Almanach: Jeder Orden zeigt ein Tier â die Zeichen, deren Ziel er trÃ¤gt; sonst blass das Zeichen, in dem er mitlÃ¤uft (Acrobat und Huntsman im Falken, Herald im Stier).

## [1.2.0] â 2026-11-08

### GeÃ¤ndert
- Stapel nach Zeichen gruppiert: Ein Kopf je Zeichen (Tier, Stichwort, Kalorien, Zeitraum; antippen Ã¶ffnet den Assistenten bei den Orden), darunter nur noch die Orden. Zeichenname und Kalorien stehen nicht mehr an jedem Orden, das Lastsymbol fÃ¤llt weg (die Last zeigt das Jahresbild).
- Testwoche im Stapel nur noch als Symbol am Orden davor â antippen zeigt die Cups. Die eigene Testwochen-Karte entfÃ¤llt; im Jahresbild bleibt der Streifen, weil er dort die Zeit zeigt.
- Weit Voraus klappt ein: Der Stapel zeigt bis zum Ende des Ã¼bernÃ¤chsten Zeichens, der Rest liegt hinter âSpÃ¤ter Â· n Ordenâ; das ganze Jahr zeigt das Jahresbild.
- Status âempfohlenâ/âgewÃ¤hltâ an kÃ¼nftigen Orden entfÃ¤llt; nur âlÃ¤uftâ bleibt.
- Almanach: keine vorgesehene Dauer mehr (das Zeichen bestimmt, wie lange ein Orden lÃ¤uft) â auÃer bei fester LÃ¤nge (âfest 12 Wochenâ, Monk). Alltagslast und âunterwegsâ als Symbole, dazu das Zeichen, dessen Ziel der Orden trÃ¤gt. Der Einleitungssatz entfÃ¤llt.

### Entfernt
- Warnung âkÃ¼rzer, als der Orden gedacht istâ: Orden laufen flexibel, die LÃ¤nge regelt das Zeichen.

## [1.1.0] â 2026-11-08

### GeÃ¤ndert
- Klammern heiÃen in der App jetzt âZeichenâ, mit Tieren als Namen und eigenen Symbolen: BÃ¤r (Muskelzuwachs), Stier (Kraft), Falke (Athletik), Wolf (Allround und Kondition), Hirsch (Regeneration). Hinter dem Tier steht Ã¼berall ein Stichwort â BÃ¤r Â· Masse, Stier Â· Kraft, Falke Â· Explosiv, Wolf Â· Kondition, Hirsch Â· Erholung â, weil die Tiere allein weniger verraten als die Ordensnamen. Die Logik bleibt gleich; Hinweise und Assistent sprechen von Zeichen (âim Zeichen des BÃ¤renâ).
- Jahresbild auf dem Handy: feste Breite je Woche statt gestaucht aufs Display, waagerecht scrollbar, springt beim Ãffnen auf heute; eine Monatsleiste oben und ein weicher Rand zeigen, dass es weitergeht. Namen von Abschnitten, Zeichen und Orden sind dadurch lesbar.
- Wo âZeichenâ bisher kleine Warn- und Statussymbole meinte, heiÃen diese in der Anleitung jetzt âSymboleâ.

## [1.0.0] â 2026-11-08

### Neu
- Klammern: FÃ¼nf Ã¼bergeordnete Ziel-Klammern â Muskelzuwachs, Kraft, Athletik, GPP / Allround, Regeneration (Arbeitsnamen, kuratiert in `data/modules/klammern.json`) â halten ein Ziel Ã¼ber 8â16 Wochen und enden mit der Testwoche. Darin laufen ein bis drei Orden: bis 8 Wochen einer, bis 12 zwei, darÃ¼ber drei. Die Klammer bindet das Ziel, die Orden bringen die Variation (gleitender Fokus statt Ordenshopping).
- Klammern rasten an den Grenzen der Lebensabschnitte ein, mit ein bis zwei Wochen Spielraum; sie dÃ¼rfen Abschnitte Ã¼berspannen, ein langer Abschnitt trÃ¤gt zwei. Laufende Klammern bleiben beim Neuplanen ganz.
- Ordenswahl in der Klammer nach Zielbindung (trÃ¤gt der Orden das Ziel â Zeit-Orden unter 35 Minuten nur teilweise), Variation (nicht zweimal derselbe) und Verlauf (Aufbau frÃ¼h, Umwandlung und Zuspitzung spÃ¤t). Hausorden: Wer im Assistenten Orden markiert, bekommt nur aus diesen VorschlÃ¤ge; der Almanach zeigt weiter alle.
- Kalorien je Klammer mit fester Rangfolge: Last zuerst (kein Defizit bei hoher Last; mittlere Last wird nach acht Wochen ohne ruhigen Abschnitt zur Dauerlast und zÃ¤hlt wie hohe), dann Kalender (Winter Ãberschuss fÃ¼r Aufbau, Sommer Defizit-Fenster), dann Reise (Erhaltung, kohlenhydratbetont, Athletik passt), zuletzt der Grundmodus der Klammer.
- Jahres-Assistent âJahr planenâ in vier Schritten: Ziel â Klammern â Schwachstellen â Orden. Jeder Schritt zeigt den Vorschlag und lÃ¤sst ihn Ã¼berschreiben. Was von Hand gewÃ¤hlt wird (Orden, Kalorien, Klammer-Art), wird gepinnt und bleibt beim nÃ¤chsten Planen stehen.
- Jahresbild im Plan: drei Ebenen â Lebensabschnitte mit Last, Klammern mit Kalorien, Orden mit Warnzeichen â und der Strich fÃ¼r heute. Antippen Ã¶ffnet Orden, Klammer oder Testwoche.
- Zeichen statt SÃ¤tze: Hinweise, unpassende Orden, Zielbindung (â â â), Kalorien (â = â) und Pins erscheinen als Symbole mit Tooltip; der Text steht im Phasenblatt.
- Athletik-Klammer: Huntsman trÃ¤gt den Verlauf frÃ¼h und spÃ¤t mit, damit der dritte Orden nicht auf einen Kraft-Orden ausweicht. Scout bleibt Orden â in der Athletik-Klammer ist er neben Olympian der zweite TrÃ¤ger der Leitachse.
- DomÃ¤nen-Bilanz: neue Zeile âSehnenâ (ohne Pflicht, wie Masse), gezÃ¤hlt nach dem Anteil an HalteÃ¼bungen eines Ordens.

### GeÃ¤ndert
- Plan-Tab entschlackt: âJahr planenâ ersetzt âKÃ¼nftige Phasen neu vorschlagenâ, âJahr fÃ¼llenâ, â+ Mesozyklus anhÃ¤ngenâ und âBlockfolge vorschlagenâ â ein Generator statt vier. Lebensabschnitte, Richtung und Testwochen stehen im Assistenten, der Jahresblick (Uhren, Bilanz, Balance) in Schritt 3; im Plan bleibt ein Status-Zeichen.
- âDeine Wocheâ ist nach Setup umgezogen.
- Der Stapel ist kompakt: eine Zeile je Phase mit Klammer, Orden, Wochen und Stift.
- Phasenblatt: Orden zuerst, mit Zielbindung je Kandidat; Name, Alltagslast, Zeitraum, Wochenplan und Schwerpunkte unter âMehrâ. Teilen und Verbinden innerhalb einer Klammer lassen die Klammer stehen.
- Entlastungswoche: Der Rhythmus (ab Woche 5 alle vier Wochen) zÃ¤hlt Ã¼ber die ganze Klammer, nicht Ã¼ber den einzelnen Orden â kurze Orden bekamen vorher nie eine Rhythmus-Entlastung.
- Abwechslungs-Regel der Bilanz: Eine Klammer zÃ¤hlt als eine Phase.

### Behoben
- Testwochen-Regel: Lebensabschnitte zeigten ohne gesetzten Wert âkeineâ, âJahr fÃ¼llenâ plante aber nach jeder Phase. Jetzt gilt Ã¼berall derselbe Standard (nach jeder Klammer).

### Entfernt
- Mesozyklus-Wizard (Formen 4+4 bis 5+5+5, Akzent-Modus), Coach âJahr fÃ¼llenâ und der Blockfolge-Dialog. Bestehende Mesozyklen laufen unverÃ¤ndert weiter.

## [0.99.4] â 2026-11-07

### Neu
- Coach-Jahres-FÃ¼llung: âJahr fÃ¼llenâ fÃ¼llt alles hinter der laufenden Phase in einem Zug mit Mesozyklen â das Ziel sagen, die Marken in den Lebensabschnitten setzen, ein Klick, der Rahmen steht. Die Form jedes Mesozyklus folgt der Alltagslast der Abschnitte (hohe Last: 6+4, ruhige: das Triple), die Orden folgen der Empfehlung als Kette â mit Jahresziel, roten Uhren und Bilanz â, und ein Rest von unter neun Wochen verlÃ¤ngert den letzten Teil statt ein Loch zu lassen.
- Die Testwochen folgen der eingestellten Regel (nach jedem Mesozyklus, zweimal im Jahr, keine), und jeder Teil bekommt einen Kalorien-Vorschlag aus der bestehenden Empfehlung (Aufbau: Ãberschuss, niedrige Last: Defizit-Fenster, hohe Last: Erhaltung).
- Vergangenes und die laufende Phase bleiben unberÃ¼hrt; die Meso-Id eines laufenden Blocks lÃ¶st sich, wenn seine zukÃ¼nftigen Partner ersetzt werden (gleiche Grammatik wie Teilen und Verbinden). Alles ist Vorschlag: Jede Phase lÃ¤sst sich danach Ã¤ndern wie immer. Ohne Abschnitte fÃ¼llt der Coach 52 Wochen Standardform.

## [0.99.3] â 2026-11-07

### Behoben
- Herald-Regel gilt jetzt auch fÃ¼rs Jahresziel: Zeit-Orden unter 35 Minuten zÃ¤hlten beim Ziel âKraftâ oder âMuskelaufbauâ voll wie jeder andere (primary strength plus secondary hypertrophy) â die Volumen-Grenze steckte nur im Akzent-Modus. Ihr Zielanteil zÃ¤hlt jetzt halbiert (gedimmt wie ein Nebenziel), mit BegrÃ¼ndung in der Empfehlung; Testwochen bleiben neutral. Der 25-Minuten-Herald rutscht damit hinter die TrÃ¤ger (Smith, Troubadour) statt auf Platz drei zu landen â wÃ¤hlbar bleibt er, fÃ¼r Jahre mit wenig Zeit ist er die richtige Wahl.

## [0.99.2] â 2026-11-07

### Neu
- Neuer Orden Scout (jetzt 19 Orden): ReaktivitÃ¤t und Drehgeschwindigkeit â Reaktion auf Ansage (Richtung rufen, sofort hinein), Seilsprints, Schwert-Intervalle mit Drehhau-Serien und ein Krafttag mit Hang Power Cleans, Back Squat und Nordic Curls. Vier kurze Einheiten, jeder Reiz frisch und mit voller QualitÃ¤t: ReaktivitÃ¤t klingt ohne frischen Nervenzustand am schnellsten ab. Olympian behÃ¤lt Beschleunigung und Sprints, der Scout dreht und antwortet. Neue Ãbungen im Katalog: Hang Power Clean, Seilsprints, Skater Jumps, Reaktion auf Ansage. Nach Olympian fÃ¼hrt der Weg jetzt auch zum Scout.

## [0.99.1] â 2026-11-07

### GeÃ¤ndert
- Feilen an Usability und Einfachheit: Der Plan-Tab gehÃ¶rt wieder dem Jahr. Die Blockfolge steht jetzt direkt unter Woche und Lebensabschnitten; die drei Analyse-Karten (Residual-Uhren, DomÃ¤nen-Bilanz, Jahresbalance) sind zu einem zusammengeklappten âJahresblickâ am Tab-Ende geworden, mit einer Statuszeile (â2 Uhren rot Â· LÃ¼cken: â¦â oder âalles im Lotâ). Die Mechanik lÃ¤uft im Hintergrund unverÃ¤ndert weiter: Uhren, Bilanz und Lenkung flieÃen weiter in alle VorschlÃ¤ge ein.
- Die beiden Warn-Tafeln Ã¼ber der Blockfolge (Uhren Ã¼ber Budget, Bilanz-LÃ¼cken) sind entfallen â dieselbe Information steht komprimiert in der Jahresblick-Zeile, und die VorschlÃ¤ge begrÃ¼nden sich ohnehin am Kandidaten.
- DomÃ¤nen-Bilanz kompakt: Statt der vollen Matrix steht die Tabelle Bereich Ã Halbjahr; LÃ¼cken und Abwechslungs-VerstÃ¶Ãe als eine Zeile. Die ZÃ¤hlregeln (Hauptziel voll, Nebenziel halb) stehen nur noch in der Anleitung.
- Anleitung stark gekÃ¼rzt: Residual-Uhren, DomÃ¤nen-Bilanz, Lenkung und Kalorien von je drei bis vier AbsÃ¤tzen auf je zwei kurze Punkte; Mesozyklen- und Plan-AbsÃ¤tze entsprechend gestrafft. Kernaussagen unverÃ¤ndert, Formulierungen auf das Wesentliche.

## [0.99.0] â 2026-11-07

### Neu
- Akzent-Modus: â+ Mesozyklus anhÃ¤ngenâ kann eine Ziel-DomÃ¤ne festhalten (âAkzent haltenâ). Jeder Teil des Mesozyklus trÃ¤gt sie als Hauptziel, und die Orden rotieren zwischen denen, die sie trainieren â etwa Slayer und Knight fÃ¼r Muskelaufbau, Smith und Troubadour fÃ¼r Kraft. Zeitoptimierte Orden bleiben drauÃen, sie tragen die Dosis eines Akzents nicht. Die Abwechslungs-Regel der Bilanz weist die Folge bewusst als Warnung hin; Teilen oder Verbinden lÃ¶st den Akzent mit dem Mesozyklus auf.
- Kalorien-Layer: Jeder Mesozyklus-Teil kann einen Kalorien-Modus tragen â Defizit, Erhaltung oder Ãberschuss. Die App schÃ¤tzt den Burn des Ordens nach seinen Ãbungen (Bestien zÃ¤hlen am meisten, Intervalle und Timer liegen dahinter, reine KraftsÃ¤tze wenig) und warnt bei Kombinationen, die nicht tragen: Defizit auf einem Orden fÃ¼r Ãberschuss, Defizit auf hohem Burn bei hoher Alltagslast, Defizit auf einem Aufbau-Akzent. Die Warnung steht an der Phase und im Plan-Stapel (amberfarben) â nichts wird gesperrt. Bei hoher Alltagslast sinkt die Burn-SchÃ¤tzung, weil ohnehin etwa die HÃ¤lfte der KraftÃ¼bungen gefÃ¼hrt lÃ¤uft.
- Kalorien-Empfehlung: Bei niedriger Alltagslast und einem Orden, der vertrÃ¤gt, schlÃ¤gt die App das Defizit vor â Defizit-Fenster gehÃ¶ren in niedriglastige Phasen. Bei Aufbau-Akzenten empfiehlt sie Ãberschuss, bei hoher Alltagslast Erhaltung. Wie immer: Vorschlag, du entscheidest.
- Alltags-Anbindung: Beim Anlegen eines Mesozyklus lesen die Teile die Alltagslast aus deinen Lebensabschnitten (statt pauschal mittel), und die Form-Empfehlung folgt dem Zeitraum dahinter â hohe Last rÃ¤t zu kÃ¼rzeren Teilen (6+4) und kÃ¼rzeren Ordnern, niedrige Last zum Triple mit zeithungrigeren Orden. Die OrdensvorschlÃ¤ge ziehen bei hoher Last kÃ¼rzere Orden vor, bei niedriger zeithungrige. LÃ¼cken der Bilanz und rote Uhren haben weiter Vorrang vor der Last-Empfehlung.
- Neue Hilfe-Abschnitte âKalorienâ und NachtrÃ¤ge zu Mesozyklen (Akzent-Modus, Alltagslast); Einsteiger sehen Kalorien-Modus und Akzent nicht.

## [0.98.0] â 2026-11-07

### Neu
- Lenkung: Rote Residual-Uhren flieÃen jetzt in die VorschlÃ¤ge ein â als Empfehlung, nie als Einplanung. Die Eskalationsleiter hat drei Stufen: Blockfolge und Meso-Wizard ziehen Orden vor, deren Bereiche die roten Uhren halten (âhÃ¤lt rote Uhren: â¦â steht als BegrÃ¼ndung am Kandidaten); Schwerpunkt 2 priorisiert die rote DomÃ¤ne als Vertiefung, wenn sie ein Slot-Modul hat und der Orden sie nicht selbst trainiert; als letzte Stufe empfiehlt die Uhr-Karte eine Gelegenheit aus dem Bestand, etwa eine Bestie mit Sprintanteil. Uhren ohne Slot-Modul (Kraft, Sehnen) und stÃ¶rende Bereiche (Ausdauer neben Muskelaufbau) bleiben dem Orden Ã¼berlassen.
- â+ Mesozyklus anhÃ¤ngenâ empfiehlt eine Form: Bei LÃ¼cken der DomÃ¤nen-Bilanz oder mehreren roten Uhren rÃ¤t die App zu 5+5+5 â drei Orden decken mehr Bereiche ab â, sonst zur Standardform 6+6. Die Empfehlung begrÃ¼ndet sich selbst, die Form bleibt frei wÃ¤hlbar.
- Die Auswertung der Testwoche fasst am Ende des Mesozyklus zusammen, welche Uhren rot sind und welche Bereiche im Halbjahr unterversorgt sind â gleiche Anlaufstelle wie âFÃ¼r den Mesozyklus Ã¼bernehmenâ, jetzt residual- und bilanzgefÃ¼hrt.
- Wie Uhren und Bilanz bleibt die Lenkung Bewertung: Nichts wird gesperrt, nichts automatisch eingeplant. Die Uhr zeigt, der Wizard schlÃ¤gt vor, du entscheidest.

## [0.97.0] â 2026-11-07

### Neu
- DomÃ¤nen-Bilanz im Plan: Eine Matrix Bereich Ã Mesozyklus zeigt effektive Wochen â das Hauptziel eines Ordens zÃ¤hlt voll, jedes Nebenziel halb, Kondition zÃ¤hlt fÃ¼r Kraftausdauer und Anaerob. Einzelne Phasen ohne Mesozyklus stehen als eigene Spalte, rechts die Summen je Halbjahr. Masse lÃ¤uft als eigene Zeile Ã¼ber die Kraft mit; Fett verlieren und Wohlbefinden bleiben Wunschziele ohne Pflicht.
- Allround-Regel: Jeder Bereich, den die Testwoche misst, braucht mindestens 4 effektive Wochen je Halbjahr (4 von 26). GeprÃ¼ft wird ein Halbjahr erst, wenn mindestens die HÃ¤lfte geplant ist. Eine LÃ¼cke steht als Hinweis unter dem Jahresband und in der Karte â die Bilanz warnt, bevor die Testwoche enttÃ¤uscht.
- Abwechslungs-Regel: Kein Hauptziel in mehr als zwei Phasen in Folge; drei gleiche Hauptziele hintereinander sind ein Hinweis. Harlequin bleibt der Joker und unterbricht jede Reihe.
- Wie die Uhren ist die Bilanz Bewertung, kein Planer: Nichts wird gesperrt oder eingeplant. VorschlÃ¤ge fÃ¼r den nÃ¤chsten Mesozyklus, die unterversorgte Bereiche vorziehen, sind ein spÃ¤terer Schritt.

## [0.96.0] â 2026-11-07

### Neu
- Residual-Uhren im Plan: Jeder Bereich bekommt eine Uhr, die zÃ¤hlt, wie viele Tage seit seinem letzten wirksamen Reiz vergangen sind â abgeleitet aus den erledigten Einheiten, ohne neue Eingaben. Die Budgets sind die Haltefenster: Sprungkraft & Schnelligkeit 7 Tage, Kraftausdauer und Anaerob 14, Ausdauer, Beweglichkeit und Sehnen 21, Kraft & Masse 30. Ãber dem Jahresstapel steht eine Warnung, wenn Uhren Ã¼ber Budget sind.
- Halten ist nicht Besserwerden: Die Budgets garantieren nur, dass ein Bereich nicht verfÃ¤llt. Besser wird ein Bereich durch Akzente â Orden mit dem Ziel, Mesozyklus-Teile, Schwerpunkte â, gemessen in der Testwoche. Rote Uhren sperren nichts und planen nichts: Sie sind die Lenkhilfe fÃ¼r die nÃ¤chste Wahl.
- Zuordnung ohne neue Eingaben: Bestien zÃ¤hlen fÃ¼r Kraftausdauer und Anaerob (ihre Sprint- und Sprunganteile fÃ¼r Sprungkraft), Kontrast-Explosivteile fÃ¼r Sprungkraft, Kraft-SÃ¤tze fÃ¼r Kraft (Masse lÃ¤uft mit), HalteÃ¼bungen fÃ¼r Sehnen & Bindegewebe, Lauf- und RuderblÃ¶cke fÃ¼r Ausdauer, Intervalle fÃ¼r Anaerob, Schwerpunkt-Module fÃ¼r die Uhr ihres Bereichs, Flows fÃ¼r Beweglichkeit. Warm-up und Cool-down zÃ¤hlen nicht, die freie Jagd zÃ¤hlt wie jede Bestie.
- Einsteiger sehen die Uhren nicht â wie die Jahresbalance sind sie ein Werkzeug fÃ¼r Fortgeschrittene.

## [0.95.0] â 2026-11-07

### GeÃ¤ndert
- Mesozyklen als Formen: â+ Mesozyklus anhÃ¤ngenâ legt nicht mehr starr zwei HÃ¤lften Ã  sechs Wochen an, sondern bietet zwei Teile (4+4, 5+5, 6+4, 4+6, 6+5, 6+6) oder drei Teile (5+5+5) zur Wahl â der Mesozyklus passt so in die LÃ¼cke des Jahres, etwa 5+5+5 plus Testwoche in ein 16-Wochen-Fenster. Die Testwoche steht hinter dem letzten Teil. Bestehende 6+6-Mesozyklen aus 0.94 bleiben unverÃ¤ndert.
- Die Teile bilden eine Kette: Jeder Teil folgt aus den Successors des vorherigen, die Blockfolge und die Ordenswahl im Plan binden Teil fÃ¼r Teil. Die Auswertung der Testwoche schlÃ¤gt die Schwerpunkte fÃ¼r alle Teile gleichzeitig vor (âFÃ¼r den Mesozyklus Ã¼bernehmenâ). Wer eine Phase teilt oder zwei verbindet, lÃ¶st den Mesozyklus weiterhin komplett auf.
- Monk bleibt ein ganzer Block: ZwÃ¶lf feste Wochen Wohlbefinden lassen sich nicht als Akzent verkÃ¼rzen, die VorschlÃ¤ge lassen Monk aus den Mesozyklus-Teilen heraus. Ordensreihen mit Spiel (etwa Slayer, 10â15) bleiben bewusste Akzente. Manuell wÃ¤hlbar bleibt alles.
- Warnhinweis am letzten Mesozyklus-Teil: Sprungkraft und Schnelligkeit klingen ohne Reiz in wenigen Wochen ab â im letzten Teil vor der Testwoche messen sie sich nicht mehr im Vollbesitz. Die App warnt, sperrt aber nicht.
- Slayer â Smith ist neu eine empfohlene Nachfolge: Masse oben, dann Kraft an der Langhantel.

## [0.94.0] â 2026-11-06

### Neu
- Mesozyklen: â+ Mesozyklus anhÃ¤ngenâ legt zwei kurze Phasen von je sechs Wochen an, die zusammengehÃ¶ren, plus eine Testwoche am Ende (12+1). Kein Messen dazwischen â die Testwoche ist die Klammer, die den Mesozyklus abschlieÃt. Wer die Ãbungen schon sitzt hat, profitiert ab Woche 1; die sechs Wochen sind dann ein bewusster Akzent, kein VerstoÃ gegen die OrdenslÃ¤nge (die App straft sie im Paar nicht ab, alleinstehend bleibt die Empfehlung bestehen).
- Die zweite HÃ¤lfte folgt aus den Successors der ersten â Orden, die gut aufeinander folgen, mit naheliegenden oder Ã¼berlappenden Zielen. Die Wahl ist im Plan auf diese Nachfolger beschrÃ¤nkt, und die Blockfolge plant Mesozyklen paareweise. Slayer â Olympian ist neu eine empfohlene Nachfolge: Masse oben, dann Sprungkraft und Schnelligkeit.
- Die Auswertung der Testwoche schlÃ¤gt die Schwerpunkte fÃ¼r beide HÃ¤lften gleichzeitig vor (âFÃ¼r die nÃ¤chsten 12 Wochen Ã¼bernehmenâ) und schreibt sie in beide BlÃ¶cke â die zweite HÃ¤lfte rechnet mit denselben Testwerten. Einzelne Phasen bleiben erlaubt und funktionieren alleinstehend; wer eine Phase teilt oder zwei verbindet, lÃ¶st das Paar auf.

## [0.93.0] â 2026-11-06

### GeÃ¤ndert
- Jede Phase hat jetzt zwei Schwerpunkte statt eines. Schwerpunkt 1 heilt die Schwachstelle aus der letzten Testwoche (bisher: der Schwerpunkt-Slot), Schwerpunkt 2 vertieft das SekundÃ¤rziel des Ordens â beim Allrounder stattdessen das zweite Defizit aus der Testwoche, wenn es eines zeigt. Beide zusammen dÃ¼rfen hÃ¶chstens ein Viertel der geschÃ¤tzten Wochenzeit; bei Ãberschreitung kÃ¼rzt zuerst Schwerpunkt 2 seine Tagesverteilung. Nie zwei Slots am selben Tag, nie zwei auf derselben Achse der Jahresbalance: Ein Bereich, der jeden Trainingstag braucht (Beweglichkeit), lÃ¤sst dem zweiten keinen Raum â das zweite Defizit lÃ¤uft dann Ã¼ber die Blockfolge.
- Spezialisten heilen jetzt mit. Bisher bekamen sie gar keinen Slot (âdie volle Zeit dem Orden"), jetzt nehmen sie am Schwachstellen-Slot genauso teil; die Allrounder/Spezialist-Wahl steuert nur noch Schwerpunkt 2 â beim Spezialisten bleibt er fest auf der Vertiefung des Ordensziels.
- Die Auswertung der Testwoche zeigt beide Schwerpunkte der nÃ¤chsten Phase mit BegrÃ¼ndung und hat einen Knopf âFÃ¼r die nÃ¤chste Phase Ã¼bernehmen", der die VorschlÃ¤ge als feste Wahl in den nÃ¤chsten Block schreibt. Defizite stehen jetzt auch fÃ¼r Spezialisten da.

## [0.92.0] â 2026-11-06

### GeÃ¤ndert
- LÃ¼ckenregel gedeckelt: Leichte Ãbungen mit groÃen GewichtssprÃ¼ngen â Face Pulls, Laterale Raises â liefen bisher bis zu 20 Wiederholungen hoch, bevor das nÃ¤chste Gewicht kam, und landeten danach wieder bei zehn. Zwanzig Wiederholungen sind Kraftausdauerarbeit auÃerhalb des wirksamen Bereichs; die AufwÃ¤rtsphase endet jetzt bei 15. Die Landung nach dem Sprung bleibt der Epley-SchÃ¤tzung Ã¼berlassen und liegt weiter um zehn.

### Entfernt
- Initiate zieht ein: Der ehrliche Wiedereinstieg war ein Orden ohne eigene DomÃ¤ne â Allgemeinvorbereitung, Erhalt und sanfter Einstieg tragen Troubadour und Harlequin bereits, und als Neuorientierung nach einer langen Phase und der Testwoche taugt jeder andere Orden. Laufende Initiate-Phasen laufen mit ihrem eingefrorenen Inhalt zu Ende und wandern danach auf Troubadour.

## [0.91.0] â 2026-11-06

### Behoben
- Kurztag kÃ¼rzt gleichmÃ¤Ãig: Bisher wurden die leichten Ãbungen zuerst auf einen Satz plattgedrÃ¼ckt, bevor die schweren GrundÃ¼bungen dran waren. Jetzt rotiert die KÃ¼rzung Ã¼ber alle Ãbungen des Tages, auch ein Satz einer schweren KernÃ¼bung darf fallen. Supersets und Kontrastpaare werden nur noch im Ganzen gekÃ¼rzt: Beide Teile behalten immer dieselbe Satzanzahl, ungleiche StÃ¤nde werden vorher angeglichen â ein Superset mit einem Satz im ersten und zwei im zweiten Teil ist kein durchfÃ¼hrbares Superset.

### Entfernt
- Zwei Orden ziehen ein: Soldier (Entlasten, testen, Schwachstellen trainieren) und Gladiator (Physis mit Weste und Konditionsintervallen). Soldier spielte eine Rolle, die die ganze App spielt â Schwachstellen ausgleichen ist die Aufgabe der Testwoche mit dem Schwerpunkt-Slot, nicht eines eigenen Ordens; sechs bis acht Wochen Allgemeinvorbereitung tragen zudem nichts, was nicht Troubadour und Harlequin schon tragen. Gladiator wiederholte Slayers Aufbau mit anderem Namen und anderen GerÃ¤ten. Laufende Phasen laufen mit ihrem eingefrorenen Inhalt zu Ende (Soldier â Troubadour, Gladiator â Slayer).
- Mit Soldier entfÃ¤llt der Blocktyp âmenuâ (Schwerpunkt-Wahl am Tag) aus App, DatenprÃ¼fung und ErzÃ¤hler.

### GeÃ¤ndert
- Slayer trÃ¤gt Gladiators Erbe: zehn bis fÃ¼nfzehn Wochen, und lÃ¤uft eine KÃ¶rpergewichts-Ãbung aus (etwa 20+ saubere LiegestÃ¼tze in der Tiefe), wechselt sie zur Gewichtsweste und progressiert mit ihr weiter â Weste, GÃ¼rtel oder Rucksack mit Scheiben, je nachdem, was das Profil hergibt.
- Nachfolger neu verteilt: Assassin â Slayer, Troubadour; Knight â Paladin, Smith, Troubadour, Slayer; Olympian â Smith, Huntsman, Troubadour; Smith â Knight, Olympian, Troubadour; Slayer â Conqueror, Troubadour.

## [0.90.0] â 2026-11-03

### Neu
- Zwei neue Orden: Paladin (âAegis") und Dancer (âTÃ¤nzerin"). Ein Orden zieht erst ein, wenn eine Testwoche zeigt, dass er eine Schwachstelle schlieÃt â beide stehen damit zur Auswahl.
- Paladin: Belastbarkeit fÃ¼r Knie, HÃ¼fte, Schulter und Nacken neben Schwert und Schreibtisch. Montag Knie und HÃ¼fte (ATG Split Squat, Sissy Squat, Nordic Negative, Tibialis, Copenhagen, RÃ¼ckwÃ¤rtsgehen), Dienstag Schulter und Ellbogen (DB Pullover, Deficit Push-Up, Face Pull, AuÃenrotation, Unterarme, Dead Hang), Donnerstag Schwert und Sehnen (Einzelmesser, dazu Wall Sit, Spanish Squat, Halt in der Dehnung, KB Halo â mit Bestie), Freitag RÃ¼cken (KB Rumpfbeuge & Aufrichten, Jefferson-Curl-Leiter, Suitcase Side Bend, Suitcase Carry, KB Windmill, Plage).
- Dancer: Belastbare Endpositionen fÃ¼r die Schwertformen. Montag HÃ¼fte (KB Cossack Squat, Pancake mit Last, Jefferson-Curl-Leiter, HÃ¼ftbeuger-Halt, Spagat-Ãbergang), Dienstag Schulter und BrustwirbelsÃ¤ule (DB Pullover, Deficit Push-Up, BrÃ¼cken-Leiter, German Hang, KB Windmill, KB Halo), Donnerstag Stab und Flow (Stab-Lernweg, Mobility-Nachlauf, Bestie â ohne Stock ein Tai-Chi-Flow), Freitag Beine in der Dehnung (ATG, Sissy, Bodyweight Leg Extension, Nordic Negative, Plage).
- KB Windmill in beiden Orden (3Ã6/Seite): Der Rumpf trÃ¤gt die Last schrÃ¤g Ã¼ber dem Kopf â dasselbe Muster, das die Schwertform stabil hÃ¤lt, wenn die Klinge oben kreist.
- Zwei Verlaufstests im Durendal-Cup: Dead Hang und Wall Sit, je zwei Versuche, der bessere zÃ¤hlt. Sekunden statt Selbst-Rating â die Bestie wird messbar, ob der Griff oder die HÃ¼fte zuerst aufgibt.
- Neue ErzÃ¤hlszenen: der Paladin kÃ¤mpft auf der Wehr (Mauerbrecher, Meisterin der Sturmleitern, RostkÃ¶nig), die TÃ¤nzerin im Tanzsaal des abgebrannten Opernhauses (Choreografin, Spiegelmann, Taktgeberin).

### GeÃ¤ndert
- Nachfolger-Netz: Paladin schlieÃt nach Knight und Monk, Dancer nach Initiate, Alchemist und Acrobat.
- 15 neue Ãbungen (u. a. KB Windmill, Spanish Squat, KB Rumpfbeuge & Aufrichten, Suitcase Side Bend, German Hang, Pancake mit Last) und drei Muskel-Zuordnungen in `muscles.json`.

## [0.89.0] â 2026-11-03

### Neu
- Drei Waffenstile: Das Schwert-Modul bekommt Gesellschaft. Das Langschwert ist ein eigener Lernweg ab null (nicht abgekÃ¼rzt aus dem Messer): Grundhiebe je FÃ¼hrungsseite (rechts vor, links vor), dann die Meisterhiebe Krumphau und Schielhau, der Zorn-Ort â der Hieb, der in den Langort-Stich Ã¼bergeht â und als Formstufe der Lange Tanz. Slayer und Conqueror fechten kÃ¼nftig Langschwert.
- Stab-Modul: Haltung & Atem, Hiebe in Zeitlupe (an den Langschwertformen orientiert, mit dem Atem getaktet), Zeptertanz. Der Alchemist Ã¼bt auf dem Stabtanz-Tag den Lernweg â die gefÃ¼hrte Stabmeditation bleibt im Atem-Tag â, der King trÃ¤gt die Zeptermeditation im Redner-Tag als Stab-Lernweg. Ohne Stock greift der Ersatz: beim Alchemist ein Tai-Chi-Flow, beim King das offene Gewahrsein.
- Klinge & Faust: Neue Messer-Stufe nach den Kombiformen, vor dem Drehhau. Der Block (Oberblock), der steigende Wechselhau (HandflÃ¤che oben, Klinge am KÃ¶rper entlang â der historische Wechselhau, hier frÃ¼her einsortiert) und seine Kombination (Steigen â Kopfwechsel â Zornhau) kommen aus der freien Form zurÃ¼ck in den Kanon; dazu die Off-Hand: Kreuzblock, DoppelstoÃ, Hieb mit FauststoÃ â nach LeckÃ¼chner, wo die linke Hand das Ringen vorbereitet. Der Drehhau liegt jetzt hinter dem Klinge-&-Faust-Gate.
- Stich-Check objektiviert: Der Stiche-Skill wird Ã¼ber eine zÃ¤hlbare Ringstich-Serie geprÃ¼ft â 15 gÃ¼ltige am StÃ¼ck, der erste ungÃ¼ltige beendet den Versuch, zwei Versuche, der bessere zÃ¤hlt â statt Ã¼ber ein Selbst-Rating. Eine Serie ist ein Messinstrument; âfÃ¼hlt sich sauber an" ist keins.

### GeÃ¤ndert
- Die Lernweg-Logik (Stufen, Echos, freies Ãben, ZeitschÃ¤tzung, Kurztag) gilt einheitlich fÃ¼r alle drei Waffen; die Ordens-Anzeigen nennen Messer, Langschwert und Stab beim Namen.

## [0.88.0] â 2026-11-03

### Entfernt
- Der Herzrate-Pilot (Web Bluetooth) ist wieder drauÃen. Der Test hat sein Ergebnis geliefert: Die Gear Sport bewirbt den Standard-Heart-Rate-Service nicht, Chrome zeigt sie im Auswahldialog gar nicht erst â der Pilot ist damit gegen eine Samsung-Uhr blind, und eine Erweiterung hÃ¤tte nur bestÃ¤tigt, was das proprietarye Ãkosystem ohnehin verschlieÃt. Die Satz-Zeitstempel (doneAt) bleiben: Sie machen das Log exakter und sind die Grundlage, falls die Herzrate spÃ¤ter Ã¼ber eine Quelle mit offenem Standard (etwa eine Brustgurt) an Bord kommt.

## [0.87.0] â 2026-11-03

### Neu
- Satz-Zeitstempel: Jedes Abhaken eines Satzes schreibt die Uhrzeit mit. Erst das macht die SÃ¤tze spÃ¤ter Herzraten zuordenbar (Welcher Wert gehÃ¶rte zur Beinpresse? Wie fiel die Herzrate in der Pause danach?) â und macht das Log auch ohne Herzrate exakter. AbwÃ¤hlen nimmt den Stempel wieder weg; ZeitblÃ¶cke bekommen ihn genauso.
- Pilot unter Setup âº Herzrate: Verbindungstest Ã¼ber Web Bluetooth. Die App sucht ein GerÃ¤t mit dem Bluetooth-Standard-Heart-Rate-Service und zeigt live Herzrate, Paketanzahl, Min/Max und den Empfangszeitpunkt des letzten Pakets. Nur ein Test â gespeichert wird nichts. Zeigt, ob die Uhr mitspielt (dafÃ¼r vorher vom Telefon trennen); eine Brustgurte sendet garantiert Ã¼ber diesen Service.

## [0.86.0] â 2026-11-03

### Neu
- Vorschau bis zur Testwoche: Der Wochen-Pfeil auf âHeute" fÃ¼hrt in der letzten Ordenswoche einen Klick weiter â direkt in die Testwoche, die danach folgt. Dort stehen die Cups mit Warm-ups, Testprotokollen und Turnier-Einleitung zum Ansehen: ob das Update sitzt, welche Tests kommen, gegen welche Bestie das Finale lÃ¤uft. Eine Vorschau: Werte eintragen kann man erst, sobald die Woche lÃ¤uft. Gilt genauso fÃ¼r Testwochen, die im Orden liegen (statt der bisherigen reinen Cup-Liste).

## [0.85.0] â 2026-11-03

### GeÃ¤ndert
- Der Stichtest misst die Serie, nicht die Stoppuhr: âStichtest: Serie bis zum ersten Fehler" â gÃ¼ltige Stiche durch die RingÃ¶ffnung in Folge, der erste ungÃ¼ltige (Ring berÃ¼hrt oder in Bewegung) beendet die Serie. Eine feste Anzahl hÃ¤tte eine Decke: Wer 20 schafft, schafft sie wieder â ohne messbaren Progress. Die offene Serie hat keine (19 â 38 ist eine echte Steigerung). Zwei Versuche, der bessere zÃ¤hlt. Neue Kennung (t-stichserie, Wiederholungen statt Zeit).
- Die Crunches sind zurÃ¼ck im 40-BPM-Takt â mit den DOSB-NormbÃ¤ndern aus dem erweiterten Leistungskatalog Kraft (32/43/57 MÃ¤nner, 27/37/48 Frauen, jeweils 35â39). Das freie Tempo von 0.84.0 hÃ¤tte die Normmessung entwertet; der Takt ist das Protokoll.

### Neu
- Normen fÃ¼r den Hochsprung: Hochsprung ist eine offizielle Disziplin des Deutschen Sportabzeichens (Kategorie Koordination, Erwachsene). Bronze/Silber/Gold fÃ¼r 35â39: 1,25/1,35/1,45 m (MÃ¤nner), 0,95/1,05/1,15 m (Frauen). Der Test zÃ¤hlt damit nicht mehr nur Ã¼ber den Verlauf.

## [0.84.0] â 2026-11-03

### GeÃ¤ndert
- Die Testwoche lÃ¤uft an drei Tagen statt fÃ¼nf: Studio, Zuhause, Park. Der Parktag vereint Excalibur und Joyeuse (der Cooper-Lauf lÃ¤uft direkt hinterher), der Zuhausetag Durendal und Arondight, der Studiotag bleibt Balmung. FÃ¼nf Cups, drei Tage â die Cups bleiben domÃ¤nengebunden, zwei am selben Tag laufen einfach im Anschluss.
- Sprint 10 m ist gestrichen: Der 5-10-5 streift die BeschleunigungsqualitÃ¤t bereits, der 30-m-Sprint bleibt als einziger Zeuge der Maximalgeschwindigkeit. Neu im Park: Hochsprung (beste Ã¼bersprungene LattenhÃ¶he, 5-cm-Schritte, drei Fehlversuche beenden) â zÃ¤hlt Ã¼ber den Verlauf, Normen gibt es dafÃ¼r keine.
- Der Skill-Test misst jetzt PrÃ¤zision statt Dauerleistung: âStichtest: 20 gÃ¼ltige Treffer" â die Zeit fÃ¼r 20 Stiche durch die RingÃ¶ffnung, Ring unberÃ¼hrt, ungÃ¼ltige zÃ¤hlen nicht, zwei Versuche, der bessere zÃ¤hlt. Neue Kennung (t-skill20, Zeitmessung); die alten Skill-Wiederholungen bleiben unangetastet in den Altdaten.
- Eine Bestie statt zwei: âKraftausdauer" und âBelastbarkeit" waren dieselbe Messung â Zeit auf einem Bodyweight-Metcon. Das Arondight-Finale wÃ¤hlt jetzt aus allen sechs Zeit-Bestien die mit Bestzeiten-Historie (eine, die man kennt, damit Verbesserung erfassbar ist); der Joyeuse-Benchmark entfÃ¤llt.
- Crunches ohne 40-BPM-Takt: so viele saubere Wiederholungen wie mÃ¶glich, das Tempo ergibt sich. Die DOSB-NormbÃ¤nder gelten fÃ¼r das Takt-Protokoll und sind deshalb raus â Crunches zÃ¤hlen jetzt nur noch Ã¼ber den Verlauf.
- Rudern und Burpees im Balmung-Cup getauscht: Die 500 m folgen direkt auf die 5RM-Reihe, die Burpees stehen ganz am Ende, wenn alles andere im Kasten ist.

### Neu
- Empfehlung der 5RM-Variante aus dem letzten Orden: Die App sagt je Test, welche Variante im vorangegangenen Orden trainiert wurde â dieselbe Variante testen, sonst ist der Wert nicht vergleichbar. Wurde keine der Ãbungen trainiert, empfiehlt sie die gefÃ¼hrte Variante mit Sicherheitshinweis: Nach Wochen ohne die Ãbung ist ein 5RM an der freien Variante riskant. Den Klimmzug mit Gewicht zÃ¤hlt sie nur, wenn Zusatzgewicht eingetragen war. Eine Empfehlung, keine Sperre.

## [0.83.0] â 2026-11-03

### GeÃ¤ndert
- Die Testwoche misst sauberer getrennt: Der Uhr-VO2max-Test ist raus â er duplizierte den Cooper-Test als Konstrukt, und die Auswertung lieÃ ihn doppelt von drei Stimmen in die DomÃ¤ne Ausdauer zÃ¤hlen. Der Cooper-Test bleibt die eine aktive VO2max-Referenz, der Ruhepuls den Alltagskontext. Damit wiegt die Ausdauer gleich, ohne dass dieselbe Messung zweimal zÃ¤hlt.
- Das KÃ¶rpergewicht ist in den Balmung-Cup gezogen, direkt vor die 5RM-Reihe â dorthin, wo es gebraucht wird: Die Maximalkraft-Norm rechnet relativ zum KÃ¶rpergewicht. Der Durendal-Cup misst dafÃ¼r jetzt nur noch Beweglichkeit, Kraftausdauer und Koordination. Der Hinweis âKÃ¶rpergewicht fehltâ nennt jetzt den richtigen Cup.

## [0.82.0] â 2026-11-02

### GeÃ¤ndert
- Die Testwoche lÃ¤uft auf vier statt fÃ¼nf Tagen: Der Arondight-Cup ist aufgelÃ¶st, seine zwei Tests sind dorthin gezogen, wo das Material steht. Das KÃ¶rpergewicht (morgens nÃ¼chtern, gleiche Waage) ist an den Durendal-Cup gewandert, ebenso der Skill-Test (2 Min Kombiformen) und die Kraftausdauer-Bestie als Finale â Durendal misst jetzt Beweglichkeit, Kraftausdauer und Koordination. Die 500 m Ruderung schlieÃen den Balmung-Cup im Studio ab (all-out nach der Maximalkraft-Reihe); zuhause war sie ohne RudergerÃ¤t nicht durchfÃ¼hrbar. Joyeuse ist auf âParkâ festgezogen. Vier Cups, vier Tage: Park, Zuhause, Studio, Park â Outdoor und Studio werden nicht gemischt. Gespeicherte Werte bleiben vergleichbar: Die Tests behalten ihre Kennungen, sie ziehen nur um.

## [0.81.0] â 2026-10-29

### Neu
- âKombiformen: freie Bahnâ (3 Minuten zÃ¼gige Kombis am StÃ¼ck) gibt der Kombiformen-Stufe ihr Dauerelement â bisher war die Stichbahn das einzige Conditioning im Lernweg.

### GeÃ¤ndert
- Die Ringstiche laufen ab der Kombiformen-Stufe als verdichtete Basics im Einnorden mit (je 6 Wiederholungen, Ring unberÃ¼hrt): Die volle Fassung zeigt sich nur auf der Stich-Stufe selbst â wer den Stich-Skill abgehakt hat, verlor die Ringstiche bisher ganz aus dem Blick.

## [0.80.0] â 2026-10-28

### Neu
- Zwei Stich-Ãbungen an Turnringen in der Stiche-Stufe: âRingstich: Hoch und Tiefâ (Ringe hoch auf der Oberstich- und niedrig auf der Unterstich-Linie) und âRingstich: Tief und Mittelâ (niedrig und mittig). Die Spitze lÃ¤uft auf gerader Linie durch die RingÃ¶ffnung, der Ring bleibt unberÃ¼hrt â berÃ¼hrt, pendelt er sichtbar; dann erst der nÃ¤chste Stich, wenn er still hÃ¤ngt. Im Wechsel zwischen den Ringen, RÃ¼ckzug auf derselben Linie; spÃ¤ter freie Kombis statt strengem Wechsel.

## [0.79.1] â 2026-10-28

### Behoben
- Das Auto-Einklappen von Warm-up und Cool-down hat nie gegriffen: âFertigâ wurde auch bei einem leeren oder kÃ¼rzeren HÃ¤kchen-Array gemeldet, der Zustandswechsel zum Einklappen trat beim Abhaken der letzten Ãbung daher nicht ein. Jetzt zÃ¤hlt die LÃ¤nge mit â ist alles abgehakt, klappt die Karte nach kurzer Zeit ein wie eine Ãbungskarte.

### Neu
- Schwert-, Flow- und Schwerpunkt-BlÃ¶cke sind jetzt aufklappbare Karten wie das Warm-up (mit Ãbungsanzahl) und fallen nach dem Abhaken der letzten Ãbung ebenfalls ein.

## [0.79.0] â 2026-10-28

### Neu
- âSpringseilâ ist ein eigener Equipment-Schalter am Trainingsort (Setup âº Equipment, Vorgabe: ja; das Preset âUnterwegs: nur BÃ¤nderâ startet ohne). Seilspringen ist damit nicht mehr der bedingungslose Ersatz: Kann der Ort eine Cardio-LÃ¼cke der Bestie durch kein GerÃ¤t fÃ¼llen, passt die Bestie an diesem Ort nicht â aus dem Bestiarium genommen wird sie dafÃ¼r nicht, sie lÃ¤uft nur an anderen Orten.

### GeÃ¤ndert
- âKurzâ kÃ¼rzt das Schwerttraining Ã¼ber die SÃ¤tze, nicht Ã¼ber die Ãbungen: Jeder Hieb und jede Kombi bleibt drin, jede SchwertÃ¼bung lÃ¤uft mit einem Satz weniger (mindestens einem). Der Ersatz-Flow ohne Schwert lÃ¤uft weiterhin in der Kurzfassung (erste HÃ¤lfte der Ãbungen).

## [0.78.0] â 2026-10-28

### Neu
- Bestien passen sich ans Equipment des Trainingsorts an: Gibt der Ort nicht her, was ein Cardio-Element der Bestie braucht â keine Strecke fÃ¼r Sprints (Laufband), kein RudergerÃ¤t im Park, kein Rad â, wird nur dieses Element nach Belastungszeit umgerechnet und ersetzt (400 m Laufen â 500 m Rudern â 1000 m Rad â 2 Min Seilspringen; Row-Kalorien â 4,5 s je Kalorie), der Rest der Bestie bleibt. Sie zÃ¤hlt als âmutiertâ und teilt sich mit allen mutierten Fassungen eine Bestzeit; das entfesselte Original behÃ¤lt seine eigene. Der Bestienpool selbst Ã¤ndert sich nicht.
- Zwei neue Equipment-Schalter: âLaufen mÃ¶glichâ und âSprints mÃ¶glichâ (Setup âº Equipment, je Ort). Vorgabe: Laufen ja, Sprints nein â im Park oder Stadion also selbst âSprints mÃ¶glichâ ankreuzen. Fehlen RudergerÃ¤t und Rad, wird auf die Laufstrecke umgerechnet, fehlt die auch, bleibt Seilspringen. RudergerÃ¤t und Rad schlieÃen eine Bestie nicht mehr aus, sondern lÃ¶sen die Ersetzung aus.

### GeÃ¤ndert
- âKurzâ ersetzt âLeichtâ und gilt an jedem Tag: die vier KernÃ¼bungen, Bestie eine Klasse kÃ¼rzer, Schwerttraining in der Kurzfassung, Ziel 35 Minuten â wird die Einheit damit lÃ¤nger, gehen die SÃ¤tze runter (mindestens einer, KernÃ¼bungen zuletzt). Grundlagen- und Ausdauertage ohne KraftÃ¼bungen behalten ihren Inhalt und laufen kÃ¼rzer, Richtung 35 Minuten. Kein Deload, sondern Zeit und Tagesform; eine kurze Einheit ist ein echter Erfolg. Das eingesparte Volumen wird wie bisher in den Ã¼brigen Tagen der Woche verankert, wenn das Ziel des Ordens es braucht â am letzten Tag der Woche entfÃ¤llt der Ausgleich, und kein Ausgleichstag wÃ¤chst mehr als 15 Minuten Ã¼ber seine normale Dauer: Drei kurze Tage machen also keinen langen vierten.
- Der Schalter âLeichtâ (â1 Satz je Ãbung, Bestien nur als Plage) ist entfallen. Entlastungswochen, Testwochen und RÃ¼ckkehr nach Pause laufen unverÃ¤ndert mit â1 Satz.

### Entfernt
- âCardio erfassenâ (0.77.0) ist zurÃ¼ckgebaut: Erfassung auÃerhalb der Einheiten, Entlastung des Beintags, LÃ¤ufe-Sektion im Log und der zugehÃ¶rige Hilfe-Abschnitt entfallen wieder. LÃ¤ufe auÃerhalb der Einheiten laufen unverÃ¤ndert Ã¼ber die LaufblÃ¶cke der Orden.

## [0.77.0] â 2026-10-28

### Neu
- Cardio erfassen: LÃ¤ufe und anderes Cardio auÃerhalb der Einheiten unter â Anpassen eintragen â heute oder gestern, Minuten und Pace-Empfindung (locker, zÃ¼gig, hart). Ein hart gewerteter Lauf (âHartâ oder ab 60 Minuten) entlastet den Beintag am selben und am Folgetag: Waden und Beinbeuger einen Satz weniger, Oberschenkel erst ab vier SÃ¤tzen, GesÃ¤Ã bleibt unangetastet. Die frei werdende Zeit fÃ¼llt eine leichte Bestie (Plage) oder, am Tag ohne Bestie, ein Mobility-Flow; der Grund steht in den Details der betroffenen Ãbung. Nicht zusÃ¤tzlich zu Wochen, die ohnehin leichter laufen (â1 Satz, Entlastungswoche, Testwochen), nicht auf Intensiv-Tage und nicht auf erledigte Einheiten. Alle EintrÃ¤ge stehen im Log unter âLÃ¤ufeâ und im Text-Export.

## [0.76.0] â 2026-10-27

### GeÃ¤ndert
- Schwert-Lernweg: HÃ¶here Stufen schlieÃen die tieferen ein. Die Hiebe laufen als kurze Basics schon immer mit â jetzt folgen die Stiche derselben Logik: Ab der Kombiformen-Stufe stehen Ober-, Mittel- und Unterstich als kurzes Einnorden je 6 pro Seite mit im Block (ein Satz, mit Ausfallschritt und betonter RÃ¼ckziehung). Wer eine Stufe erreicht hat, Ã¼bt sie nicht ab, sondern hÃ¤lt sie warm. Der Donnerstagsblock wird dadurch auf hÃ¶heren Stufen etwa zwei Minuten lÃ¤nger.

## [0.75.0] â 2026-10-26

### GeÃ¤ndert
- Der Orden âWitcherâ heiÃt jetzt âSlayerâ â der Name passt zum Muster der Ordensnamen. Alles bleibt, wie es war: dieselben Rollen und Tage, dieselben Ãbungen, die Weibselform âAmazonâ, alle Slot-Ids und damit Gewichte, Stufen und Bestzeiten.
- LÃ¤uft gerade eine Slayer-Phase, wandert sie mit um; alte Einheiten im Log bleiben anzeigbar. Warm-up-Anpassungen des Ordens bleiben ebenfalls erhalten.

## [0.74.0] â 2026-10-26

### Neu
- Schwert-Lernweg: neue Stufe 2 âSticheâ, zwischen den Hieben und den Kombiformen. Ober-, Mittel- und Unterstich je 12 pro Seite mit Ausfallschritt, dazu der Stichwechsel als Kette und fÃ¼nf Minuten gerade Bahn in deinem Tempo. Der Test: gerade Linie, stabile Spitze, jeder Stich betont zurÃ¼ckgezogen.

### GeÃ¤ndert
- Die Kombiformen rÃ¼cken auf Stufe 3 und brauchen jetzt den Stiche-Test. Wer schon bei ihnen oder weiter vorne war, hakt den Stiche-Test unter Setup âº KÃ¶nnen ab â dann lÃ¤uft der Weg wie gewohnt weiter.

## [0.73.0] â 2026-10-26

### Neu
- Karten klappen jetzt von selbst ein, sobald alles erledigt ist â wie bei den Ãbungen schon immer: auch Warm-up, Cool-down und Bestien ziehen sich nach kurzer Zeit zusammen und lassen den Blick frei fÃ¼r das, was noch offen ist. Antippen Ã¶ffnet wieder.

### GeÃ¤ndert
- âOKâ steigert jetzt schon: Wer die letzte Runde mit einer Wiederholung Reserve geschafft hat, bekommt beim nÃ¤chsten Mal automatisch die nÃ¤chste Stufe (bei Hanteln mit groÃem Sprung erst +1 Wiederholung). âSchwerâ hÃ¤lt das Gewicht. Die frÃ¼here âDreimal OKâ-Nachfrage fÃ¤llt damit weg â dreimal dasselbe Feedback gibt keine neuen Informationen mehr.
- âOKâ heiÃt in der Hilfe jetzt klar: letzte Runde mit einer Wiederholung Reserve geschafft.

## [0.72.1] â 2026-10-22

### Neu
- Neue Ãbung: Sandbag Push Press â Sandsack vor der Brust, Beinschub hilft Ã¼ber Kopf. Skaliert mit jedem Sack, ohne Kopf-Risiko.

### GeÃ¤ndert
- Pazuzu: Sandbag Halo ersetzt durch 12 Sandbag Push Press â der Sack wÃ¤chst mit dem Gewicht, Halos um den Kopf sind unter Zeitdruck nichts fÃ¼r SandsÃ¤cke. Ground-to-Shoulder von 9 auf 10, alternierend links/rechts.
- Div: Ground-to-Shoulder von 9 auf 10 (alternierend, gerade Zahl je Runde).
- Kusarikku: Halo ersetzt durch KB Swing. Halos sind eine Ãbung fÃ¼r Kontrolle, nicht fÃ¼r Speed â sie gehÃ¶ren nicht in Bestien.
- Neue Kuratierregeln der DatenprÃ¼fung: Bestien enthalten keine Halos, Ground-to-Shoulder nur in gerader Zahl je Runde (beide Fassungen einer Bestie, work und parts). Ãbungsbeschreibungen fÃ¼r Halos und Ground-to-Shoulder entsprechend geschÃ¤rft.
- Muskel-Zuordnung im WochenÃ¼berblick: Sandbag Push Press zÃ¤hlt fÃ¼r Schultern und Nacken, Sandbag Ground-to-Shoulder fÃ¼r GesÃ¤Ã, Beine und Schultern.

## [0.72.0] â 2026-10-22

### Neu
- WochenÃ¼berblick: Eine schmale Linie je Muskel zeigt, wo in etwa der Erhaltungsbereich von Kraft und Masse liegt â etwa die HÃ¤lfte des unteren Richtwerts (z. B. 5 SÃ¤tze bei Fortgeschrittenen). Das helle Feld bleibt der Wachstumsbereich; zwischen Linie und Feld reicht es zum Halten, darunter wird es meist knapp.

## [0.71.1] â 2026-10-21

### GeÃ¤ndert
- Lizenz: Order steht ab dieser Version unter der GNU Affero General Public License 3.0 (AGPL-3.0). Wer die App weitergibt oder als Dienst anbietet, muss den Quelltext offenlegen. FÃ¼r alle Versionen bis einschlieÃlich 0.71.0 gilt weiterhin MIT.

## [0.71.0] â 2026-10-20

### Neu
- Entlastungswoche: Die App empfiehlt nach Rhythmus (ab der fÃ¼nften Woche alle vier Wochen, in Phasen ab acht Wochen) oder reaktiv (dreimal âzu schwerâ innerhalb von zwei Wochen) eine Woche mit halben SÃ¤tzen â Bestien und Finisher ruhen, Gewichte, Ãbungen und Trainingstage bleiben. Angenommen oder abgelehnt wird in der Einblendung auf der Startseite, widerrufbar Ã¼ber âWeiter normal trainierenâ; ein âNeinâ gilt nur fÃ¼r die eine Woche. Nie empfohlen in oder direkt vor einer Testwoche, nie dicht nach der letzten Entlastung.
- Der Aschekurier druckt eine eigene Zeile fÃ¼r die Entlastungswoche (âDie Pressen laufen langsamerâ).
- Hilfe: neuer Abschnitt zur Entlastungswoche mit der Forschungslage (Coleman et al., 2024; Pancar et al., 2026; Travis et al., 2022), Literaturliste entsprechend erweitert.

### Behoben
- Wochen-Vorsprung: Wer die laufende Woche komplett abschlieÃt und danach auch die Folgewoche (etwa beim schnellen Durchklicken oder Nachtragen), blieb in der Folgewoche hÃ¤ngen â die Ansicht sprang nur eine Woche vor. Jetzt springt sie Ã¼ber jede voll erledigte Woche hinweg bis zur ersten offenen (auch Ã¼ber eine Phasengrenze, vor der Testwoche hÃ¤lt sie an).

## [0.70.0] â 2026-10-20

### GeÃ¤ndert
- Der Aschekurier hat eine Stimme: Alle ErzÃ¤hltabellen sind in dunkel-epischer TonalitÃ¤t neu geschrieben (nÃ¤her an Mystik als an Stenogramm), mit lÃ¤ngeren Perioden und selteneren Versalschlagzeilen. Die warmen Randnotizen (aside) bleiben unverÃ¤ndert.
- Feuilleton: Jede Wochenmitteilung bekommt eine sinnliche zweite Zeile aus der Stadt â Nebel, Uhrmacher, Tauben, KanÃ¤le.
- Leitmotiv ({motiv}): Jeder Orden zieht einmal ein wiederkehrendes Motiv der Stadt, das im Feuilleton und im Finale zurÃ¼ckkehrt.
- Tell des Widersachers ({tell}): Jeder Orden zeichnet einmal ein Erkennungsmerkmal des Widersachers, das in Steckbrief, RÃ¼ckschlag und Stand verwoben wird.
- Akkord-Kurve: Wochen-, Feuilleton- und Lagentexte liegen ab Akt 2 in eigenen Varianten vor (week_full_2, lage_3 â¦), der Orden verdichtet sich zum Finale hin. Ohne Variante fÃ¤llt die Ausgabe auf die Basistabelle zurÃ¼ck; eigene Welten funktionieren unverÃ¤ndert weiter.

## [0.69.0] â 2026-10-20

### GeÃ¤ndert
- Wurf des Widersachers: Der W20 gehÃ¶rt jetzt dem Widersacher. Du wÃ¼rfelst physisch und trÃ¤gst die Zahl im Wochenblatt ein. 1â7 ist ein rein erzÃ¤hlerischer Patzer, 8â14 lÃ¤uft nur ins Protokoll, 15â19 (RÃ¼ckschlag) und 20 (dunkle Stunde) beantwortet die Woche mit einer bzw. zwei zusÃ¤tzlichen Einheiten-Treffern in der Folgewoche. Schaden entsteht nie direkt aus dem WÃ¼rfel, und die Spielebene vergibt keine trainingsrelevanten Vorteile.
- Galerie der Widersacher: Ãber dem Archiv der Chronik zeigt eine dauerhafte, aus dem Log abgeleitete Galerie jeden entkommenen und besiegten Widersacher mit Ausgang.
- Entkommene Widersacher kehren im nÃ¤chsten Orden derselben Szene zurÃ¼ck (Rache-Kapitel mit eigenem Prolog).
- Neue ErzÃ¤hltabellen fÃ¼r Patzer, RÃ¼ckschlag, dunkle Stunde, Erwiderungen und RÃ¼ckkehr; alte Kritisch-/Hohe-Treffer-Tabellen entfallen.

## [0.68.0] â 2026-10-20

### Neu
- FÃ¼nf Sandsack-Bestien im Morgenland: **Pazuzu**, **Edimmu**, **Rabisu**, **Div** und **Ghaddar**, alle mit festem Timecap und Startgewicht 20 kg. Sandsack im Equipment-Profil eintragen, dann kommen sie in die Bestienwahl; Steigerungen laufen in 5-kg-Schritten.
- Neue Ãbungen: Sandbag Deadlift, Sandbag Romanian Deadlift, Sandbag Bent-Over Row, Sandbag Ground-to-Shoulder, Sandbag Halo, alle mit Beschreibung.
- Die DatenprÃ¼fung wacht jetzt mit Ã¼ber die Kuratierregel fÃ¼r Sandsack-Bestien: nur Sandsack-Ãbungen, ein tragbares GerÃ¤t pro Bestie.

## [0.67.0] â 2026-10-19

### GeÃ¤ndert
- Ordensvorschau aufgerÃ¤umt: oben Leitsatz und Eckdaten, darunter je Tag nur Name, Minuten und die Ãbungen ohne Dosis. Antippen zeigt SÃ¤tze und Wiederholungen, âMehr zum Ordenâ die Beschreibung, ErnÃ¤hrung, Passung und Quellen.
- Magier heiÃt Magician (Enchantress).

## [0.66.0] â 2026-10-19

### GeÃ¤ndert
- Magier und King halten jetzt auch die Kraft im Druck-Zug-Beine-Muster: Superset aus DB Pullover und Deficit Push-Ups (Brust und Haltung), ATG Split Squat (Kraft, Beweglichkeit und Knie-Prehab, erst eine Seite komplett), dazu Face Pull. King: Turkish Get-Up an Chaos A.
- RÃ¼ckwÃ¤rtsgehen am Ende der Grundlage (Magier) und am Redner-Tag (King), 5 Min.
- Neue Ãbungen: DB Pullover, ATG Split Squat, RÃ¼ckwÃ¤rtsgehen.

## [0.65.0] â 2026-10-19

### GeÃ¤ndert
- Alchemist heiÃt jetzt **Magier** und bereitet aufs Sprechen vor Publikum vor: Stabmeditation mit dem Besenstiel (neuer gefÃ¼hrter Flow), Balance und Resonanzatmung; Haltungskraft (Face Pull, Prone Y-T-W, KB Romanian Deadlift, Suitcase Carry, Nacken) mit einer Plage; Grundlage im Sprechtempo; Stabtanz und Body Scan. Cool-down fÃ¼r Brust, Nacken und Kiefer.
- **King** neu als AnfÃ¼hrer-Orden: zwei Chaos-Tage (wechselnde Bestien, Intervalle, KB-Komplex mit Halo), ein Redner-Tag (Grundlage, Resonanzatmung, Meditation) und ein Tag Haltung und Kraft (Turkish Get-Up, Farmer's Carry, Face Pull, Chin Tucks, Side Plank, Bestie). Die Feeling-Scale-Regel bleibt.
- Neue Ãbungen: Prone Y-T-W, KB Halo, Resonanzatmung. Neue Cool-down-Liste âRednerâ (Brust im TÃ¼rrahmen, Nacken, Hals, Kiefer lÃ¶sen, Summen) auch im Katalog.

## [0.64.1] â 2026-10-19

### GeÃ¤ndert
- Assassin, Montag: ohne Plage (etwa 50 Min). Die Woche war mit Bestie am Montag zu viel. Gilt nach âÃbernehmenâ im Plan.

## [0.64.0] â 2026-10-19

### Neu
- Bestien Schritt fÃ¼r Schritt: Nach ââ¶ Startâ zeigt eine Leiste unten, was gerade dran ist und was danach kommt. Wiederholungen tippst du mit âFertigâ ab, Zeitstationen (Halten, Pausen, Seil, Stepper) laufen mit Countdown und TÃ¶nen und gehen von selbst weiter. Der letzte Schritt stoppt die Uhr. Der RundenzÃ¤hler entfÃ¤llt.
- Laufen ersetzen (â Anpassen): RudergerÃ¤t, Rad, Seilspringen oder Stepper statt Laufen, umgerechnet nach Belastungszeit statt 1:1 (400 m Laufen â 500 m Rudern â 1000 m Rad â 2 Min Seil oder Stepper). Gilt fÃ¼r LaufblÃ¶cke und Bestien; DauerlÃ¤ufe bleiben gleich lang im gleichen Tempo. âBestieâ ersetzt wie bisher den Laufblock.
- Ortsregel fÃ¼r Bestien: Im Studio keine Bestien mehr, die Laufband oder RudergerÃ¤t mit Stange, Ringen, Langhantel oder Kasten mischen (etwa Ifrit). Band oder Kettlebell zum GerÃ¤t mitnehmen bleibt erlaubt. Einstellbar je Ort: âStationen weit auseinanderâ.
- Ãbungen: Laufband, RudergerÃ¤t, Fahrrad-Ergometer und Stepper als Cardio auf Zeit.
- Warm-up-Katalog: AusschÃ¼tteln auf der Stelle (45 s).

### Behoben
- âSprint oder Seilspringenâ (King) und âIntervalle: Burpees oder Seilspringenâ (Gladiator) verlangten fÃ¤lschlich Ringe und fielen ohne Ringe weg.

## [0.63.1] â 2026-10-18

### GeÃ¤ndert
- Witcher zuhause: Die Ringrudern-Leiter endet jetzt mit Archer Ring Row statt mit einarmigem Kurzhantelrudern.

## [0.63.0] â 2026-10-17

### GeÃ¤ndert
- Mehr direkte Rumpfarbeit, Richtwert etwa 6 SÃ¤tze pro Woche aus zwei Mustern (Einrollen und Rotation oder Anti-Rotation). GrundÃ¼bungen fordern den Rumpf vor allem stabilisierend, die Bestien nur zufÃ¤llig.
  - Soldier: Hanging Leg Raise (Studio A) und Cable Woodchopper (Studio B).
  - King: Hollow Hold nach der harten Bestie A, Side Plank nach Bestie C.
  - Troubadour: Pallof Press 3 statt 2 SÃ¤tze, dazu Hanging Leg Raise an Kraft B (50 Min).
  - Monk: Dead Bug an Kraft A, Side Plank 3 SÃ¤tze.
  - Initiate: Dead Bug und Side Plank je 3 SÃ¤tze.
  - Pilgrim: Dead Bug an der Kraft-Erhaltung (50 Min).
  - Witcher: Cable Crunch am Dienstag, dazu Russian Twist und Pallof zuhause.
  - Assassin bleibt bis zur Testwoche, wie er ist. Herald und Huntsman bleiben ohne Zusatz: kurze GanzkÃ¶rpersÃ¤tze bzw. Parkour fordern den Rumpf genug.

## [0.62.0] â 2026-10-17

### GeÃ¤ndert
- Kein geplanter Kurztag mehr: Jeder Dienstag ist normal lang. KÃ¼rzen geht weiter Ã¼ber âAnpassen âº Kurzâ.
  - Gladiator, Dienstag: âArme, Schultern und Rumpfâ mit je 4 SÃ¤tzen Seitheben, Bayesian Curl und Ãberkopf-Trizeps, 3 SÃ¤tzen Face Pull, Cable Crunch und einer Plage (etwa 50 statt 30 Min).
  - Knight, UnterkÃ¶rper A: dazu eine Plage (etwa 50 Min).
  - Acrobat, Animal Flow: dazu eine Plage (etwa 40 Min).
  - Ein alter, in der Phase gespeicherter Kurztag wirkt nicht mehr.
- Schwert sichtbar planen: Tage mit Schwert tragen âSchwertâ im Tagesknopf. Die Vorschau und der Almanach zeigen den Schwertblock mit deiner Stufe auch fÃ¼r ein Profil ohne Schwert, darunter den Ersatz.
- Ersatz ohne Schwert bei Assassin, Soldier und Witcher: statt eines leeren Timers âMobility-Flowâ der gefÃ¼hrte Flow âMobility: HÃ¼fte und Schulterâ (90/90, weltbeste Dehnung, HÃ¼ftbeuger, Thorax-Rotation, Ausschultern, tiefe Hocke, Wandengel).

## [0.61.0] â 2026-10-17

### GeÃ¤ndert
- Orden nach den Gestaltungsprinzipien durchgesehen (beidseitig statt abwechselnd, wo gleichwertig; lieber mehr SÃ¤tze einer Ãbung als zwei Ã¤hnliche):
  - Zuhause Ã¼berall Double DB Row statt einarmigem Rudern; Herald und Initiate rudern auch im Plan beidseitig.
  - Knight: OberkÃ¶rper A ohne Chest Press, UnterkÃ¶rper A ohne Beinpresse (je 45 Min). UnterkÃ¶rper B mit tiefer Beinpresse 4Ã10â12 statt Bulgarian Split Squat.
  - Smith: Tag 1 ohne Bulgarian Split Squat, dafÃ¼r 4 SÃ¤tze Klimmzug. Tag 4 ohne Walking Lunge, Hammer Curl einzeln.
  - Gladiator: Arm-Einheit mit je 4 SÃ¤tzen Bayesian Curl und Ãberkopf-Trizeps statt vier Ãbungen (30 Min). UnterkÃ¶rper mit 4 SÃ¤tzen Kniebeuge statt zusÃ¤tzlicher Beinpresse (55 Min). Zuhause KB Cossack Squat statt Bulgarian Split Squat.
  - Conqueror: Studio-Kraft ohne Pistol (Box) und Table Row (55 Min). Unterwegs bleibt einbeinig, weil dort die Last fehlt.
  - Initiate: Goblet Squat statt Split Squat. Troubadour: Beinpresse statt Walking Lunge. Herald: KB Cossack Squat statt Walking Lunge, Goblet Squat mit Pause statt Split Squat. Monk: KB Cossack Squat statt Reverse Lunge.
  - Bewusst einseitig bleiben Olympian, Pilgrim und Huntsman, weil Sprint, Laufen und Parkour es verlangen.
  - Eine laufende Phase behÃ¤lt ihre Fassung, bis du âÃbernehmenâ tippst.

### Entfernt
- Schalter âViel unterwegsâ an der Phase und das Koffer-Symbol. Er wirkte nur auf die Ordensempfehlung; ob ein Orden unterwegs geht, steht weiter im Almanach.

## [0.60.0] â 2026-10-17

### GeÃ¤ndert
- Ãbungskatalog bereinigt, doppelte EintrÃ¤ge zusammengefÃ¼hrt: Cable Biceps Curl â Cable Curl, Lat Pulldown (Overhand) â Lat Pulldown, Bent-Over Row â Barbell Row, Rope Crunch â Cable Crunch, Medizinball-Brustwurf â Medicine Ball Chest Pass. Dein Verlauf zieht mit; eine laufende Phase behÃ¤lt ihre Fassung.
- Ãbungskarte aufgerÃ¤umter: Hinweise zur Ãbung, âStatt â¦â nach Tausch und âbis der Skill sitztâ stehen jetzt in den Details (Antippen der Dosis). Superset-Kopf kÃ¼rzer.
- Vorschau: Der Schwertblock zeigt jede Ãbung mit Dosis und deine Stufe.

### Behoben
- Der Hinweis zur Kabelstation erschien auch, wenn zuhause Kurzhanteln statt Kabel kamen.
- Assassin, Freitag zuhause: SchrÃ¤gbank-Curl und Seitheben mit Kurzhanteln beidseitig (10â12 bzw. 12â15), nicht âje Seiteâ.

## [0.59.3] â 2026-10-17

### GeÃ¤ndert
- Anderer Ort mit leichterer Last: bis zu 30 Wiederholungen statt hÃ¶chstens 5 Ã¼ber dem Bereich (KB Swing 24 kg Ã 15 wird mit 20 kg zu 24, 28 kg Ã 15 zu 30).

## [0.59.2] â 2026-10-17

### Behoben
- Anderer Ort mit leichterer Last: Die App erhÃ¶ht jetzt die Wiederholungen, statt beim alten Ziel zu bleiben. Beispiel: KB Swing mit 24 kg Ã 15 im Studio wird zuhause mit 20 kg zu 20 Wiederholungen. HÃ¶chstens 5 Ã¼ber dem Bereich, weil die Umrechnung bei vielen Wiederholungen sonst zu hoch greift.

## [0.59.1] â 2026-10-16

### GeÃ¤ndert
- Melusine: 20 Hip Raises (beidbeinig) statt 40 einbeinig.

## [0.59.0] â 2026-10-16

### GeÃ¤ndert
- Assassin, letzte Fassung vor dem Start (gilt bis zur Testwoche):
  - Montag: UnterkÃ¶rper wie bisher, dazu Trizeps Ã¼ber Kopf.
  - Dienstag: Chest Press, Chest-Supported Row, Lat Pulldown, Face Pull, Incline Cable Curl. Nur Ãbungen, die an kleinen KabeltÃ¼rmen bequem gehen; als Kurztag bleiben Chest Press, Rudern, Face Pull und Curl, der Pulldown wandert dann auf den Donnerstag.
  - Freitag: KB Swing, Dip, Lat Pulldown (V-Griff), Cable Fly, Bayesian Curl mit Seitheben an einer Station.
- Neue Ãbung: Incline Cable Curl.

## [0.58.3] â 2026-10-16

### GeÃ¤ndert
- Assassin, Dienstag wieder als voller Tag (~50 Min.): Chest Press, Rudern im Untergriff, Cable Fly, Rear Delt Fly, Curl, Trizeps Ã¼ber Kopf. Fly und Trizeps kommen vom Freitag, der damit kÃ¼rzer wird (~50 statt ~60 Min.).
- Als Kurztag bleiben am Dienstag die vier KernÃ¼bungen; den Rest gleicht die App bei Bedarf aus (zum Beispiel ein Satz mehr Dip am Freitag).

## [0.58.2] â 2026-10-16

### GeÃ¤ndert
- Assassin, Freitag: Bayesian Cable Curl und Cable Lateral Raise im Wechsel an derselben Kabelstation (Rolle unten, D-Griff), keine Kurzhanteln mehr am Kabelzug. Cable Fly und Trizeps Ã¼ber Kopf laufen einzeln.
- Supersets aus zwei KabelÃ¼bungen sind erlaubt, wenn beide an derselben Station laufen; die Karte nennt dann HÃ¶he und Griff.

## [0.58.1] â 2026-10-16

### GeÃ¤ndert
- Assassin, Montag: Die Plage kommt wieder aus allen kurzen Bestien, nicht mehr aus einer festen Auswahl.

## [0.58.0] â 2026-10-16

### GeÃ¤ndert
- Assassin nach Erholung zwischen den Tagen geordnet: Montag UnterkÃ¶rper, Dienstag und Freitag OberkÃ¶rper. So belastet kein Tag dieselben Muskeln wie der Tag davor, auch wenn Freitag auf Sonntag rutscht.
  - Montag: Leg Press, Lying Leg Curl, KB Cossack Squat mit Wadenheben, Cable Woodchopper, dazu eine kurze Plage ohne DrÃ¼cken, Ziehen und weite SprÃ¼nge.
  - Dienstag: Chest Press, Rudern im Untergriff, Rear Delt Fly, Curl (auch als Kurztag mit allen vier).
  - Freitag: KB Swing zuerst, Dip, Lat Pulldown mit V-Griff, Fly mit Seitheben, SchrÃ¤gbank-Curl mit Trizeps Ã¼ber Kopf.
  - Woodchopper statt Russian Twist: Drehung im Stand aus der HÃ¼fte, wie beim Hieb.
- Supersets aus zwei Maschinen oder Kabeln gibt es nicht mehr, auch nicht nach einem Tausch oder an einem anderen Ort: Die beiden Ãbungen kommen dann nacheinander.

## [0.57.0] â 2026-10-16

### GeÃ¤ndert
- Assassin neu, mit weniger Volumen fÃ¼r die Phase im Defizit: 15 statt 22 Ãbungen pro Woche, etwa 20 % weniger SÃ¤tze, dafÃ¼r mehr SÃ¤tze pro Ãbung. OberkÃ¶rper-KernÃ¼bungen schwer (6â8 Wiederholungen), Beine und Isolation 8â15. Etwa 10 harte SÃ¤tze pro Muskel und Woche, Beine etwas weniger.
  - Montag: Leg Press, Lat Pulldown, Cable Chest Fly, Seated Leg Curl (statt liegend), Trizeps Ã¼ber Kopf.
  - Dienstag: Chest Press, Rudern beidarmig, Seitheben, Curl. Bleibt auch als Kurztag mit allen vier.
  - Freitag: KB Swing, KB Cossack Squat (statt Bulgarian Split Squat), Dip, Lat Pulldown (V-Griff), Rear Delt Fly, Russian Twist mit Wadenheben.
  - Die neue Fassung gilt in der laufenden Phase erst nach âÃbernehmenâ im Plan.
- Kurztag: vier KernÃ¼bungen, wenn der Orden vier markiert und der Tag bei gut 30 Minuten bleibt; sonst wie bisher drei.
- Neue Ãbungen: Double DB Row, KB Cossack Squat.

## [0.56.1] â 2026-10-16

### GeÃ¤ndert
- AufwÃ¤rmsÃ¤tze richten sich jetzt nach Last und Verletzungsrisiko statt nach Wiederholungen: Langhantel ab 50 kg ein Satz, ab 80 kg zwei; Maschine ab 80 kg ein Satz; Kurzhantel oder Kettlebell ab 24 kg je Hantel ein Satz. Kabel, KÃ¶rpergewicht und Swings, Snatches oder SprÃ¼nge bekommen keinen. Weiterhin nur die erste so schwere Ãbung je KÃ¶rperhÃ¤lfte.

## [0.56.0] â 2026-10-15

### GeÃ¤ndert
- Schwert: Ab Stufe 2 beginnt jeder Schwertblock mit kurzen Basics (Zornhau, Zwerchhau, Scheitelhau je 10 pro Seite), dann kommt deine Stufe. Der Tag wird dadurch etwas lÃ¤nger; die Bestie behÃ¤lt ihre Zeit.
- Stufe 1 Ã¼bt nur die drei Einzelhiebe; die Kombiformen gehÃ¶ren jetzt ganz zu Stufe 2.
- Die geschÃ¤tzte Dauer rechnet den Schwertblock jetzt mit deiner Stufe (etwa 3 Sekunden je Hieb).

## [0.55.0] â 2026-10-15

### Neu
- Schwert-Lernweg, Stufe 4 Klingentanz (zwischen Drehhau und Doppelmesser): historischer Wechselhau (von unten steigend, dann von oben auf die andere Seite), Wendehieb (180Â° mit festem Blickpunkt), Ausfallhieb, Unterhau, tiefer Zwerchhau in der halben Kniebeuge und eine Form am StÃ¼ck, die jede Woche um 20 Sekunden wÃ¤chst (bis 3 Minuten). Test im Skillcheck: Klingentanz.
- Letzte Stufe mit Heaven Six, dem Sinawali-Muster mit sechs SchlÃ¤gen auf KopfhÃ¶he.

## [0.54.1] â 2026-10-15

### GeÃ¤ndert
- Schwert: Der Hieb mit Unterarmdrehung heiÃt jetzt Drehhau (Stufe 3 im Lernweg, Drehreihe, Drehhau-Serien). In den historischen FechtbÃ¼chern meint âWechselhauâ etwas anderes: einen Hieb, der von unten steigt und dann von oben auf die andere Seite fÃ¤llt. Diesen historischen Wechselhau gibt es spÃ¤ter mit dem Klingentanz.

## [0.54.0] â 2026-10-15

### Neu
- Schwert-Lernweg: Was du am Schwert Ã¼bst, hÃ¤ngt von deinem KÃ¶nnen ab, nicht vom Orden. FÃ¼nf Stufen (Hiebe, Kombiformen, Wechselhau, Doppelmesser, Wanderflechte), jede mit einem Test unter Setup âº KÃ¶nnen âº Schwert. Die Schwert-Karte zeigt deine Stufe und was die nÃ¤chste Ã¶ffnet. GeÃ¼bt wird ohne Zusatzgewicht.

### GeÃ¤ndert
- Witcher: Masse am OberkÃ¶rper, athletischer UnterkÃ¶rper, Schwert als Fertigkeit. Montag ohne schwere Kniebeuge, dafÃ¼r Seitheben und eine Plage fÃ¼r die Beine. Dienstag als voller Tag mit Seitheben und Reverse Curl (Unterarm und Griff). Donnerstag 20 Minuten Schwert auf deiner Stufe, dann OberkÃ¶rper und ein Rumpf-Finisher ohne Beinarbeit. Freitag bleibt schwer und explosiv.

## [0.53.0] â 2026-10-14

### GeÃ¤ndert
- Einrichtung, Schritt âDein Jahrâ: Du beschreibst dein Jahr in Abschnitten (oder nimmst die Vorlage Semester-Rhythmus), wÃ¤hlst die Richtung (Allround, Schwerpunkt oder âWeiÃ nichtâ) und wie oft du testen willst. âVorschlag erstellenâ legt Phasen, Orden und Testwochen an; danach stimmst du im Stapel fein ab. Wer lieber selbst plant, legt die Phasen wie bisher direkt an.

## [0.52.0] â 2026-10-14

### Neu
- Plan âº Lebensabschnitte: Beschreibe dein Jahr in Abschnitten mit eigenem Namen, LÃ¤nge (â / + Wochen) und Alltagslast, oder nimm die Vorlage Semester-Rhythmus. Dazu wÃ¤hlst du die Richtung des Jahres und ob du nach jeder Phase, zweimal im Jahr oder gar nicht testen willst.
- âKÃ¼nftige Phasen neu vorschlagenâ baut aus den Abschnitten Phasen und Orden. Ob ein Abschnitt einen langen Orden oder mehrere kÃ¼rzere bekommt, entscheidet, was deine Richtung am besten voranbringt. Kurze Abschnitte gehen in der Nachbarphase auf, gleich belastete Abschnitte hintereinander kÃ¶nnen durchlaufen. Laufende und vergangene Phasen bleiben.

## [0.51.3] â 2026-10-14

### Behoben
- Leise und Kein Platz: Eine schon festgehaltene Bestie ohne echte Zeit (auch mit 0 Sekunden) weicht jetzt, wenn sie nicht zum Tag passt, etwa Kobold mit Broad Jumps an einem Tag ohne Platz. Mit eingetragener Zeit bleibt sie, wie sie war.

## [0.51.2] â 2026-10-14

### GeÃ¤ndert
- Phasenkarten mit Symbolen statt Text: Balken fÃ¼r die Alltagslast, Koffer fÃ¼r viel unterwegs, â¶ lÃ¤uft, â empfohlen, â selbst gewÃ¤hlt, Lanzen fÃ¼r eine Testwoche am Ende.
- âTestwoche am Endeâ stellst du jetzt auf der Bearbeitungsseite ein; die Karte zeigt es nur an.
- Testwochen zeigen beim Antippen eine Vorschau mit den fÃ¼nf Cups; der Zusatztext auf der Karte entfÃ¤llt.

## [0.51.1] â 2026-10-14

### GeÃ¤ndert
- Phasenkarten: oben der Name der Phase mit Alltagslast, darunter der Orden mit âempfohlenâ, âgewÃ¤hltâ oder âlÃ¤uftâ, darunter der Zeitraum. Ordenssymbol und Testwochen-Symbol gleich groÃ und nie mehr unter den KnÃ¶pfen.
- Bearbeiten (Stift) Ã¶ffnet eine eigene Seite: Name, Alltagslast und unterwegs zuerst, dann die Ordenswahl mit Empfehlung, dann Teilen und Verbinden, unter âMehrâ Zeitraum, eigener Wochenplan und Schwerpunkt. Die Alltagslast lÃ¤sst sich nur noch dort Ã¤ndern.

## [0.51.0] â 2026-10-14

### Neu
- Plan als Stapel: Oben zeigt ein Band das Jahr mit Ordenssymbolen, Testwochen und heute. Darunter je Phase eine Karte: â / + Ã¤ndert die LÃ¤nge um eine Woche (alles danach rÃ¼ckt mit), âohne Testâ / âTestwoche am Endeâ schaltet die letzte Woche zur Testwoche, die Last lÃ¤sst sich antippen. Ein Tipp auf den Ordensnamen zeigt die Empfehlung und zwei Alternativen, âAlle Orden â¦â die ganze Liste. Unter â¯: Details, Phase bearbeiten, Teilen, Mit der nÃ¤chsten verbinden.
- â+ Phase anhÃ¤ngenâ setzt gleich den empfohlenen Orden.

### GeÃ¤ndert
- Testwochen entstehen nur noch aus der letzten Woche einer Phase. âDanach eine Woche einschiebenâ entfÃ¤llt; bestehende Testwochen bleiben.

## [0.50.1] â 2026-10-14

### GeÃ¤ndert
- Plan: Eine Phase antippen zeigt zuerst, was ihr Orden abbildet; âPhase bearbeitenâ ist der zweite Schritt.
- Plan: Die Jahresbalance ist zunÃ¤chst eingeklappt.

## [0.50.0] â 2026-10-14

### Neu
- Tagesanpassung âKein Platzâ: alles auf der Stelle. Farmer's und Suitcase Carry werden zum Marschieren auf der Stelle, Walking Lunges zu Reverse Lunges, Crawls zu Mountain Climbers; Bestien ohne Strecke (64 von 81). Fixierbar je Wochentag wie Kurz und Leise.

### GeÃ¤ndert
- Leise gilt jetzt auch fÃ¼r das Training selbst: Langhantel-Deadlift wird zum Romanian Deadlift, SprÃ¼nge zu KB Swings oder Goblet Squats, MedizinballwÃ¼rfe zu Woodchopper oder Push-Ups. Leise Bestien schlieÃen jetzt auch Langhantel vom Boden aus (33 von 81); Mountain Climbers und Swings bleiben erlaubt.

## [0.49.0] â 2026-10-14

### GeÃ¤ndert
- Leise: Statt die Bestie zu streichen oder zu verschieben, kommt eine leise Bestie, ohne SprÃ¼nge, Burpees, Split Lunges, Sprints und LÃ¤ufe (37 der 81 Bestien). Verschoben wird nur noch, wenn es fÃ¼r einen Bestienblock gar keine leise Fassung gibt.

## [0.48.4] â 2026-10-14

### GeÃ¤ndert
- Blockfolge vorschlagen: Die Wirkung steht jetzt als Satz da, etwa âDiese Ãnderung der Blockfolge fÃ¼hrt zu mehr Kraft und Erholung, aber weniger Kondition. Dein Jahr wird breiter: etwa 6 statt 5 von 8 Bereichen.â

## [0.48.3] â 2026-10-13

### GeÃ¤ndert
- Blockfolge vorschlagen: Statt âJahresbalance 0.78 â 0.64â steht dort jetzt âBreite Ã¼bers Jahr: etwa 5 von 8 Bereichen â etwa 4 von 8â, dazu, welche Bereiche gewinnen und verlieren (z. B. âmehr Kraft, weniger Konditionâ).

## [0.48.2] â 2026-10-13

### Behoben
- âBlockfolge vorschlagenâ reagiert etwa dreimal so schnell: Die Jahresbalance wird je Variante nur noch einmal berechnet. Der Vorschlag selbst bleibt gleich.

## [0.48.1] â 2026-10-13

### GeÃ¤ndert
- Leise: Passt die Bestie an keinem anderen Tag in die Zeit, paart die App dort Ãbungen zu Supersets und erlaubt hÃ¶chstens 5 Minuten mehr. Warum gepaart wurde, steht in den Details der Ãbung.

## [0.48.0] â 2026-10-13

### Neu
- Testwochen im Plan: bernsteinfarben hervorgehoben, mit eigenem Symbol (gekreuzte Lanzen und Schild).
- Leise: Die Bestie des Tages wandert auf einen anderen Tag dieser Woche, wenn dort Zeit ist, notfalls als kÃ¼rzere Klasse. Spontan nur auf die Tage danach, fixiert auf jeden Tag. Passt sie nirgends, entfÃ¤llt sie.

### GeÃ¤ndert
- Kurz und Leise fixierst du nur noch im Anpassen-MenÃ¼ der Einheit (âFÃ¼r jeden Freitag fixierenâ). âDeine Wocheâ zeigt fixierte Tage nur noch als Hinweis.

### Behoben
- Nach âLeiseâ lieÃ sich âIntensivâ nicht mehr wÃ¤hlen.

## [0.47.0] â 2026-10-13

### Neu
- Plan âº Deine Woche: Ort je Wochentag, gemerktes Kurz oder Leise und welche Einheit an welchem Tag lÃ¤uft, an einer Stelle. WÃ¤hlst du eine Einheit, die schon an einem anderen Tag steht, tauschen die beiden. Ersetzt âWochenplanâ und âEinheiten auf Tage verteilenâ im Setup.
- Ordenssymbole als dezentes Wasserzeichen hinter den Ordenskarten in Plan und Almanach.

### Behoben
- Eine eigene Verteilung der Einheiten ging verloren, wenn die Woche mehr Trainingstage als Einheiten hatte.

## [0.46.3] â 2026-10-13

### Intern
- Code aufgerÃ¤umt: Die Einheit ist in kleinere Dateien aufgeteilt (Satzkarte, Bestie, Warm-up/Cool-down, Inhalte), doppelte Helfer zusammengefÃ¼hrt, eine ungenutzte Funktion entfernt. FÃ¼r dich Ã¤ndert sich nichts.

## [0.46.2] â 2026-10-13

### GeÃ¤ndert
- Aschekurier-Logo sitzt direkt neben dem Ordensnamen. Auf schmalen Bildschirmen werden Name und WochenzÃ¤hler etwas kleiner, der ZÃ¤hler zeigt dann nur â3/10â.

## [0.46.1] â 2026-10-13

### Neu
- Setup âº Wochenplan: Neben jedem Trainingstag lassen sich Kurz und Leise direkt merken; die Kopfzeile zeigt, was gemerkt ist (z. B. âFr kurzâ).

## [0.46.0] â 2026-10-13

### Neu
- Tagesanpassung als vier Schalter unter â Anpassen: **Kurz Â· Leicht Â· Intensiv Â· Leise**. Kurz, Leicht und Leise lassen sich kombinieren, Intensiv steht allein.
- Kurz geht spontan: Nur die drei KernÃ¼bungen, die Tage danach gleichen aus. Am letzten Tag der Woche entfÃ¤llt der Ausgleich.
- Kurz und Leise lassen sich je Wochentag merken (âKurz jeden Freitagâ), Ã¼ber alle Phasen. Ein gemerkter Kurztag gleicht Ã¼ber die ganze Woche aus.

### GeÃ¤ndert
- Leicht ersetzt âDiese Woche â1 Satzâ und gilt nur fÃ¼r den Tag.
- Intensiv ersetzt âHeute viel Energieâ.
- Leise ersetzt den schweiÃfreien Ort: Wer einen Ort als schweiÃfrei markiert hatte, hat jetzt Leise an den Wochentagen dieses Orts gemerkt.
- Der Kurztag im Plan entfÃ¤llt; ein bestehender gilt weiter, bis du fÃ¼r einen Wochentag âKurzâ merkst oder ihn dort ausschaltest.

## [0.45.0] â 2026-10-13

### GeÃ¤ndert
- Orte haben keine Kategorie mehr (Studio, Zuhause, Unterwegs), nur einen Namen und ihr Equipment. Die App nimmt die Ãbung des Ordens, wenn das Equipment reicht, sonst die nÃ¤chste Variante aus dem Orden und erst dann einen Ersatz aus der Bibliothek. Getauschte Ãbungen gelten jetzt je Ort und sind Ã¼bernommen.
- Neu in der Ausstattung: Dip-Barren und Bauchroller. Bisher hat die Kategorie das stillschweigend angenommen; vorhandene Studio-Profile haben beides, Zuhause den Bauchroller. Ohne Barren wird aus Dips Ring Dip (mit Ringen) oder Chair Dip.
- Fehlen Weste und Scheiben, lÃ¤uft eine Ãbung mit Zusatzlast ohne Last, auÃer der Orden hat dafÃ¼r eine eigene Fassung.
- Der Aschekurier ist ein kleines Feder-Logo in der Ordenskarte auf âHeuteâ; Antippen Ã¶ffnet die Ausgabe, ein Punkt zeigt eine neue.
- Kurztag: Die Hinweiszeilen Ã¼ber der Einheit entfallen. Warum eine Ãbung einen Satz mehr hat, verschoben oder als Superset gepaart ist, steht in ihren Details (Dosis antippen).

## [0.44.0] â 2026-10-13

### Neu
- Erledigte Ãbungen klappen ein: Sind alle SÃ¤tze abgehakt und die RÃ¼ckmeldung gegeben (bei âZu schwerâ mit Zahl), wird die Ãbung nach gut zwei Sekunden zu einer schmalen, ausgegrauten Zeile mit Haken. Antippen Ã¶ffnet sie wieder.

### GeÃ¤ndert
- Warm-up und Cool-down: Bearbeiten ist jetzt ein Stift direkt neben der Ãberschrift.

## [0.43.1] â 2026-10-13

### Neu
- Hilfe âº Literatur: alle Quellen der App mit vollstÃ¤ndiger Angabe und Link, geprÃ¼ft am 13.10.2026. Ein Test stellt sicher, dass jede zitierte Studie in der Liste steht.

### GeÃ¤ndert
- Hilfe âKÃ¶rpergewicht zÃ¤hltâ: LiegestÃ¼tze brachten Ã¤hnliche KraftzuwÃ¤chse wie BankdrÃ¼cken; Ã¤hnliches Muskelwachstum zeigt nur die Studie mit vergleichbarer Belastung (Kikuchi & Nakazato, 2017). Vorher klang es, als belegten alle drei Studien beides.
- Smith: Quelle eindeutig benannt (Schoenfeld, Grgic et al., 2017, leichte vs. schwere Lasten).

## [0.43.0] â 2026-10-12

### GeÃ¤ndert
- Satzkarte aufgerÃ¤umt: konkrete Vorgabe (â3 Ã 13 Â· 25 kgâ) statt Bereich, Antippen eines Kreises heiÃt âZiel geschafftâ. Kein Zahlenfeld mehr pro Satz (auÃer AMRAP).
- RÃ¼ckmeldung mit fÃ¼nf Stufen: âZu schwerâ fragt die Wiederholungen im letzten Satz, âSehr leichtâ die Wiederholungen je Satz (vorbelegt mit Ziel + 2). Die Progression rechnet damit wie bisher.
- AufwÃ¤rmsatz als Kreis â0â vor den ArbeitssÃ¤tzen, die Dosis steht als Zeile unter der Vorgabe.
- Details auf Wunsch: Antippen der Vorgabe zeigt Bereich, letzte Einheit und den nÃ¤chsten Schritt.

## [0.42.5] â 2026-10-12

### GeÃ¤ndert
- ZurÃ¼ckgenommen: SatzknÃ¶pfe wieder in voller GrÃ¶Ãe, vier SÃ¤tze brechen wie zuvor um.

## [0.42.4] â 2026-10-12

### GeÃ¤ndert
- Bis zu vier SÃ¤tze stehen in einer Zeile (ab etwa 350 px Bildschirmbreite): Knopf und Feld werden etwas schmaler und teilen sich die Breite. Ab fÃ¼nf SÃ¤tzen wird wie bisher umgebrochen.

## [0.42.3] â 2026-10-12

### GeÃ¤ndert
- Assassin, Kraft A: Latzug und Rudern wieder 3 SÃ¤tze (Cable Chest Fly bleibt bei 4). Mit Kurztag am Dienstag bekommt der Montag dadurch keine ZusatzsÃ¤tze mehr, die Triceps Extension bleibt bei 3. Ausgleich ist nur noch der Dip am Schwert-Tag.
- Witcher, Kraft Kontrast: Seated Leg Curl 3 Ã 10â12 (zu Hause und unterwegs Nordic Curl Negative 5â8). Beinbeuger 7 statt 4 SÃ¤tze pro Woche.

## [0.42.2] â 2026-10-11

### GeÃ¤ndert
- AufwÃ¤rmsatz nur noch vor schweren MehrgelenksÃ¼bungen: Bereich beginnt bei hÃ¶chstens 10 Wiederholungen. KB Swings mit 15â20 bekommen keinen mehr, der AufwÃ¤rmsatz geht an die nÃ¤chste passende Ãbung derselben KÃ¶rperhÃ¤lfte.

## [0.42.1] â 2026-10-11

### GeÃ¤ndert
- Phasen mit hoher Alltagslast: Ziel ist jetzt etwa die HÃ¤lfte aller Ãbungen eines Tages an Maschine oder Kabel, nicht die HÃ¤lfte der freien. Was ohnehin gefÃ¼hrt ist, zÃ¤hlt mit. Maschinentage wie Assassin Kraft B bleiben dadurch unverÃ¤ndert (KB Swing und Bulgarian Split Squat bleiben frei).

## [0.42.0] â 2026-10-11

### GeÃ¤ndert
- Nie zwei Maschinen oder Kabel als Superset im Studio: weder beim Ausgleich fÃ¼r den Kurztag noch in den Orden-Dateien noch bei den gefÃ¼hrten Varianten in Phasen mit hoher Last. Maschine mit KÃ¶rpergewicht, Kurzhantel oder Kettlebell bleibt erlaubt. Die DatenprÃ¼fung meldet solche Paare kÃ¼nftig.
- Assassin, Kraft A: Latzug und Rudern je 2 statt 3 SÃ¤tze, Cable Chest Fly 4 statt 3. Mehr Brust, weniger RÃ¼cken. Mit Kurztag am Dienstag fÃ¤llt damit das Superset am Montag weg.
- Angepasste Paare: Smith (DB Lateral Raise statt Cable Lateral Raise), Troubadour (DB Overhead Triceps Extension statt Rope Pushdown), Witcher (DB Rear Delt Fly statt Reverse Pec Deck), Gladiator-Arm-Finisher (DB Biceps Curl statt Cable Curl).

### Behoben
- Kurztag-Bericht: fehlende SÃ¤tze mit halben SÃ¤tzen statt gerundet (â9,5 statt 10â statt â10 statt 10â).

## [0.41.1] â 2026-10-11

### Behoben
- Bestien wechselten mitten in der Einheit: Die Auswahl wurde bei jedem Klick neu berechnet und hing an Dingen, die sich wÃ¤hrenddessen Ã¤ndern kÃ¶nnen (ZeitschÃ¤tzung, eigenes Warm-up, Daten-Update, Zeiten anderer Bestien). Jetzt werden die Bestien beim ersten Eintrag oder Start der Stoppuhr festgehalten. Neu gewÃ¤hlt wird nur nach einer bewussten Anpassung (Ort, â1 Satz, viel Energie, kein Laufen), und auch dann nur Bestien, fÃ¼r die noch keine Zeit steht.

## [0.41.0] â 2026-10-11

### Neu
- Equipment: âLiegestÃ¼tzgriffe oder Yoga-BlÃ¶ckeâ. Deficit Push-Ups gibt es nur noch, wo Griffe, BlÃ¶cke, Ringe oder Kurzhanteln da sind. Sonst Banded Push-Up (neu in der Bibliothek), ohne Band normale Push-Ups mit einem Satz mehr. Gilt in allen Orden, auch fÃ¼r Leiterstufen.

### Behoben
- Box Jumps prÃ¼fen jetzt, ob am Ort eine Box steht.

## [0.40.1] â 2026-10-11

### Neu
- Black-Roll-Ãbungen im Katalog zum HinzufÃ¼gen: Warm-up kurz und zÃ¼gig (30 s: Waden, Oberschenkel vorn, Adduktoren, GesÃ¤Ã, Latissimus, FuÃsohle, Brust mit Ball), Cool-down langsam (45â60 s: zusÃ¤tzlich Beinbeuger, BrustwirbelsÃ¤ule, Unterarme mit Ball).

### GeÃ¤ndert
- Assassin: Dip zu Hause als Ring Dip (6â10), unterwegs weiter Deficit Push-Up.

## [0.40.0] â 2026-10-11

### Neu
- Warm-up und Cool-down anpassen: In der Einheit unter ââ Bearbeitenâ Ãbungen entfernen (â) oder aus dem Katalog hinzufÃ¼gen. Gilt dauerhaft fÃ¼r diesen Tag des Ordens, die ZeitschÃ¤tzung folgt. ZurÃ¼cksetzen auf die Vorgabe jederzeit mÃ¶glich.
- âHeute viel Energieâ unter â Anpassen: Bestien eine Klasse lÃ¤nger (Tageslimit +15 Minuten), SchwertÃ¼bungen +1 Satz. Kraft, Hypertrophie und Ausdauer bleiben unverÃ¤ndert. Finisher-Pools und Zwischenwert-Bestien bleiben, wie sie sind.

### GeÃ¤ndert
- Assassin, neue Fassung: KB Swing statt Cable Pull-Through, Bulgarian Split Squat statt Leg Extension (auch im Gym), Dip statt Rope Pushdown (zu Hause und unterwegs Deficit Push-Up), Ab Crunch Machine statt Rope Crunch. Laufende Phasen Ã¼bernehmen sie im Plan Ã¼ber âÃbernehmenâ.
- Neu in der Bibliothek: Ab Crunch Machine.

## [0.39.0] â 2026-10-11

### Neu
- Zusatzlast nach der Wiederholungsgrenze: Ãbungen ohne Gewicht steigen bis 30 (Nacken, Schienbein, Waden), 25 (Rumpf, Beine) oder 20 Wiederholungen (OberkÃ¶rper). Danach dieselbe Ãbung mit Weste oder GÃ¼rtel, neuer Bereich (15â20, 12â15 oder 8â12), Steigerung wie bei Hanteln. Leitern wechseln nach der letzten Stufe. Ohne passende Last am Ort geht es mit Wiederholungen weiter.
- Zusatzlast nimmt alles, was sich umhÃ¤ngen lÃ¤sst: Scheiben, Weste, Kurzhanteln oder Kettlebells.

### GeÃ¤ndert
- Eine Ãbung je Bewegung: âBack Squat Top-Satzâ, âDeadlift Top-Satzâ, âKB Swing, schwerâ, ââ¦ + Westeâ und âWeighted Pull-Up/Chin-Up/Dipâ sind mit der GrundÃ¼bung zusammengefÃ¼hrt. Die Dosierung steht im Slot, die Zusatzlast ist eine Eigenschaft. Gewichte, Verlauf und 1RM wandern mit.
- Bibliothek: 244 statt 254 Ãbungen; âDipâ (Barren) ist neu als GrundÃ¼bung.

## [0.38.1] â 2026-10-08

### Behoben
- Wiederholungs-Progression ohne Gewicht (z. B. Neck Curl 15â25): Das nÃ¤chste Ziel zÃ¤hlt jetzt vom Geschafften statt vom alten Ziel. 2 Ã 20 bei Ziel 15 ergibt 21 statt 16. âSehr leichtâ +2, âSchwerâ hÃ¤lt. Bereits gespeicherte Ziele werden in der Anzeige nachgezogen.

## [0.38.0] â 2026-10-07

### Neu
- Weibliche Ordensnamen, wenn im Profil âweiblichâ eingetragen ist: Queen, Huntress, Gladiatrix, Trobairitz, Dame, Conqueress, Arlecchina und Amazon (statt Witcher). Die Ã¼brigen Namen sind neutral. Unter Setup âº Profil lÃ¤sst sich die Grundform wÃ¤hlen.

## [0.37.0] â 2026-10-07

### Neu
- Phasen behalten ihren Orden-Stand: Ab Start lÃ¤uft eine Phase mit der Fassung des Ordens von diesem Tag. Ãndert ein Update den Orden, steht im Plan âNeue Fassung verfÃ¼gbarâ, mit âÃbernehmenâ gilt sie auch fÃ¼r die laufende Phase.
- Durchklick-Tests im Browser (Playwright), bei jedem Push in der CI: Einheit abschlieÃen, freie Jagd mit Rundentracker und âWieder aufnehmenâ, Kurztag, Sicherung speichern und laden, Seitenwechsel im Warm-up, schweiÃfreier Ort.
- Alte DatenstÃ¤nde (0.1, 0.20, 0.30) als feste TestfÃ¤lle: Laden, Plan, Einheiten, Flugblatt, Volumen und Export/Import laufen.
- Normen fÃ¼r Frauen ergÃ¤nzt: Beinpresse (20â49 Jahre, Kategorien) und 500 m Rudern (30â39, nur Orientierung). Jede Norm fÃ¼r MÃ¤nner hat jetzt ein GegenstÃ¼ck.

### GeÃ¤ndert
- Hilfe: Almanach, AufwÃ¤rmsÃ¤tze, Rundentracker, freie Jagd, Finisher, Kurztag, schweiÃfreier Ort, Seitenwechsel, eingefrorene Phasen.

### Behoben
- Freie Jagd: Eine Zeit von 0 s (sofort abgehakt) wurde nicht eingetragen.

## [0.36.0] â 2026-10-07

### GeÃ¤ndert
- Bestien nach Kuratierung: neue Ãbungen, Runden und Startwerte bei Aufhocker, Fliegender HollÃ¤nder (ohne Handstand), Golem, Huldra, Klabautermann, Kobold, Krampus, Mittagsfrau, Nachtkrapp, Sylphe, Waldschrat, Wechselbalg, Wila, Huma, Humbaba, Kusarikku, Peri, Qarin, Roch (Band), Sirrusch (Langhantel) und Zahhak. Zwerg braucht die Stange.
- Tiamat ist jetzt reines KÃ¶rpergewicht und heiÃt als Nordbestie Fafnir.
- Kurzformen: Leitern behalten die ersten Stufen (16/12/8/4 â 16/12), Buy-in und Buy-out bleiben, gekÃ¼rzt wird der Innenteil. Bestien mit zwei Runden lassen sich auf eine kÃ¼rzen. Einzelne Bestien sind als nicht kÃ¼rzbar markiert.

## [0.35.0] â 2026-10-07

### Neu
- Kurztag (Plan âº Phase bearbeiten): Ein Tag lÃ¤uft nur mit drei KernÃ¼bungen. Die App prÃ¼ft das Wochenvolumen je Muskel: Aufbau-Muskeln bleiben an der unteren Grenze des Volumenbereichs, alle anderen bei der Erhaltung (4 SÃ¤tze). Leidet nichts, bleiben die anderen Tage unverÃ¤ndert. Sonst gleichen sie aus: +1 Satz an passenden Ãbungen, weggefallene KernÃ¼bungen wandern auf einen anderen Tag, Supersets halten das Zeitlimit. Was nicht ganz reicht, steht offen da.
- KernÃ¼bungen sind in allen Orden markiert.

### GeÃ¤ndert
- StandardlÃ¤nge statt fester Kurztage: Assassin Dienstag ist jetzt âOberkÃ¶rper und GesÃ¤Ãâ (45 Min, mit SchrÃ¤gbank-Brustpresse, Pushdown und Hip Thrust Maschine), Gladiator Dienstag âArme und Schulternâ (40 Min), Witcher Dienstag heiÃt âArme und Schulternâ. Der bisherige kurze Dienstag entsteht Ã¼ber den Kurztag.

## [0.34.0] â 2026-10-07

### Neu
