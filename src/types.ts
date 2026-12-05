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
/** Kalorien-Modus eines Mesozyklus-Teils (Baustein âKalorien-Layerâ): Nutzerangabe, die App prÃ¼ft nur die VertrÃ¤glichkeit */
export type Kcal = "deficit" | "maintenance" | "surplus";

/** Ersatz-Ãbung fÃ¼r eine Equipment-Stufe. Als Text nur der Name, als Objekt mit abweichender Dosis. */
export interface Choice {
  name: string;
  /** Mit Zusatzlast (Weste oder GÃ¼rtel, austauschbar) */
  load?: "plate";
  reps?: string;
  sets?: number;
  prog?: Prog;
  hold?: number;
}

export interface Slot {
  /** Stabile Kennung. Historie und Gewichte hÃ¤ngen daran (plus Ãbungsname). */
  id: string;
  /** Mit Zusatzlast (Weste oder GÃ¼rtel, austauschbar): gilt fÃ¼r die Ãbung des Slots, nicht fÃ¼r Alternativen mit eigenem Namen */
  load?: "plate";
  /** Anpassung durch die App (z. B. Kurztag-Ausgleich); nur in den Details der Ãbung sichtbar */
  why?: string[];
  /** KernÃ¼bung des Ordens: bleibt am Kurztag, fÃ¤llt sie weg, wandert sie auf einen anderen Tag */
  core?: boolean;
  /** GefÃ¼hrt bei hoher Last (1.50): âneverâ bleibt immer frei, âhighâ wird bei hoher Last immer gefÃ¼hrt â auch als
      schwerer Partner im Kontrast. Ohne Angabe entscheidet die HÃ¤lfte-Regel (guidedKeys). */
  guided?: "never" | "high";
  /** Ãbung auf Stufe gym (Studio). */
  name: string;
  /** Ersatz zuhause. Fehlt: wie gym. null: entfÃ¤llt. */
  home?: string | Choice | null;
  /** Ersatz unterwegs. Fehlt: wie home. null: entfÃ¤llt. */
  reise?: string | Choice | null;
  sets?: number;
  /** "8-10", "12", "AMRAP", "AMRAP-2", "10/Seite", "6Ã20 m" */
  reps?: string;
  prog?: Prog;
  /** Pause nach dem Satz in Sekunden */
  rest?: number;
  kind?: SlotKind;
  /** Sekunden je Satz bei kind "hold" */
  hold?: number;
  /** Minuten bei kind "timer" */
  minutes?: number;
  /** Obergrenze fÃ¼r prog "minutes" oder "hold" */
  max?: number;
  /** Steigerung fÃ¼r reps/hold/minutes (Wdh, s, min) oder Anzahl Gewichtsstufen bei topset */
  step?: number;
  interval?: { work: number; rest: number; rounds: number };
  /** Variantenleiter von leicht nach schwer. Der Slot startet auf Stufe 0. */
  ladder?: string[];
  /** AMRAP nur zum Einmessen (1.52, lineare Progression): einmal so viele wie gehen, danach eine feste Zahl
      (der schwÃ¤chste Satz), gesteigert wie gewohnt (ok +1, sehr leicht +2, schwer hÃ¤lt) */
  calibrate?: boolean;
  /** Nur in A-Wochen (ungerade) oder B-Wochen (gerade) */
  rotation?: "A" | "B";
  note?: string;
  /** Dosis ist ein Vorschlag, noch nicht bestÃ¤tigt */
  proposal?: boolean;
  /** Erst ab dieser Blockwoche freigeschaltet */
  gate_week?: number;
  /** Satzende (1.10): der letzte Satz lÃ¤uft verlÃ¤ngert â Myo-Reps, Drop-Set (Gewicht runter) oder mechanischer Drop
      (leichtere Variante, chain). EntfÃ¤llt in Entlastungswochen und bei hoher Alltagslast an KernÃ¼bungen. */
  finish?: Finish;
  /** Cluster-Satz (1.11): jeder Satz in Portionen von `size` Wiederholungen mit `rest` Sekunden dazwischen.
      Gleiche Anpassung wie normale SÃ¤tze, aber weniger ErmÃ¼dung und schnellere Wiederholungen (Davies et al., 2021).
      when "high": nur in Phasen mit hoher Alltagslast. */
  cluster?: { size: number; rest: number; when?: "high" };
}

export type FinishKind = "myo" | "drop" | "mech";
export interface Finish { kind: FinishKind; chain?: string[] }

export type Block =
  | { type: "single"; slot: Slot; rotation?: "A" | "B" }
  | {
      type: "superset"; label?: string; slots: Slot[]; rest?: number; rotation?: "A" | "B";
      /** Beide Ãbungen an derselben Kabelstation (gleiche HÃ¶he, gleicher Griff): darf trotz zwei Kabeln ein Superset sein */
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
      /** "easy": ruhiges Grundlagentempo, zÃ¤hlt nicht fÃ¼r die Bestzeit */
      pace?: "easy";
      /** AuffÃ¼llen (1.50): Bedarf geht vor Abwechslung â die Bestie, die die LÃ¼cken der Woche (Rumpf eingeschlossen) am besten
          schlieÃt, nur nie dieselbe wie letzte Woche */
      fill?: boolean;
      /** Wahl auf der Karte (1.51): statt der Bestie diese ruhige Einheit (z. B. 30 Min lockere Grundlage) */
      alt?: Slot;
    }
  | { type: "module"; module: WeaponModule | "flow" | "sharpen" | "call"; variant: string; fallback?: Slot; /** Ohne Schwert und Stock: dieser gefÃ¼hrte Flow (flows.json) statt `fallback` */ fallbackFlow?: string; rotation?: "A" | "B"; /** Kurztag: nur die erste HÃ¤lfte der Ãbungen */ short?: true }

/** Die drei Waffen-Module mit Lernweg: Messer, Langschwert, Stab (Stock reicht). */
export type WeaponModule = "sword" | "longsword" | "stab";

export interface Role {
  name: string;
  location: Tier;
  minutes: number;
  /** Obergrenze des Tages in Minuten (Zeitbudget der Bestie), sonst Dauer bzw. Richtwert des Ordens */
  cap?: number;
  /** Listen aus data/modules/correctives.json */
  warmup?: string[];
  cooldown?: string[];
  blocks: Block[];
  optional?: boolean;
  note?: string;
  /** Eigene Ãnderungen an Warm-up und Cool-down (aus AppState.drillEdits, nicht in den Orden-Dateien) */
  drillEdit?: DrillEdits;
  /** FÃ¤llt aus (Woche verdichten): was wohin gewandert ist */
  skipped?: { moved: string[]; dropped: string[]; unresolved: string[] };
}

/** Warm-up (wu) und Cool-down (cd): entfernte und hinzugefÃ¼gte Ãbungen (Drill-Ids) */
export interface DrillEdit { off: string[]; add: string[] }
export type DrillEdits = { wu?: DrillEdit; cd?: DrillEdit };

export type OrderClass = "muskel" | "kraft" | "athletik" | "kondition" | "ausdauer" | "skill" | "beweglichkeit" | "wohlbefinden" | "mischung";
export const ORDER_CLASS_LABEL: Record<OrderClass, string> = { muskel: "Muskel", kraft: "Kraft", athletik: "Athletik", kondition: "Kondition", ausdauer: "Ausdauer", skill: "Skill", beweglichkeit: "Beweglichkeit", wohlbefinden: "Wohlbefinden", mischung: "Mischung" };

export interface Focus {
  schema: 1;
  /** Dosis je Achse (1.22): Ã¼berschreibt, was aus den Zielen folgt (progress | soft | maintain) */
  dose?: { muscle?: "progress" | "soft" | "maintain"; cardio?: "progress" | "soft" | "maintain" };
  id: string;
  name: string;
  tagline: string;
  description: string;
  goals: { primary: Goal; secondary: Goal[] };
  /** Klassifikation (1.50, Friedrich): genau ein PrimÃ¤r- und ein SekundÃ¤rziel. Steuert, welche Schwerpunkte der Orden
      schon selbst abdeckt (ausgegraut) und die Bestienregel fÃ¼r Muskel- und Kraft-Orden. */
  class?: { primary: OrderClass; secondary?: OrderClass };
  /** Bewusster Hybrid (1.56, Reinheits-Audit): trÃ¤gt mehrere Achsen zu Ã¤hnlichen Teilen und nimmt am Reinheits-Gate
      (Hauptachse â¥ 40 %, eine Nebenachse) nicht teil. Monk, Troubadour, Gladiator, Conqueror (Audit) und Acrobat
      (KÃ¶rperkunst: Skill mit muskulÃ¤ren und konditionellen Voraussetzungen). */
  hybrid?: boolean;
  nutrition: "deficit" | "maintenance" | "surplus" | "any";
  load_fit: Load;
  level: string;
  session_min: number;
  /** Weibliche Fassung des Namens (King â Queen), sonst gilt name */
  name_w?: string;
  weeks: { min: number; max: number };
  /** Letzte Blockwoche ist Testwoche */
  test_week?: boolean;
  /** Explizite Testwochen (Blockwoche, 1-basiert) */
  test_weeks?: number[];
  /** Wochen mit â1 Satz */
  deload_weeks?: number[];
  /** Nach harten Tagen Feeling Scale abfragen und nÃ¤chste Bestie anpassen */
  affect_rule?: boolean;
  /** Hat der Orden eine brauchbare Reise-Variante? */
  travel: boolean;
  modules?: string[];
  successors?: string[];
  sources?: string[];
  week_4: string[];
  week_3: string[];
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
  /** Ohne Gewicht, aber mit Zusatzlast steigerbar: nach der Wiederholungsgrenze geht es mit Weste oder GÃ¼rtel weiter */
  weighted?: boolean;
  /** Laufen: kann fÃ¼r einen Tag gegen eine Bestie getauscht werden */
  run?: boolean;
  /** ZusÃ¤tzlich nÃ¶tig, z. B. "bar" (Klimmzugstange), "rings", "bench", "rower", "box" */
  needs?: string[];
  /** Geht die Ãbung am Ort nicht: diese stattdessen, in dieser Reihenfolge (sets: zusÃ¤tzliche SÃ¤tze) */
  instead?: { name: string; sets?: number; reps?: string }[];
  /** Laut (SprÃ¼nge, Langhantel vom Boden, WÃ¼rfe): an Leise-Tagen ersetzt */
  loud?: boolean;
  /** Braucht Strecke (Lunge Walk, Crawl, Carry, Weitsprung): an Tagen ohne Platz ersetzt */
  space?: boolean;
  desc?: string;
  /** Eigene Wiederholungsgrenze (sonst nach Hauptmuskel), danach mit Zusatzlast im Bereich loadedReps (1.51.3) */
  repCap?: number;
  /** Je Seite gleich viele (Archer-Varianten): Wiederholungen immer gerade, Steigerung +2 (1.51.10) */
  perSide?: boolean;
  loadedReps?: string;
}

export interface Beast {
  id: string;
  /** Nie kÃ¼rzen (auch wenn die Runden es zulieÃen) */
  noShort?: boolean;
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
  /** mutiert: Skills, deren Ãbungen durch leichtere ersetzt sind */
  hexed?: string[];
  /** Doppel oder Triple: dieselbe Bestie k-mal am StÃ¼ck, ohne Pause, mit eigener Bestzeit */
  repeat?: number;
  /** Serie: zwei Bestien hintereinander, jede Zeit zÃ¤hlt fÃ¼r ihre Bestie */
  parts?: { id: string; name: string; rounds: number; work: string; times: number }[];
}

/** Warm-up-, Cool-down- und Modul-Ãbung */
export interface Drill {
  id: string;
  name: string;
  mode: "hold" | "reps" | "activity";
  value: number;
  sets?: number;
  /** Beidseitig: Links/Rechts. Oder eigene Beschriftungen, z. B. ["vorwÃ¤rts","rÃ¼ckwÃ¤rts"] */
  sides?: boolean | string[];
  rotation?: "A" | "B";
  /** Steigerung pro Blockwoche (z. B. +5 s) bis max */
  weekly_step?: number;
  max?: number;
  /** Sekunden pro Wiederholung, nur fÃ¼r die ZeitschÃ¤tzung (Flows) */
  rep_s?: number;
  /** AusrÃ¼stung fÃ¼r Warm-up/Cool-down (roll: Black Roll, ball: Black-Roll-Ball); fehlt sie, gilt instead oder die Ãbung fÃ¤llt weg */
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
  /** SandsÃ¤cke (kg); leer oder fehlt = beliebig in 5-kg-Schritten */
  sandbags?: number[];
  /** Gewichtsplatten ohne Stange (kg, 1.51.16), z. B. fÃ¼r Plate Cocoon oder als GÃ¼rtellast. Fehlt oder leer: keine â Langhantel-Scheiben zÃ¤hlen mit. */
  plates?: number[];
  bands: string[];
  has: { bar: boolean; rings: boolean; bench: boolean; rower: boolean; bike: boolean; box: boolean; sandbag: boolean; cable: boolean; machines: boolean; medball: boolean; sword: boolean; handles: boolean; dip: boolean; wheel: boolean; run: boolean; sprint: boolean; rope: boolean; roll?: boolean; ball?: boolean; /** Multipresse (1.38); fehlt: vorhanden, wenn das Profil Maschinen hat */ smith?: boolean; /** BÃ¤nder (1.48): abhakbar; fehlt: vorhanden, wenn StÃ¤rken eingetragen sind */ bands?: boolean };
  /** Alt (bis 0.45): SchweiÃfrei am Ort; wird beim Laden zu âLeiseâ an den Wochentagen dieses Orts */
  sweatFree?: boolean;
  /** Stationen weit auseinander (Studio): keine Bestien, die Laufband/RudergerÃ¤t mit Stange, Ringen, Langhantel oder Kasten mischen. Fehlt: ja, wenn das Profil Maschinen hat. */
  spread?: boolean;
  /** Nur zur Laufzeit: Leise an diesem Tag (leise Bestien und Ãbungen, kein Laufen, keine Intervalle, kurzes Warm-up) */
  quiet?: boolean;
  /** Nur zur Laufzeit: Kein Platz an diesem Tag (Bestien und Ãbungen ohne Strecke) */
  tight?: boolean;
}

/** BÃ¤nder im Profil (1.48): abgehakt (oder alt: StÃ¤rken eingetragen) und mindestens eine StÃ¤rke */
export const hasBands = (p: Pick<EquipmentProfile, "has" | "bands">): boolean => p.has.bands !== false && p.bands.length > 0;

export interface Section { id: string; name: string; start: string; end: string; load: Load; travel?: boolean }

export interface PlanBlock {
  id: string;
  focusId: string;
  start: string; // ISO-Datum, Montag
  end: string;
  label: string;
  load: Load;
  travel: boolean;
  /** Stand der Orden-Daten zu Beginn der Phase: Ãnderungen an den Orden gelten erst ab der nÃ¤chsten Phase oder nach âÃ¼bernehmenâ */
  frozen?: { at: string; foci: Record<string, Focus> };
  /** Kurztag: diese Rolle nur mit drei KernÃ¼bungen, die Ã¼brigen Tage gleichen aus, wenn das Ziel leidet */
  shortRole?: string;
  /** Abweichender Wochenplan fÃ¼r diesen Block (z. B. Semesterferien). Fehlt: globaler Wochenplan. */
  schedule?: Partial<Record<Weekday, string | null>>;
  /** Schwerpunkt-Slot 1 (Schwachstelle): Bereich (speed, power, mobility, ke, anaerob, aerob) oder "off". Fehlt: automatisch nach der letzten Testwoche. */
  sharpen?: string;
  /** 1.47: automatische Wahl, festgehalten, sobald die Phase lÃ¤uft (bleibt stabil, auch wenn Tests oder Training die Uhren verschieben) */
  sharpenAuto?: { domain: string | null; purpose?: string; reason: string; /** 2 ab 1.51 */ v?: number };
  /** Bereiche, die in dieser Phase per Checkpoint frei wurden (1.47) â die automatische Wahl Ã¼berspringt sie */
  sharpenReleased?: string[];
  /** Schwerpunkt-Slot 2 (Vertiefung): Bereich oder "off". Fehlt: automatisch â Vertiefung des SekundÃ¤rziels, beim Allrounder stattdessen das zweite Defizit. */
  sharpen2?: string;
  /** Mesozyklus: gleiche Id = Teile eines Mesozyklus (zwei Ã  4â6 Wochen oder drei Ã  5). Testwoche am Meso-Ende, jeder Teil folgt aus den Successors des vorherigen. */
  meso?: string;
  /** Akzent-Modus (Baustein 5): Ziel-DomÃ¤ne, die in jedem Teil dieses Mesozyklus primÃ¤r bleibt â die Orden rotieren, die DomÃ¤ne nicht. */
  accent?: AxisId;
  /** Kalorien-Modus fÃ¼r diesen Teil (Baustein âKalorien-Layerâ). Fehlt: nicht festgelegt, die App empfiehlt nur. */
  kcal?: Kcal;
  /** Klammer (seit 1.0): Art der Ã¼bergeordneten Ziel-Klammer. Alle Teile mit derselben `meso`-Id tragen dieselbe Klammer. */
  klammer?: KlammerId;
  /** Von Hand gesetzt: Orden, Kalorien oder Klammer-Art bleiben beim Neuplanen stehen */
  pin?: { focus?: boolean; kcal?: boolean; klammer?: boolean };
  /** Ordensstart-Interview (1.51) beantwortet: Schwerpunkt bestÃ¤tigt oder gewÃ¤hlt, Seiten ausgleichen ja/nein */
  interviewed?: boolean;
  /** Seiten ausgleichen (1.51): je Einheit und KÃ¶rperhÃ¤lfte eine NebenÃ¼bung einseitig */
  unilateral?: boolean;
  /** Grundlage-Tag (1.54): der fÃ¼nfte Tag wird Grundlage statt Orden-Bonus (im Falke: Grundlage Ã¼berhaupt erst dabei) */
  zone2?: boolean;
}

/** Die Ã¼bergeordneten Klammern (data/modules/klammern.json) */
export type KlammerId = "muskel" | "kraft" | "athletik" | "skill" | "gpp" | "regeneration";
export interface KlammerDef {
  id: KlammerId;
  /** Jahresbogen: Zeichen, die sinnvoll auf dieses folgen (Aufbau â Kraft â Explosiv â Kondition â Aufbau) */
  next?: KlammerId[];
  name: string;
  /** Stichwort hinter dem Namen, z. B. âMasseâ â âBÃ¤r Â· Masseâ */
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

/** Achsen der Jahresbalance; als Typ hier, damit PlanBlock ihn ohne Engine-Import nutzen kann (Wertebereich identisch mit AxisId aus balance.ts). */
export type AxisId = "muskel" | "kraft" | "schnellkraft" | "kondition" | "ausdauer" | "skill" | "beweglichkeit" | "ruhe";

export type Weekday = "Mo" | "Di" | "Mi" | "Do" | "Fr" | "Sa" | "So";
export const WEEKDAYS: Weekday[] = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

export interface UserProfile {
  name: string;
  /** Bauchatmung im Cool-down (1.51.8): Minuten, Standard 3 */
  breathMin?: number;
  /** Veraltet (bis 0.15): Seitengewichtung fÃ¼r Asymmetrien, wird beim Laden entfernt */
  asym?: unknown;
  /** FÃ¼r die Einordnung der Testwoche. Optional, bleibt auf dem GerÃ¤t. */
  birthYear?: number | null;
  sex?: "m" | "w" | null;
  /** Skillcheck: Skills aus data/modules/skills.json, die sauber sitzen. null = noch nicht angegeben (kein Filter). */
  skills?: string[] | null;
  /** Trainingserfahrung: steuert Richtwerte (SÃ¤tze pro Muskel) und blendet fÃ¼r Einsteiger Fachliches aus */
  level?: "einsteiger" | "fortgeschritten" | "erfahren" | null;
  /** Eigener Richtwert SÃ¤tze pro Muskel und Woche, statt des Werts nach Erfahrung */
  volumeRange?: [number, number] | null;
  /** KÃ¶rpergewicht in kg (1.33, fÃ¼r SchÃ¤tzungen aus KÃ¶rpergewichtsÃ¼bungen); fehlt: letzter Wert der Testwoche */
  bodyweight?: number | null;
  /** Konditionsminuten je Woche (Spanne), sonst nach Niveau */
  cardioRange?: [number, number] | null;
  /** Skills trainieren: Bestien mit fehlenden Skills kommen als hexed-Variante */
  /** @deprecated entfernt in 0.23, nur noch fÃ¼r alte Sicherungen */
  skillTraining?: boolean;
  /** Allrounder: Schwerpunkt-Slot und Blockfolge folgen den Defiziten. Spezialist: kein Slot, Blockfolge wie geplant. */
  focusMode?: "allround" | "special";
  /** Hausorden: aus diesen Orden schlÃ¤gt der Coach vor (leer oder fehlend: alle) */
  pool?: string[];
  /** Ordensnamen: passend zum Profil (Standard) oder immer die Grundform */
  orderNames?: "auto" | "base";
  /** Veraltet (0.1): wird beim Laden in has.sword der Heim-Profile Ã¼bernommen */
  doppelmesser?: boolean;
}

/** Feedback nach einer Ãbung */
/** RÃ¼ckmeldung nach der Ãbung. âzuschwerâ: Ziel verfehlt (Zahl im letzten Satz nachgefragt), âschwerâ: geschafft, aber am Limit */
export type Feedback = "zuschwer" | "schwer" | "ok" | "leicht" | "sehrleicht";
export const FEEDBACK_LABEL: Record<Feedback, string> = { zuschwer: "Zu schwer", schwer: "Schwer", ok: "OK", leicht: "Leicht", sehrleicht: "Sehr leicht" };

export interface SlotState {
  weight: number | null;
  target: number | null;
  stage: number;
  fb: Feedback[];
  topHits: number;
  updated: string;
  /** Nur zur Laufzeit: Gewicht ist aus einer verwandten Ãbung geschÃ¤tzt (nie gespeichert) */
  estimated?: { from: string; kg: number; reps: number; how?: "measured" | "family" | "bridge"; bw?: boolean };
  /** Nur zur Laufzeit: Gewicht wurde aus einem anderen Wiederholungsbereich umgerechnet (nie gespeichert) */
  shifted?: { kg: number; reps: number };
  /** Ãbung ohne Gewicht hat die Wiederholungsgrenze erreicht: weiter mit Zusatzlast */
  loaded?: boolean;
}

export interface SetEntry { done: boolean; reps?: number; weight?: number | null; seconds?: number; /** Wann der Satz abgehakt wurde (ISO mit Uhrzeit) â Voraussetzung fÃ¼rs Zuordnen von Herzraten */ doneAt?: string }

export interface SessionEntry {
  key: string; // Slot-SchlÃ¼ssel slotId|Ãbungsname
  slotId: string;
  name: string;
  prog: Prog;
  sets: SetEntry[];
  feedback?: Feedback;
  /** TatsÃ¤chlich gezeigte Stufe (Leiter) oder Sekunden/Minuten-Ziel */
  stage?: number;
  /** AufwÃ¤rmsÃ¤tze abgehakt (zÃ¤hlen nicht fÃ¼r Volumen und Progression) */
  warm?: boolean[];
}

/** Ergebnis einer Bestie in einer Einheit. Lastbestien: Gewicht (kg, je Hantel) oder Band, dazu die Zeit im Timecap. */
export interface BeastResult { id: string; seconds: number | null; easy?: boolean; kg?: number; band?: string; tech?: "gut" | "schlecht"; /** Wiederholungen an ein anderes Gewicht angepasst (Faktor), zÃ¤hlt nicht als Rekord */ adj?: number }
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
  /** Serie: Zeit je Teil, jede zÃ¤hlt fÃ¼r die Bestzeit ihrer Bestie */
  beastParts?: BeastResult[];
  /** Ergebnisse je Bestien-Block (Block-Id): Einzelbestie oder Teile einer Serie */
  beastRuns?: Record<string, BeastRun>;
  /** Fassung beim AbschlieÃen (1.51.12): So bleibt die Einheit, wie sie gemacht wurde â auch wenn sich danach
      Ausgleich, Kurz, Wiedereinstieg oder Tageszuordnung Ã¤ndern */
  plan?: Role;
  note?: string;
  done: boolean;
}

export interface AppState {
  /** Zeitstrahl (1.23): ganzes Jahr oder ab heute */
  yearView?: "year" | "ahead";
  /** Ideenparkplatz (1.26): Ideen fÃ¼r spÃ¤ter, ohne Sperre; offene erscheinen in der Testwoche und in âJahr planenâ */
  ideas?: { date: string; text: string; done?: boolean }[];
  /** Notiz an der Ãbung (1.34), z. B. SitzhÃ¶he: SchlÃ¼ssel `${profileId}|${Ãbungsname}`, gilt Ã¼ber alle Orden und Wochen */
  exNotes?: Record<string, string>;
  /** Eigene PÃ¤ckchengrÃ¶Ãen je BestienÃ¼bung (Wiederholungen am StÃ¼ck = ein halber Satz) */
  packets?: Record<string, number>;
  /** Ansage-Drill: Sprache und Schrift, nur Sprache oder nur Schrift */
  callMode?: "both" | "sound" | "text";
  version: 1;
  onboarded: boolean;
  user: UserProfile;
  equipment: EquipmentProfile[];
  schedule: Partial<Record<Weekday, string | null>>; // Wochentag â Equipment-Profil-ID
  roleOrder: Record<string, string[]>; // blockId â Rollen in Reihenfolge der Trainingstage
  plan: PlanBlock[];
  slots: Record<string, SlotState>;
  /** 1.44: Wochentage, an denen Schwerpunkt und âMehr vom Ordenszielâ landen dÃ¼rfen; fehlt: alle Trainingstage */
  sharpenDays?: Weekday[];
  /** 1.35: festgeschriebene Schwerpunkte, die âAutomatischâ entsprechen, einmal zurÃ¼ck auf automatisch */
  autoSlots?: boolean;
  sessions: Session[];
  beastTimes: Record<string, BeastTime[]>;
  /** 1RM je Ãbung, selbst eingetragen (sonst geschÃ¤tzt aus dem Log) */
  oneRM?: Record<string, { kg: number; date: string }>;
  /** Entlastungswochen (âblockId:weekâ â Entscheidung): âjaâ = halbe SÃ¤tze, keine Bestien; âneinâ = Empfehlung abgelehnt */
  deload?: Record<string, "ja" | "nein">;
  /** Kurz-Woche nach AusfÃ¤llen (1.51.7): `${Phase}:${Woche}` â angenommen oder abgelehnt */
  shortWeek?: Record<string, "ja" | "nein">;
  /** Wiedereinstieg (1.51.8): angenommen am Datum, rollend vier Tage ab der ersten Einheit; off = abgewÃ¤hlt */
  reentry?: { from: string; off?: boolean };
  tests: Record<string, TestResult[]>;
  /** Checkpoints (1.47): ein Versuch in der Schwerpunkt-Karte, alle vier Wochen; blockId = Phase */
  checkpoints?: Record<string, TestResult[]>;
  who5: { date: string; blockId: string; score: number; /** Woche im Orden (1.37: alle zwei Wochen) */ week?: number }[];
  feeling: { date: string; sessionId: string; value: number }[];
  /** Eigene Ãbungswahl: "slotId:Stufe" â Ãbungsname. Ãberlebt Updates der Orden-Dateien. */
  swaps: Record<string, string>;
  /** Eigene Warm-up- und Cool-down-Listen je Tag: "focusId:rolle" â Ãnderungen. Gilt dauerhaft fÃ¼r diesen Tag des Ordens. */
  drillEdits?: Record<string, DrillEdits>;
  /** Testwoche: abgehakte Warm-up- und Cool-down-Ãbungen je Testtag (SchlÃ¼ssel `<blockId>:<Ort>`) */
  testDrills?: Record<string, Record<string, boolean[]>>;
  /** Bewusst ausgelassene Tests (ohne Material), SchlÃ¼ssel `${blockId}:${testId}` */
  testSkips?: Record<string, true>;
  /** Tagesanpassung je Einheit (Session-Id): eigene Wahl fÃ¼r Kurz, Leicht, Leise; fehlt sie, gilt das Gemerkte */
  dayAdj?: Record<string, { short?: boolean; quiet?: boolean; tight?: boolean; skip?: boolean; grow?: boolean }>;
  /** Je Wochentag gemerkt, gilt in allen Phasen: Kurz (hÃ¶chstens ein Tag) und Leise */
  dayFlags?: Partial<Record<Weekday, { short?: boolean; quiet?: boolean; tight?: boolean }>>;
  /** Lebensabschnitte des Jahres (Name frei, Zeitraum, Alltagslast): Grundlage fÃ¼r den Vorschlag der Phasen. Fehlt: aus den Phasen abgeleitet. */
  sections?: Section[];
  /** Abschnitte seit dem letzten Vorschlag der Phasen geÃ¤ndert */
  sectionsChanged?: boolean;
  /** Richtung des Jahres fÃ¼r Empfehlungen: allround, Defizite zuerst oder ein Bereich */
  yearAim?: string;
  /** Mehrere Jahresziele mit PrioritÃ¤t 1â3 (seit 1.3); leer: Richtung aus yearAim (Allround oder Defizite zuerst) */
  yearAims?: { aim: AxisId; prio: 1 | 2 | 3 }[];
  /** Testwochen beim Vorschlag der Phasen: nach jeder Klammer, zweimal im Jahr oder keine. Fehlt: DEFAULT_TEST_POLICY. */
  testPolicy?: "each" | "twice" | "none";
  /** Intensiv (Session-Id â true): Bestien eine Klasse lÃ¤nger, SchwertÃ¼bungen +1 Satz */
  energy?: Record<string, boolean>;
  /** Einheiten, in denen heute nicht gelaufen werden kann (Session-Id â true): Lauf wird zur Bestie */
  noRun?: Record<string, boolean>;
  /** Laufen ersetzen je Einheit: GerÃ¤t (skaliert) oder Bestie statt Laufblock. LÃ¶st noRun ab (noRun = "beast"). */
  runSub?: Record<string, "row" | "bike" | "rope" | "stair" | "beast">;
  /** Bestie oder ruhige Alternative (1.51): `${Session-Id}|${Block-Id}` â true = Alternative gewÃ¤hlt */
  beastAlt?: Record<string, boolean>;
  /** Anderer Trainingsort fÃ¼r eine Einheit (Session-Id â Equipment-Profil-ID): Ãbungen und Gewichtsstufen folgen dem Profil */
  profileFor?: Record<string, string>;
  /** Darstellung: automatisch nach System, hell oder dunkel */
  theme?: "auto" | "light" | "dark";
  /** Datum der letzten Sicherung (ISO) */
  lastBackup?: string | null;
  /** Automatische Sicherung nach abgeschlossenen Einheiten: aus, nach jeder Einheit, wÃ¶chentlich (Standard) */
  autoBackup?: "off" | "session" | "week";
  /** ErzÃ¤hler (der Rabe): an/aus, Name und Pronomen der Figur, eigene Welt (nur auf dem GerÃ¤t) */
  narrative?: {
    on: boolean;
    hero?: string;
    pronoun?: "sie" | "er";
    /** Eigene Welt als JSON, gleicher Aufbau wie data/narrative/generic.json */
    pack?: Record<string, unknown> | null;
    /** Zuletzt gelesener Bericht, damit ein neuer Bericht aufgeklappt erscheint */
    seen?: string;
    /** WÃ¼rfe des Widersachers je Ordenswoche (âblockId:Wocheâ â 1â20). Du wÃ¼rfelst selbst; einmal eingetragen, bleibt die Zahl stehen. */
    rolls?: Record<string, number>;
  };
}

export interface TestResult { date: string; blockId: string; value: number; raw: string; /** gewÃ¤hlte Variante, z. B. "squat" oder "legpress" */ variant?: string }

export interface TestDef {
  id: string; name: string; unit: string; attempts: number; better: "higher" | "lower"; desc?: string;
  /** Kleinste VerÃ¤nderung Ã¼ber dem Messfehler, in der Einheit des Tests */
  swc?: number;
  /** Varianten, zwischen denen man beim Test wÃ¤hlt (z. B. Kniebeuge oder Beinpresse) */
  variants?: { id: string; name: string }[];
  /** Timer (1.36): hold = Zeit lÃ¤uft bis Stopp, fixed = feste Dauer mit Autostopp; beide mit 4 s in Position */
  timer?: { mode: "hold" } | { mode: "fixed"; seconds: number };
  /** Verlauf (1.37): in welche Ãbung der Wert einzieht; reps = 5RM-Gewicht als Satz mit so vielen Wiederholungen */
  log?: { reps?: number; exercise: string | Record<string, string> };
  /** AusrÃ¼stung (1.47): fehlt sie im Profil des Testtags, entfÃ¤llt der Test von selbst */
  needs?: keyof EquipmentProfile["has"];
}

/** Norm fÃ¼r einen Test, gÃ¼ltig fÃ¼r ein Geschlecht und eine Altersspanne.
    tier A: BevÃ¶lkerungs- oder Altersnorm. tier B: Orientierung (ausgewÃ¤hlte Stichprobe, z. B. Wettkampfsportler). */
export interface Norm {
  test: string;
  variant?: string;
  sex: "m" | "w";
  age: [number, number];
  tier: "A" | "B";
  src: string;
  type: "pct" | "bands" | "cat" | "ms";
  /** Umrechnung des Messwerts: cm2m (cm â m), sr26 (Sit and Reach mit 26 cm Versatz), rel1rm (5RM â 1RM Ã· KÃ¶rpergewicht) */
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

/** Einheitlicher Standard fÃ¼r die Testwochen-Regel (Plan, Coach, Onboarding) */
/** Seit 1.53 keine Testwochen mehr: Messpunkte stecken in den Einheiten (messpunkte.ts). */
export const DEFAULT_TEST_POLICY = "none" as const;

/** Ansage-Drill (data/modules/calls.json): eine Stufe mit ihren Ansagen */
export interface CallLevel { name: string; weeks?: number; cues: string[] }
export interface CallVariant { name: string; tool?: "sword"; path?: WeaponModule; fallback?: string; rounds: number; work: number; rest: number; gap: [number, number]; how: string; levels: CallLevel[] }
