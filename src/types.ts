/* Datenmodell von Order. Die JSON-Dateien in /data folgen genau diesen Typen.
   Wer eine Orden-Datei von Hand bearbeitet, findet hier, welche Felder es gibt. */

export type Tier = "gym" | "home" | "reise";
export type Prog = "double" | "weight" | "reps" | "hold" | "minutes" | "ladder" | "topset" | "none";
export type SlotKind = "strength" | "hold" | "timer" | "interval";
export type Goal =
  | "hypertrophy" | "strength" | "power" | "speed" | "conditioning" | "endurance"
  | "fatloss" | "skill" | "mobility" | "wellbeing" | "test";
export type Load = "high" | "medium" | "low";
export type BeastClass = "plage" | "bestie" | "ungeheuer" | "uralte" | "verfluchte";
/** Kalorien-Modus eines Mesozyklus-Teils (Baustein „Kalorien-Layer“): Nutzerangabe, die App prüft nur die Verträglichkeit */
export type Kcal = "deficit" | "maintenance" | "surplus";

/** Ersatz-Übung für eine Equipment-Stufe. Als Text nur der Name, als Objekt mit abweichender Dosis. */
export interface Choice {
  name: string;
  /** Mit Zusatzlast (Weste oder Gürtel, austauschbar) */
  load?: "plate";
  reps?: string;
  sets?: number;
  prog?: Prog;
  hold?: number;
  kind?: SlotKind;
  /** Kuratierte Notfalllösung statt einer gleichwertigen manuellen Tauschoption */
  emergency?: boolean;
  /** Nur Aktivierung/Mobilität, ausdrücklich nicht lastgleich */
  activation?: boolean;
  /** Wiederholungen ×Faktor für gleichen Reiz mit leichterer Ersatzübung (1.87, z. B. Pike statt Wall HSPU) */
  scale?: number;
}

/** Eigene Übung (2.5): Gerät und Muskeln (1 = Hauptmuskel, 0,5 = mitbeteiligt); Sporttermin mit Anstrengung 1–3 */
export interface OwnExercise { equip: Equip; muscles: Record<string, number>; sport?: 1 | 2 | 3 }
export interface OwnItem { id?: string; name: string; sets: number; reps?: string; hold?: number; rest?: number; /** Steigerung durch die App (sonst bestimmt sie der Trainer) */ progress?: true; note?: string }
/** Einheit von außen im Freelancer (2.5; seit 2.9 aus dem Interview). `sport` = grob (Dauer und Schwerpunkt), `training` = mit Übungen */
export interface OwnUnit {
  id: string; name: string; day: Weekday; kind: "training" | "sport"; items: OwnItem[]; minutes?: number; effort?: 1 | 2 | 3;
  /** Einheiten derselben Quelle, etwa vier Tage Kernwerk (2.9) */ group?: string;
  /** Grob (2.9): Gewichte je Achse. Fehlt bei älteren Sportterminen, dann zählt die Anstrengung */ axes?: Partial<Record<AxisId, number>>;
  /** Grob (2.9): belastete Muskeln, 1 stark, 0,5 etwas */ muscles?: Record<string, number>;
  /** Übungen sind bekannt, abgehakt wird nur die Einheit (2.9). Grobe Einheiten hakt man immer so ab */ tick?: true;
  /** Warm-up und Cool-down der App */ prep?: boolean;
  /** Auffüllen (2.8): bis zu so vielen Minuten ergänzt die App ein oder zwei Übungen. Fehlt: nichts dazu */ fill?: number;
}
export interface OwnPlan { units: OwnUnit[]; /** höchstens zwei, das erste zählt mehr */ goals: AxisId[]; /** Trainingstage beim Einrichten */ days: Weekday[]; /** Ziele von der App gewählt: was neben den Einheiten von außen zu kurz kommt (2.9) */ auto?: true }

export interface Slot {
  /** Feste Einheit (2.5): genau diese Übung, kein Ersatz, keine Kürzung */
  fixed?: true;
  /** Keine Steigerung durch die App: Gewicht vom letzten Mal, Wiederholungen wie eingetragen */
  steady?: true;
  /** Bleibt an seinem Tag (2.0.3): Der Ausgleich zwischen den Tagen verschiebt die Übung nicht */
  pin?: true;
  /** Stabile Kennung. Historie und Gewichte hängen daran (plus Übungsname). */
  id: string;
  /** Mit Zusatzlast (Weste oder Gürtel, austauschbar): gilt für die Übung des Slots, nicht für Alternativen mit eigenem Namen */
  load?: "plate";
  /** Anpassung durch die App (z. B. Kurztag-Ausgleich); nur in den Details der Übung sichtbar */
  why?: string[];
  /** Kernübung des Ordens: bleibt am Kurztag, fällt sie weg, wandert sie auf einen anderen Tag */
  core?: boolean;
  /** Geführt bei hoher Last (1.50): „never“ bleibt immer frei, „high“ wird bei hoher Last immer geführt — auch als
      schwerer Partner im Kontrast. Ohne Angabe entscheidet die Hälfte-Regel (guidedKeys). */
  guided?: "never" | "high";
  /** Übung auf Stufe gym (Studio). */
  name: string;
  /** Pool-Stelle (2.0): Bewegungsaufgabe aus pools.json. Die Übung `name` führt den Pool an, danach kommen seine Mitglieder */
  pool?: string;
  /** Rangliste der Phase für diese Pool-Stelle (aus `PlanBlock.fill`, nicht in Ordensdateien) */
  ranked?: string[];
  /** Ersatz zuhause. Fehlt: wie gym. null: entfällt. */
  home?: string | Choice | null;
  /** Ersatz unterwegs. Fehlt: wie home. null: entfällt. */
  reise?: string | Choice | null;
  sets?: number;
  /** "8-10", "12", "AMRAP", "AMRAP-2", "10/Seite", "6×20 m" */
  reps?: string;
  prog?: Prog;
  /** Pause nach dem Satz in Sekunden */
  rest?: number;
  kind?: SlotKind;
  /** Sekunden je Satz bei kind "hold" */
  hold?: number;
  /** Minuten bei kind "timer" */
  minutes?: number;
  /** Obergrenze für prog "minutes" oder "hold" */
  max?: number;
  /** Steigerung für reps/hold/minutes (Wdh, s, min) oder Anzahl Gewichtsstufen bei topset */
  step?: number;
  interval?: { work: number; rest: number; rounds: number };
  /** Feste AMRAP-Zeit in Sekunden; die Wiederholungen werden nach dem Timer eingetragen */
  amrapSeconds?: number;
  /** Vorhandener Messpunkt, der bei Fälligkeit dieselbe Leistung mitnutzt */
  checkpoint?: string;
  /** Variantenleiter von leicht nach schwer. Der Slot startet auf Stufe 0. */
  ladder?: string[];
  /** AMRAP nur zum Einmessen (1.52, lineare Progression): einmal so viele wie gehen, danach eine feste Zahl
      (der schwächste Satz), gesteigert wie gewohnt (ok +1, sehr leicht +2, schwer hält) */
  calibrate?: boolean;
  /** Nur in A- oder B-Einheiten. Seit 1.71 je Tag nach erledigten Einheiten (`rotationLetter`), nicht nach Kalenderwoche */
  rotation?: "A" | "B";
  note?: string;
  /** Dosis ist ein Vorschlag, noch nicht bestätigt */
  proposal?: boolean;
  /** Lernweg (2.3): Stufen von leicht nach schwer, `from` = früheste Woche (`lernweg.ts`) */
  stages?: { name: string; from?: number; sets?: number; reps?: string; note?: string }[];
  /** Erst ab dieser Blockwoche freigeschaltet */
  gate_week?: number;
  /** Satzende (1.10): der letzte Satz läuft verlängert — Myo-Reps, Drop-Set (Gewicht runter) oder mechanischer Drop
      (leichtere Variante, chain). Entfällt in Entlastungswochen und bei hoher Alltagslast an Kernübungen. */
  finish?: Finish;
  /** Cluster-Satz (1.11): jeder Satz in Portionen von `size` Wiederholungen mit `rest` Sekunden dazwischen.
      Gleiche Anpassung wie normale Sätze, aber weniger Ermüdung und schnellere Wiederholungen (Davies et al., 2021).
      when "high": nur in Phasen mit hoher Alltagslast. */
  cluster?: { size: number; rest: number; when?: "high" };
  /** Mechanischer Dropsatz (1.69): jeder Satz ist die ganze Kette, ohne Pause von Variante zu Variante, jeweils bis es nicht
      mehr geht; ein Gewicht für die Kette. Der Slot-Name ist das erste Glied. */
  chain?: string[];
}

export type FinishKind = "myo" | "drop" | "mech";
export interface Finish { kind: FinishKind; chain?: string[] }

export type Block =
  | { type: "single"; slot: Slot; rotation?: "A" | "B"; /** Baustein des Sockels (1.99): Skill-Erhalt, Grundmuster oder Reps for Time */ keep?: "skill" | "base" | "rft" }
  | {
      type: "superset"; label?: string; slots: Slot[]; rest?: number; rotation?: "A" | "B";
      /** Pause zwischen den Übungen (2.1), Sekunden: bei zwei Grundübungen im Wechsel 30 */
      between?: number;
      /** Selbst gekoppelt (1.59.1): bleibt zusammen, auch wenn die Weste es sonst auseinandernähme */
      own?: boolean;
      keep?: "skill" | "base";
      /** Beide Übungen an derselben Kabelstation (gleiche Höhe, gleicher Griff): darf trotz zwei Kabeln ein Superset sein */
      sameStation?: boolean;
      /** Statt des Supersets eine Bestie aus diesem Pool, wenn eine zum Ort passt (sonst bleibt das Superset). only: nur in A- oder B-Wochen */
      finisher?: { pool: string[]; classes?: BeastClass[]; only?: "A" | "B"; note?: string };
    }
  | { type: "contrast"; heavy: Slot; explosive: Slot; transfer?: number; rest?: number; rotation?: "A" | "B" }
  | {
      type: "beast"; id: string; classes?: BeastClass[]; pool?: string[];
      /** Nur aus dem Pool, ohne Ausweichen auf den allgemeinen Pool (Finisher statt Superset) */
      strict?: boolean;
      benchmark_every?: number; note?: string; rotation?: "A" | "B";
      /** "easy": ruhiges Grundlagentempo, zählt nicht für die Bestzeit */
      pace?: "easy";
      /** Auffüllen (1.50; seit 1.68 Standard für alle, `false` schaltet ab): Bedarf geht vor Abwechslung — die Bestie, die die
          Lücken der Woche (Rumpf eingeschlossen) am besten schließt, nur nie dieselbe wie letzte Woche */
      fill?: boolean;
      /** Wahl auf der Karte (1.51): statt der Bestie diese ruhige Einheit (z. B. 30 Min lockere Grundlage) */
      alt?: Slot;
      /** Cardio-Erhalt (1.93): lange Fahrtspiel-Bestie statt der Wochenbestie; das Tagesbudget kürzt sie nicht */
      cardioKeep?: true;
      /** Harte Einheit des Sockels (1.98): mindestens fünf Minuten auf Zeit */
      hardKeep?: true;
      /** Grundlage nach einem Ausdauer-Messpunkt (1.96): kürzer, damit das Wochenvolumen gleich bleibt */
      testShort?: true;
    }
  | { type: "module"; module: WeaponModule | "flow" | "sharpen" | "call" | "run"; variant: string; fallback?: Slot; /** Ohne Schwert und Stock: dieser geführte Flow (flows.json) statt `fallback` */ fallbackFlow?: string; rotation?: "A" | "B"; /** Kurztag: nur die erste Hälfte der Übungen */ short?: true; /** Manueller Skill-Schwerpunkt: vorhandene Skill-Dosis auf drei Sätze vertiefen */ deep?: true; /** Kensei-Pilot (1.83): Domäne des globalen Vier-Wochen-Speed-Zyklus */ speedDomain?: SpeedDomain }

/** Die drei Waffen-Module mit Lernweg: Messer, Langschwert, Stab (Stock reicht). */
export type WeaponModule = "sword" | "longsword" | "stab";

export interface Role {
  /** Feste Einheit des Freelancers (2.5): Die App ändert sie nicht; `prep` = mit Warm-up und Cool-down; `tick` = nur die Einheit abhaken (2.9);
      `axes` und `sets` = Anteile und geschätzte Sätze einer groben Einheit, deren Inhalt die App nicht kennt */
  own?: { prep: boolean; tick?: true; axes?: Partial<Record<AxisId, number>>; sets?: Record<string, number> };
  name: string;
  location: Tier;
  minutes: number;
  /** Obergrenze des Tages in Minuten (Zeitbudget der Bestie), sonst Dauer bzw. Richtwert des Ordens */
  cap?: number;
  /** Eine verlegte Bestie kommt nur hierher, wenn kein anderer Tag offen ist (2.0.6) */
  beast_last?: true;
  /** Tag für das lange Fahrtspiel (2.2), wenn die Automatik falsch läge, z. B. bei Orden voller Schnellkrafttage */
  cardio_day?: true;
  /** Festes Reps for Time am Ende des Tages (2.1); ersetzt in dieser Woche das automatische */
  rft?: { name: string; reps: number };
  /** Listen aus data/modules/correctives.json */
  warmup?: string[];
  cooldown?: string[];
  blocks: Block[];
  optional?: boolean;
  note?: string;
  /** Eigene Änderungen an Warm-up und Cool-down (aus AppState.drillEdits, nicht in den Orden-Dateien) */
  drillEdit?: DrillEdits;
  /** Fällt aus (Woche verdichten): was wohin gewandert ist */
  /** Fester Tag der Zwei-Tage-Form (1.88), wenn die Woche zwei Trainingstage hat */
  twoForm?: boolean;
  /** Fassung aus der Wochenrechnung ab 1.99 (Sockel, Supersets, Ausgleich zwischen den Tagen) */
  even?: true | number;
  skipped?: { moved: string[]; dropped: string[]; unresolved: string[]; /** Zwei-Tage-Woche: Hinweis und die Rolle, an der sie eingestellt ist */ note?: string; by?: string };
  /** Skill-Orden (1.68): Stern-Dimensionen dieses Tages für die Skill-Karte (höchstens zwei); fehlt: die schwächste */
  skillDims?: ("push" | "pull" | "legs" | "control")[];
}

/** Warm-up (wu) und Cool-down (cd): entfernte und hinzugefügte Übungen (Drill-Ids) */
export interface DrillEdit { off: string[]; add: string[] }
export type DrillEdits = { wu?: DrillEdit; cd?: DrillEdit };

export type OrderClass = "muskel" | "kraft" | "athletik" | "kondition" | "ausdauer" | "skill" | "beweglichkeit" | "wohlbefinden" | "mischung";
export const ORDER_CLASS_LABEL: Record<OrderClass, string> = { muskel: "Muskel", kraft: "Kraft", athletik: "Athletik", kondition: "Kondition", ausdauer: "Ausdauer", skill: "Skill", beweglichkeit: "Beweglichkeit", wohlbefinden: "Wohlbefinden", mischung: "Mischung" };

export interface Focus {
  /** Schwert als zweite Skill-Karte (2.4): einmal pro Woche Lernweg-Stufe plus Ansage */
  sword_star?: true;
  /** Muskeln im Aufbau (2.3), alle anderen laufen auf Erhalten; fehlt: alle im Aufbau, wenn das Ziel Muskel oder Kraft ist */
  focus_muscles?: string[];
  schema: 1;
  /** Dosis je Achse (1.22): überschreibt, was aus den Zielen folgt (progress | soft | maintain) */
  dose?: { muscle?: "progress" | "soft" | "maintain"; cardio?: "progress" | "soft" | "maintain" };
  id: string;
  name: string;
  tagline: string;
  description: string;
  goals: { primary: Goal; secondary: Goal[] };
  /** Klassifikation (1.50, Friedrich): genau ein Primär- und ein Sekundärziel. Steuert, welche Schwerpunkte der Orden
      schon selbst abdeckt (ausgegraut) und die Bestienregel für Muskel- und Kraft-Orden. */
  class?: { primary: OrderClass; secondary?: OrderClass };
  /** Bewusster Hybrid (1.56, Reinheits-Audit): trägt mehrere Achsen zu ähnlichen Teilen und nimmt am Reinheits-Gate
      (Hauptachse ≥ 40 %, eine Nebenachse) nicht teil. Monk, Troubadour, Gladiator, Conqueror (Audit) und Acrobat
      (Körperkunst: Skill mit muskulären und konditionellen Voraussetzungen). */
  hybrid?: boolean;
  nutrition: "deficit" | "maintenance" | "surplus" | "any";
  load_fit: Load;
  level: string;
  session_min: number;
  /** Weibliche Fassung des Namens (King → Queen), sonst gilt name */
  name_w?: string;
  weeks: { min: number; max: number };
  /** Letzte Blockwoche ist Testwoche */
  test_week?: boolean;
  /** Explizite Testwochen (Blockwoche, 1-basiert) */
  test_weeks?: number[];
  /** Wochen mit −1 Satz */
  deload_weeks?: number[];
  /** Nach harten Tagen Feeling Scale abfragen und nächste Bestie anpassen */
  affect_rule?: boolean;
  /** Hat der Orden eine brauchbare Reise-Variante? */
  travel: boolean;
  modules?: string[];
  successors?: string[];
  sources?: string[];
  /** Nur von Hand wählbar, nie vorgeschlagen (2.5, Freelancer) */
  manual?: true;
  /** Auf Halde (2.7): bleibt für Verlauf und schon gesetzte Phasen, ist aber nicht wählbar */
  shelf?: true;
  /** Rollen je Zahl der Trainingstage (2.5, vom Freelancer erzeugt, nicht in Ordensdateien) */
  byDays?: Record<number, string[]>;
  week_4: string[];
  week_3: string[];
  /** „Diese Woche nur zwei Tage“ (1.73): eigene Zwei-Tage-Form des Ordens, Tag 1 und Tag 2. Nur halten, nicht aufbauen. */
  two_day?: Role[];
  /** Harlequin: je Woche ein anderer Orden, in dieser Reihenfolge */
  medley?: string[];
  roles: Record<string, Role>;
  /** Hohe Alltagslast: Rollen, die in ungeraden (odd) bzw. geraden (even) Phasenwochen an die Stelle der gleichnamigen Rolle treten */
  high_load?: { note: string; odd?: Record<string, Role>; even?: Record<string, Role> };
}

export type Equip =
  | "barbell" | "dumbbell" | "kettlebell" | "cable" | "machine" | "smith" | "plate" | "vest"
  | "band" | "bodyweight" | "cardio" | "skill" | "sandbag" | "other" | "none";

export interface Exercise {
  equip: Equip;
  /** Ohne Gewicht, aber mit Zusatzlast steigerbar: nach der Wiederholungsgrenze geht es mit Weste oder Gürtel weiter */
  weighted?: boolean;
  /** Zusatzlast wird gehalten (Scheibe vor der Brust), nicht getragen: zwingt kein Superset auseinander (1.59.1) */
  held?: boolean;
  /** Laufen: kann für einen Tag gegen eine Bestie getauscht werden */
  run?: boolean;
  /** Zusätzlich nötig, z. B. "bar" (Klimmzugstange), "rings", "bench", "rower", "box" */
  needs?: string[];
  /** Geht die Übung am Ort nicht: diese stattdessen, in dieser Reihenfolge (sets: zusätzliche Sätze).
      Direkte verfügbare Einträge haben Vorrang vor der rekursiven Vertiefung; Ketten werden zyklussicher geprüft. */
  instead?: Choice[];
  /** Laut (Sprünge, Langhantel vom Boden, Würfe): an Leise-Tagen ersetzt */
  loud?: boolean;
  /** Braucht Strecke (Lunge Walk, Crawl, Carry, Weitsprung): an Tagen ohne Platz ersetzt */
  space?: boolean;
  desc?: string;
  /** Eigene Wiederholungsgrenze (sonst nach Hauptmuskel), danach mit Zusatzlast im Bereich loadedReps (1.51.3) */
  repCap?: number;
  /** Je Seite gleich viele (Archer-Varianten): Wiederholungen immer gerade, Steigerung +2 (1.51.10) */
  perSide?: boolean;
  loadedReps?: string;
  /** Achsen der Übung (1.68), gewichtet, Summe 1; fehlt: Zuordnung nach Name und Wiederholungen */
  axes?: Partial<Record<AxisId, number>>;
}

export interface Beast {
  id: string;
  /** Nie kürzen (auch wenn die Runden es zuließen) */
  noShort?: boolean;
  /** Fahrtspiel (1.93): ruhiges Grundtempo mit kurzen Spitzen, nur für den Cardio-Erhalt, ohne Bestzeit */
  fahrtspiel?: true;
  name: string;
  orig: string;
  rounds: number;
  minutes: number;
  equipment: string[];
  work: string;
  /** Lastbestie: fester Timecap in Minuten */
  cap?: number;
  /** Lastbestie: Startwert, bis es eigene Werte gibt (Gewicht je Hantel bzw. Band) */
  start?: { kg?: number; band?: string };
  /** mutiert: Skills, deren Übungen durch leichtere ersetzt sind */
  hexed?: string[];
  /** Doppel oder Triple: dieselbe Bestie k-mal am Stück, ohne Pause, mit eigener Bestzeit */
  repeat?: number;
  /** Serie: zwei Bestien hintereinander, jede Zeit zählt für ihre Bestie */
  parts?: { id: string; name: string; rounds: number; work: string; times: number }[];
}

/** Warm-up-, Cool-down- und Modul-Übung */
export interface Drill {
  id: string;
  name: string;
  mode: "hold" | "reps" | "activity";
  value: number;
  sets?: number;
  /** Beidseitig: Links/Rechts. Oder eigene Beschriftungen, z. B. ["vorwärts","rückwärts"] */
  sides?: boolean | string[];
  rotation?: "A" | "B";
  /** Steigerung pro Blockwoche (z. B. +5 s) bis max */
  weekly_step?: number;
  max?: number;
  /** Sekunden pro Wiederholung, nur für die Zeitschätzung (Flows) */
  rep_s?: number;
  /** Vorhandene Übung aus dem Exercise-Katalog: Name und Techniktext kommen von dort, die Verfügbarkeit wird vor der Auswahl geprüft. */
  exerciseRef?: string;
  /** Ausrüstung für Warm-up/Cool-down (roll: Black Roll, ball: Black-Roll-Ball); fehlt sie, gilt instead oder die Übung fällt weg */
  needs?: ("roll" | "ball" | "sprint")[];
  instead?: Drill;
  note?: string;
  desc?: string;
}

/* ---------------- Nutzerdaten ---------------- */

export interface EquipmentProfile {
  id: string;
  name: string;
  /** Alt (bis 0.44): Kategorie Studio/Zuhause/Unterwegs; wird beim Laden entfernt */
  tier?: Tier;
  dumbbells: number[];
  kettlebells: number[];
  barbell: { bar: number; smallestPlate: number } | null;
  cableStep: number;
  machineStep: number;
  vest: number[];
  /** Sandsäcke (kg); leer oder fehlt = beliebig in 5-kg-Schritten */
  sandbags?: number[];
  /** Gewichtsplatten ohne Stange (kg, 1.51.16), z. B. für Plate Cocoon oder als Gürtellast. Fehlt oder leer: keine — Langhantel-Scheiben zählen mit. */
  plates?: number[];
  bands: string[];
  has: { bar: boolean; rings: boolean; /** Schlingentrainer (1.60), meist niedrig verankert: ersetzt Ringe für Rudern und Stütz-Übungen, nicht fürs Hängen */ trx?: boolean; bench: boolean; rower: boolean; bike: boolean; box: boolean; sandbag: boolean; cable: boolean; machines: boolean; medball: boolean; sword: boolean; handles: boolean; dip: boolean; wheel: boolean; run: boolean; sprint: boolean; /** Ausdrücklich bestätigte, rutschfeste Wendestrecke für 5-10-5 oder Shuttle (1.83) */ turns?: boolean; rope: boolean; roll?: boolean; ball?: boolean; /** Freie Wand für Handstand an der Wand (1.87); fehlt: vorhanden */ wall?: boolean; /** Multipresse (1.38); fehlt: vorhanden, wenn das Profil Maschinen hat */ smith?: boolean; /** Bänder (1.48): abhakbar; fehlt: vorhanden, wenn Stärken eingetragen sind */ bands?: boolean; /** Brustgurt für die Pulsmessung (1.67); fehlt: keiner. Ohne ihn kein Pulstest. */ hrStrap?: boolean; /** Hochsprunganlage (1.95); fehlt: keine */ highjump?: boolean };
  /** Alt (bis 0.45): Schweißfrei am Ort; wird beim Laden zu „Leise“ an den Wochentagen dieses Orts */
  sweatFree?: boolean;
  /** Stationen weit auseinander (Studio): keine Bestien, die Laufband/Rudergerät mit Stange, Ringen, Langhantel oder Kasten mischen. Fehlt: ja, wenn das Profil Maschinen hat. */
  spread?: boolean;
  /** Nur zur Laufzeit: Leise an diesem Tag (leise Bestien und Übungen, kein Laufen, keine Intervalle, kurzes Warm-up) */
  quiet?: boolean;
  /** Nur zur Laufzeit: Kein Platz an diesem Tag (Bestien und Übungen ohne Strecke) */
  tight?: boolean;
}

/** Bänder im Profil (1.48): abgehakt (oder alt: Stärken eingetragen) und mindestens eine Stärke */
export const hasBands = (p: Pick<EquipmentProfile, "has" | "bands">): boolean => p.has.bands !== false && p.bands.length > 0;

export interface Section { id: string; name: string; start: string; end: string; load: Load; travel?: boolean }

export interface PlanBlock {
  /** Freelancer (2.5): feste Einheiten und Ziele dieser Phase */
  own?: OwnPlan;
  id: string;
  focusId: string;
  start: string; // ISO-Datum, Montag
  end: string;
  label: string;
  load: Load;
  travel: boolean;
  /** Stand der Orden-Daten zu Beginn der Phase: Änderungen an den Orden gelten erst ab der nächsten Phase oder nach „übernehmen“ */
  frozen?: { at: string; foci: Record<string, Focus>; /** Einheiten, die beim Übernehmen einer neuen Fassung schon erledigt waren (2.0.2) */ before?: string[] };
  /** Ranglisten der Pool-Stellen, beim Start der Phase gebildet (2.0): Slot-Id → Übungen in Reihenfolge */
  fill?: Record<string, string[]>;
  /** Kurztag: diese Rolle nur mit drei Kernübungen, die übrigen Tage gleichen aus, wenn das Ziel leidet */
  shortRole?: string;
  /** Abweichender Wochenplan für diesen Block (z. B. Semesterferien). Fehlt: globaler Wochenplan. */
  schedule?: Partial<Record<Weekday, string | null>>;
  /** Schwerpunkt-Slot 1 (Schwachstelle): Bereich (speed, power, mobility, ke, anaerob, aerob) oder "off". Fehlt: automatisch nach der letzten Testwoche. */
  sharpen?: string;
  /** Schwerpunkt 2 (1.68): Bereich, "off" oder fehlt (automatisch). Neuer Schlüssel, weil das alte `sharpen2` aus der Zeit vor 1.3 noch in Ständen stehen kann. */
  sharpenS2?: string;
  /** 1.47: automatische Wahl, festgehalten, sobald die Phase läuft (bleibt stabil, auch wenn Tests oder Training die Uhren verschieben) */
  sharpenAuto?: { domain: string | null; purpose?: string; reason: string; /** 2 ab 1.51 */ v?: number };
  /** Bereiche, die in dieser Phase per Checkpoint frei wurden (1.47) — die automatische Wahl überspringt sie */
  sharpenReleased?: string[];
  /** Alt (vor 1.3): Schwerpunkt-Slot 2. Wird nicht mehr gelesen; Schwerpunkt 2 seit 1.68 in `sharpenS2`. */
  sharpen2?: string;
  /** Mesozyklus: gleiche Id = Teile eines Mesozyklus (zwei à 4–6 Wochen oder drei à 5). Testwoche am Meso-Ende, jeder Teil folgt aus den Successors des vorherigen. */
  meso?: string;
  /** Akzent-Modus (Baustein 5): Ziel-Domäne, die in jedem Teil dieses Mesozyklus primär bleibt — die Orden rotieren, die Domäne nicht. */
  accent?: AxisId;
  /** Kalorien-Modus für diesen Teil (Baustein „Kalorien-Layer“). Fehlt: nicht festgelegt, die App empfiehlt nur. */
  kcal?: Kcal;
  /** Klammer (seit 1.0): Art der übergeordneten Ziel-Klammer. Alle Teile mit derselben `meso`-Id tragen dieselbe Klammer. */
  klammer?: KlammerId;
  /** Von Hand gesetzt: Orden, Kalorien oder Klammer-Art bleiben beim Neuplanen stehen */
  pin?: { focus?: boolean; kcal?: boolean; klammer?: boolean };
  /** Ordensstart-Interview (1.51) beantwortet: Schwerpunkt bestätigt oder gewählt, Seiten ausgleichen ja/nein */
  interviewed?: boolean;
  /** Seiten ausgleichen (1.51): je Einheit und Körperhälfte eine Nebenübung einseitig */
  unilateral?: boolean;
  /** Grundlage-Tag (1.54): der fünfte Tag wird Grundlage statt Orden-Bonus (im Falke: Grundlage überhaupt erst dabei) */
  /** veraltet seit 1.64 (Grundlage-Tag entfällt), bleibt nur für alte Sicherungen */
  zone2?: boolean;
}

/** Die übergeordneten Klammern (data/modules/klammern.json) */
export type KlammerId = "muskel" | "kraft" | "athletik" | "skill" | "gpp" | "regeneration";
export interface KlammerDef {
  id: KlammerId;
  /** Jahresbogen: Zeichen, die sinnvoll auf dieses folgen (Aufbau → Kraft → Explosiv → Kondition → Aufbau) */
  next?: KlammerId[];
  name: string;
  /** Stichwort hinter dem Namen, z. B. „Masse“ → „Bär · Masse“ */
  tag: string;
  axes: AxisId[];
  accept: AxisId[];
  early: string[];
  late: string[];
  kcal: Kcal;
  deficitOk: boolean;
  months: number[];
  travel: boolean;
}

/** Achsen des Trainings (seit 1.58 sieben: Ruhe ist keine eigene Achse mehr). Die Jahresbalance in balance.ts hat seitdem einen eigenen Wertebereich, der „ruhe“ für Erholung behält. */
export type AxisId = "muskel" | "kraft" | "schnellkraft" | "kondition" | "ausdauer" | "skill" | "beweglichkeit";

export type TechRating = "unsauber" | "ordentlich" | "perfekt";

/** Eigene Supersets (1.59): zwei Übungen koppeln (b kommt zu a) oder eine aus ihrem Superset lösen */
export type PairEdit = { op: "join"; a: string; b: string } | { op: "split"; id: string };

export type Weekday = "Mo" | "Di" | "Mi" | "Do" | "Fr" | "Sa" | "So";
export const WEEKDAYS: Weekday[] = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

export interface UserProfile {
  name: string;
  /** Bauchatmung im Cool-down (1.51.8): Minuten, Standard 3 */
  breathMin?: number;
  /** Veraltet (bis 0.15): Seitengewichtung für Asymmetrien, wird beim Laden entfernt */
  asym?: unknown;
  /** Für die Einordnung der Testwoche. Optional, bleibt auf dem Gerät. */
  birthYear?: number | null;
  sex?: "m" | "w" | null;
  /** Skillcheck: Skills aus data/modules/skills.json, die sauber sitzen. null = noch nicht angegeben (kein Filter). */
  skills?: string[] | null;
  /** Trainingserfahrung: steuert Richtwerte (Sätze pro Muskel) und blendet für Einsteiger Fachliches aus */
  level?: "einsteiger" | "fortgeschritten" | "erfahren" | null;
  /** Eigener Richtwert Sätze pro Muskel und Woche, statt des Werts nach Erfahrung */
  volumeRange?: [number, number] | null;
  /** Körpergewicht in kg (1.33, für Schätzungen aus Körpergewichtsübungen); fehlt: letzter Wert der Testwoche */
  bodyweight?: number | null;
  /** Konditionsminuten je Woche (Spanne), sonst nach Niveau */
  cardioRange?: [number, number] | null;
  /** Skills trainieren: Bestien mit fehlenden Skills kommen als hexed-Variante */
  /** @deprecated entfernt in 0.23, nur noch für alte Sicherungen */
  skillTraining?: boolean;
  /** Entfällt seit 1.76 (gespeicherte Werte werden ignoriert); nachgelegt wird nur beim Jahresziel. */
  focusMode?: "allround" | "special";
  /** Hausorden: aus diesen Orden schlägt der Coach vor (leer oder fehlend: alle) */
  pool?: string[];
  /** Ordensnamen: passend zum Profil (Standard) oder immer die Grundform */
  orderNames?: "auto" | "base";
  /** Veraltet (0.1): wird beim Laden in has.sword der Heim-Profile übernommen */
  doppelmesser?: boolean;
}

/** Feedback nach einer Übung */
/** Rückmeldung nach der Übung. „zuschwer“: Ziel verfehlt (Zahl im letzten Satz nachgefragt), „schwer“: geschafft, aber am Limit */
export type Feedback = "zuschwer" | "schwer" | "ok" | "leicht" | "sehrleicht";
export const FEEDBACK_LABEL: Record<Feedback, string> = { zuschwer: "Zu schwer", schwer: "Schwer", ok: "OK", leicht: "Leicht", sehrleicht: "Sehr leicht" };

export interface SlotState {
  weight: number | null;
  target: number | null;
  stage: number;
  fb: Feedback[];
  topHits: number;
  updated: string;
  /** Nur zur Laufzeit: Gewicht ist aus einer verwandten Übung geschätzt (nie gespeichert) */
  estimated?: { from: string; kg: number; reps: number; how?: "measured" | "family" | "bridge"; bw?: boolean };
  /** Nur zur Laufzeit: Gewicht wurde aus einem anderen Wiederholungsbereich umgerechnet (nie gespeichert) */
  shifted?: { kg: number; reps: number; e1rm?: number };
  /** Eigenes Verhältnis dieser Stelle zur gemeinsamen Leistung der Übung (1.70, gelernt; 1 = Epley stimmt) */
  cal?: number;
  /** Übung ohne Gewicht hat die Wiederholungsgrenze erreicht: weiter mit Zusatzlast */
  loaded?: boolean;
}

export interface SetEntry { done: boolean; reps?: number; weight?: number | null; seconds?: number; /** Wann der Satz abgehakt wurde (ISO mit Uhrzeit) — Voraussetzung fürs Zuordnen von Herzraten */ doneAt?: string }

export interface SessionEntry {
  key: string; // Slot-Schlüssel slotId|Übungsname
  slotId: string;
  name: string;
  prog: Prog;
  sets: SetEntry[];
  feedback?: Feedback;
  /** Tatsächlich gezeigte Stufe (Leiter) oder Sekunden/Minuten-Ziel */
  stage?: number;
  /** Aufwärmsätze abgehakt (zählen nicht für Volumen und Progression) */
  warm?: boolean[];
  /** Bandstärke bei Bandübungen (1.70) */
  band?: string;
}

/** Ergebnis einer Bestie in einer Einheit. Lastbestien: Gewicht (kg, je Hantel) oder Band, dazu die Zeit im Timecap. */
export interface BeastResult { id: string; seconds: number | null; easy?: boolean; kg?: number; band?: string; tech?: "gut" | "schlecht"; /** Wiederholungen an ein anderes Gewicht angepasst (Faktor), zählt nicht als Rekord */ adj?: number }
export interface BeastRun { beast?: BeastResult; parts?: BeastResult[] }
export interface BeastTime { date: string; seconds: number; kg?: number; band?: string; tech?: "gut" | "schlecht"; adj?: number }

export interface Session {
  id: string;
  date: string;
  blockId: string;
  focusId: string;
  week: number;
  role: string;
  profileId: string;
  entries: Record<string, SessionEntry>;
  drills: Record<string, boolean[]>;
  /** alt: eine Bestie je Einheit. Neu: beastRuns je Bestien-Block */
  beast?: BeastResult;
  /** Serie: Zeit je Teil, jede zählt für die Bestzeit ihrer Bestie */
  beastParts?: BeastResult[];
  /** Ergebnisse je Bestien-Block (Block-Id): Einzelbestie oder Teile einer Serie */
  beastRuns?: Record<string, BeastRun>;
  /** Fassung beim Abschließen (1.51.12): So bleibt die Einheit, wie sie gemacht wurde — auch wenn sich danach
      Ausgleich, Kurz, Wiedereinstieg oder Tageszuordnung ändern */
  plan?: Role;
  note?: string;
  /** Erste Eingabe und Abschluss (1.60): für die Dauer, auch wenn Schwert und Bestien keine Satzzeiten haben */
  startedAt?: string;
  finishedAt?: string;
  /** Reps for Time dieser Einheit (1.99) */
  rft?: { name: string; reps: number; sets: number; packet: number; muscle: string; side?: boolean; seconds: number; /** bis 2.1 */ clean?: boolean; /** so oft abgesetzt (2.2); 3 = dreimal oder öfter */ breaks?: number; kg?: number };
  done: boolean;
}

/** Vier getrennte Schnelligkeitsdomänen des Kensei-Piloten (1.83). */
export type SpeedDomain = "acceleration" | "maxVelocity" | "directionChange" | "reactive";
/** Original und Fallback bleiben eigene Modi und damit eigene Verläufe. */
export type SpeedMode = "run10" | "fly20" | "cod505" | "bikeStart" | "bikeFly" | "shuttle242" | "swordCalls" | "directionCalls";
export interface SpeedRoundFeedback {
  feedback: Feedback;
  /** Technisch sauber und bei Tempungsverlust abgebrochen. */
  clean: boolean;
  /** Jede akustische Ansage war vollständig und verständlich. */
  understood: boolean;
  paceBefore: number;
  paceAfter: number;
}
export interface SpeedResult {
  sessionId: string;
  date: string;
  /** Montag der Kalenderwoche; der Zyklus hängt nicht an einer Ordensphase. */
  weekKey: string;
  domain: SpeedDomain;
  mode: SpeedMode;
  /** Bester sauberer manueller Wert; bei Lauf und Shuttle Sekunden, sonst Watt oder Kadenz. */
  value?: number;
  unit?: "s" | "W" | "rpm";
  clean?: boolean;
  startSide?: "links" | "rechts";
  /** Reaktive Domäne: eine Rückmeldung je tatsächlich abgehakter Runde. */
  rounds?: Record<string, SpeedRoundFeedback>;
  startPace?: number;
}
export interface SpeedCompletion { sessionId: string; date: string; weekKey: string; domain: SpeedDomain }
export interface SpeedRotationState {
  /** Ereignisprotokoll: genau ein Abschluss je Kalenderwoche, global über Orden hinweg. */
  completions: SpeedCompletion[];
  /** Rohwerte je Einheit; für Verläufe zählen nur tatsächlich abgeschlossene Speed-Leistungen. */
  results: Record<string, SpeedResult>;
  /** Individuelle Pace-Level 0–4, getrennt für Schwert und Richtungs-Fallback. */
  pace: { sword: number; direction: number };
}

export interface AppState {
  /** Zeitstrahl (1.23): ganzes Jahr oder ab heute */
  yearView?: "year" | "ahead";
  /** Ideenparkplatz (1.26): Ideen für später, ohne Sperre; offene erscheinen in der Testwoche und in „Jahr planen“ */
  ideas?: { date: string; text: string; done?: boolean }[];
  /** Notiz an der Übung (1.34), z. B. Sitzhöhe: Schlüssel `${profileId}|${Übungsname}`, gilt über alle Orden und Wochen */
  exNotes?: Record<string, string>;
  /** Eigene Päckchengrößen je Bestienübung (Wiederholungen am Stück = ein halber Satz) */
  packets?: Record<string, number>;
  /** Ansage-Drill: Sprache und Schrift, nur Sprache oder nur Schrift */
  callMode?: "both" | "sound" | "text";
  /** Globaler Kensei-Speed-Zyklus (1.83); fehlt in alten Sicherungen und wird beim Laden ergänzt. */
  speedRotation?: SpeedRotationState;
  version: 1;
  onboarded: boolean;
  user: UserProfile;
  equipment: EquipmentProfile[];
  schedule: Partial<Record<Weekday, string | null>>; // Wochentag → Equipment-Profil-ID
  roleOrder: Record<string, string[]>; // blockId → Rollen in Reihenfolge der Trainingstage
  /** Angebrochene Woche eingefroren (1.88): "blockId:woche" → Tageszahl und Tage, wie sie vor einer Umstellung geplant
      waren. Die neue Tageszahl gilt ab der nächsten Woche; erledigte Einheiten bleiben stehen. */
  weekFreeze?: Record<string, { n: number; days: { day: Weekday; role: string; profileId: string }[] }>;
  /** Gewünschte Zahl der Trainingstage (1.88, Band im Setup): "*" = allgemeiner Wochenplan, sonst Block-Id mit eigenem Plan */
  dayTarget?: Record<string, number>;
  plan: PlanBlock[];
  /** Ordensgrenze → Entscheidung. Der Schlüssel enthält beide Phasen-Ids und ihre konkrete Datumsgrenze (1.80). */
  transitionDecisions?: Record<string, "start" | "extend">;
  slots: Record<string, SlotState>;
  /** 1.44: Wochentage, an denen Schwerpunkt und „Mehr vom Ordensziel“ landen dürfen; fehlt: alle Trainingstage */
  sharpenDays?: Weekday[];
  /** 1.35: festgeschriebene Schwerpunkte, die „Automatisch“ entsprechen, einmal zurück auf automatisch */
  autoSlots?: boolean;
  sessions: Session[];
  beastTimes: Record<string, BeastTime[]>;
  /** 1RM je Übung, selbst eingetragen (sonst geschätzt aus dem Log) */
  oneRM?: Record<string, { kg: number; date: string }>;
  /** Entlastungswochen („blockId:week“ → Entscheidung): „ja“ = halbe Sätze, keine Bestien; „nein“ = Empfehlung abgelehnt */
  deload?: Record<string, "ja" | "nein">;
  /** Kurz-Woche nach Ausfällen (1.51.7): `${Phase}:${Woche}` → angenommen oder abgelehnt */
  shortWeek?: Record<string, "ja" | "nein">;
  /** Wiedereinstieg (1.51.8): angenommen am Datum, rollend vier Tage ab der ersten Einheit; off = abgewählt */
  reentry?: { from: string; off?: boolean };
  tests: Record<string, TestResult[]>;
  /** Checkpoints (1.47): ein Versuch in der Schwerpunkt-Karte, alle vier Wochen; blockId = Phase */
  checkpoints?: Record<string, TestResult[]>;
  /** Bestzeiten Reps for Time (1.99): „Übung:Wiederholungen“ → saubere Zeiten */
  rftTimes?: Record<string, { date: string; seconds: number; session: string }[]>;
  /** Ordenswechsel mittendrin (1.99) */
  orderSwitches?: { date: string; from: string; to: string; why?: string }[];
  /** Ruhe- und Maximalpuls (1.99), für die VO₂max-Schätzung zwischen den Tests */
  pulse?: { date: string; rest: number; max: number }[];
  who5: { date: string; blockId: string; score: number; /** Woche im Orden (1.37: alle zwei Wochen) */ week?: number }[];
  feeling: { date: string; sessionId: string; value: number }[];
  /** Eigene Übungswahl: "slotId:Stufe" → Übungsname. Überlebt Updates der Orden-Dateien. */
  swaps: Record<string, string>;
  /** Eigene Warm-up- und Cool-down-Listen je Tag: "focusId:rolle" → Änderungen. Gilt dauerhaft für diesen Tag des Ordens. */
  drillEdits?: Record<string, DrillEdits>;
  /** Eigene Supersets (1.59): "focusId:rolle" → Schritte (koppeln, lösen). Gilt dauerhaft für diesen Tag des Ordens. */
  pairEdits?: Record<string, PairEdit[]>;
  /** Technikabfrage (1.61): letzte Bewertung je Übung (Schlüssel „drill:<id>“ oder „slot:<slotId>|<Name>“) */
  /** 1.75: Waffen-Lernwege aufs Kurzschwert übertragen (einmalig) */
  weaponMerge?: boolean;
  /** Eigene Übungen und Sporttermine (2.5) nach Name */
  ownExercises?: Record<string, OwnExercise>;
  tech?: Record<string, { r: TechRating; date: string; /** Einheiten in Folge „perfekt“, diese eingeschlossen (1.62) */ n?: number; /** Serie aus früheren Tagen, für Umbewerten am selben Tag */ n0?: number }>;
  /** „Nicht heute“ bei Messpunkten (1.62): Test-Id → Tag. Gilt nur an diesem Tag, die nächste Einheit fragt wieder. */
  messLater?: Record<string, string>;
  /** Für heute gelöscht (1.67): Session-Id → Teile ("slot" = Schwerpunkt oder „Mehr vom Ordensziel“). Nur diese Einheit; dauerhaft über den Plan. */
  dropToday?: Record<string, string[]>;
  /** Reihenfolge der Übungen im Trainingsteil, nur für diese Einheit (1.89, Ziehen am Griff): Sitzungs-Id → Übungsschlüssel */
  dayOrder?: Record<string, string[]>;
  /** Bestie heute durch den Pulstest ersetzt (1.67): `${Session-Id}|${Block-Id}` → true */
  beastMess?: Record<string, boolean>;
  /** Ordensabschluss-Karten, die schon gesehen sind (Block-Ids, 1.60) */
  closingSeen?: string[];
  /** Testwoche: abgehakte Warm-up- und Cool-down-Übungen je Testtag (Schlüssel `<blockId>:<Ort>`) */
  testDrills?: Record<string, Record<string, boolean[]>>;
  /** Bewusst ausgelassene Tests (ohne Material), Schlüssel `${blockId}:${testId}` */
  testSkips?: Record<string, true>;
  /** Tagesanpassung je Einheit (Session-Id): eigene Wahl für Kurz, Leicht, Leise; fehlt sie, gilt das Gemerkte */
  /** two (1.73): „Diese Woche nur zwei Tage“ – die Woche läuft in der Zwei-Tage-Form des Ordens (two_day) auf zwei offenen Tagen */
  /** three (1.72): „Diese Woche nur drei Tage“ – der Tag fällt aus, seine Inhalte werden wie in der Drei-Tage-Form eingearbeitet */
  dayAdj?: Record<string, { short?: boolean; quiet?: boolean; tight?: boolean; gentle?: boolean; skip?: boolean; grow?: boolean; three?: boolean; two?: boolean }>;
  /** Phasen, für die der Hinweis „Nach Schwachstellen planen“ erledigt ist (1.71.4) */
  optimizedFor?: string[];
  /** Je Wochentag gemerkt, gilt in allen Phasen: Kurz (höchstens ein Tag) und Leise */
  dayFlags?: Partial<Record<Weekday, { short?: boolean; quiet?: boolean; tight?: boolean; gentle?: boolean }>>;
  /** Lebensabschnitte des Jahres (Name frei, Zeitraum, Alltagslast): Grundlage für den Vorschlag der Phasen. Fehlt: aus den Phasen abgeleitet. */
  sections?: Section[];
  /** Abschnitte seit dem letzten Vorschlag der Phasen geändert */
  sectionsChanged?: boolean;
  /** Richtung des Jahres für Empfehlungen: allround, Defizite zuerst oder ein Bereich */
  yearAim?: string;
  /** Mehrere Jahresziele mit Priorität 1–3 (seit 1.3); leer: Richtung aus yearAim (Allround oder Defizite zuerst) */
  yearAims?: { aim: AxisId; prio: 1 | 2 | 3 }[];
  /** Wunschform des Jahres (1.63): Radius je Achse 0..1, wie im Assistenten gezogen; daraus werden `yearAims` */
  yearShape?: Partial<Record<AxisId, number>>;
  /** Jahresziel Elan (1.77): Orden mit Mischung, neuen Bewegungen und Ausdauer rücken vor */
  yearElan?: boolean;
  /** Testwochen beim Vorschlag der Phasen: nach jeder Klammer, zweimal im Jahr oder keine. Fehlt: DEFAULT_TEST_POLICY. */
  testPolicy?: "each" | "twice" | "none";
  /** Intensiv (Session-Id → true): Bestien eine Klasse länger, Schwertübungen +1 Satz */
  energy?: Record<string, boolean>;
  /** Einheiten, in denen heute nicht gelaufen werden kann (Session-Id → true): Lauf wird zur Bestie */
  noRun?: Record<string, boolean>;
  /** Laufen ersetzen je Einheit: Gerät (skaliert) oder Bestie statt Laufblock. Löst noRun ab (noRun = "beast"). */
  runSub?: Record<string, "row" | "bike" | "rope" | "stair" | "beast">;
  /** Bestie oder ruhige Alternative (1.51): `${Session-Id}|${Block-Id}` → true = Alternative gewählt */
  beastAlt?: Record<string, boolean>;
  /** Anderer Trainingsort für eine Einheit (Session-Id → Equipment-Profil-ID): Übungen und Gewichtsstufen folgen dem Profil */
  profileFor?: Record<string, string>;
  /** Darstellung: automatisch nach System, hell oder dunkel */
  theme?: "auto" | "light" | "dark";
  /** Datum der letzten Sicherung (ISO) */
  lastBackup?: string | null;
  /** Automatische Sicherung nach abgeschlossenen Einheiten: aus, nach jeder Einheit, wöchentlich (Standard) */
  autoBackup?: "off" | "session" | "week";
  /** Erzähler (der Rabe): an/aus, Name und Pronomen der Figur, eigene Welt (nur auf dem Gerät) */
  narrative?: {
    on: boolean;
    hero?: string;
    pronoun?: "sie" | "er";
    /** Eigene Welt als JSON, gleicher Aufbau wie data/narrative/generic.json */
    pack?: Record<string, unknown> | null;
    /** Zuletzt gelesener Bericht, damit ein neuer Bericht aufgeklappt erscheint */
    seen?: string;
    /** Würfe des Widersachers je Ordenswoche („blockId:Woche“ → 1–20). Du würfelst selbst; einmal eingetragen, bleibt die Zahl stehen. */
    rolls?: Record<string, number>;
  };
}

export interface TestResult { date: string; blockId: string; value: number; raw: string; /** Messpunkt (1.75.1): in welcher Einheit gemessen; andere Einheiten desselben Tages zeigen ihn nicht mehr */ session?: string; /** gewählte Variante, z. B. "squat" oder "legpress" */ variant?: string }

export interface TestDef {
  id: string; name: string; unit: string; attempts: number; better: "higher" | "lower"; desc?: string;
  /** Kleinste Veränderung über dem Messfehler, in der Einheit des Tests */
  swc?: number;
  /** Varianten, zwischen denen man beim Test wählt (z. B. Kniebeuge oder Beinpresse) */
  variants?: { id: string; name: string }[];
  /** Timer (1.36): hold = Zeit läuft bis Stopp, fixed = feste Dauer mit Autostopp; beide mit 4 s in Position */
  timer?: { mode: "hold" } | { mode: "fixed"; seconds: number };
  /** Verlauf (1.37): in welche Übung der Wert einzieht; reps = 5RM-Gewicht als Satz mit so vielen Wiederholungen */
  log?: { reps?: number; exercise: string | Record<string, string> };
  /** Ausrüstung (1.47): fehlt sie im Profil des Testtags, entfällt der Test von selbst */
  needs?: keyof EquipmentProfile["has"];
}

/** Norm für einen Test, gültig für ein Geschlecht und eine Altersspanne.
    tier A: Bevölkerungs- oder Altersnorm. tier B: Orientierung (ausgewählte Stichprobe, z. B. Wettkampfsportler). */
export interface Norm {
  test: string;
  variant?: string;
  sex: "m" | "w";
  age: [number, number];
  tier: "A" | "B";
  src: string;
  type: "pct" | "bands" | "cat" | "ms";
  /** Umrechnung des Messwerts: cm2m (cm → m), sr26 (Sit and Reach mit 26 cm Versatz), rel1rm (5RM → 1RM ÷ Körpergewicht) */
  conv?: "cm2m" | "sr26" | "rel1rm";
  better?: "higher" | "lower";
  /** Nur zur Orientierung anzeigen, nicht in die Wertung */
  noScore?: boolean;
  anchors?: [number, number][];
  bands?: [number, number, number];
  cats?: [number | null, string, number][];
  mean?: number;
  sd?: number;
}
export interface Cup {
  id: string; name: string; place: string; focus: string; warmup: string[];
  /** Cool-down am Ende des Testtags (gezeigt beim letzten Cup des Tages) */
  cooldown?: string[];
  tests: TestDef[]; who5?: boolean; benchmark?: { label: string; pool: string[] };
}

/** Einheitlicher Standard für die Testwochen-Regel (Plan, Coach, Onboarding) */
/** Seit 1.53 keine Testwochen mehr: Messpunkte stecken in den Einheiten (messpunkte.ts). */
export const DEFAULT_TEST_POLICY = "none" as const;

/** Ansage-Drill (data/modules/calls.json): eine Stufe mit ihren Ansagen */
export interface CallLevel { name: string; weeks?: number; cues: string[] }
export interface CallVariant { name: string; tool?: "sword"; path?: WeaponModule; fallback?: string; rounds: number; work: number; rest: number; gap: [number, number]; how: string; levels: CallLevel[] }
