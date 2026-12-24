/* Nur für Tests der Planungsregeln: rechnet in dieser Datei mit allen Orden, auch denen auf Halde (2.7).
   Die Regeln (Reihenfolge, Abwechslung, Bindung) brauchen Auswahl; welche Orden gerade wählbar sind, ist Inhalt. */
import { FOCI, FOCUS_BY_ID } from "../data";
FOCI.splice(0, FOCI.length, ...Object.values(FOCUS_BY_ID));
