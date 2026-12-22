/* Testen, ohne zu testen (1.97, Friedrich): Ein fälliger Messpunkt ersetzt den ersten Satz einer verwandten Übung, die ohnehin
   im Plan steht. Kein zusätzlicher Satz, kein eigener Testblock. Nur ohne verwandte Übung in der restlichen Woche steht
   der Messpunkt wie bisher für sich. */
import { addDays, dayRoleMap, mondayOf, placeOf } from "./plan";
import { dayMods, withDay } from "./dayadj";
import { roleSlots } from "./duration";
import { MESSPUNKTE, messDue, TEST_BY_ID, type MessDef, type MessOwner } from "./messpunkte";
import { WEEKDAYS, type AppState, type EquipmentProfile, type Focus, type PlanBlock } from "../types";

/** Verwandt = gleicher Reiz: beidbeinige Sprünge, Medizinballwürfe, dynamische Rumpfbeugung */
export const MESS_KIN: Record<string, RegExp> = {
  "t-broad": /^(broad jump|squat jump|box jump|(kb|db) goblet jump squat)$/i,
  "t-medball": /medicine ball/i,
  "t-crunches": /crunch|jackknife|sit-up|hanging leg raise/i,
};
export const isKin = (test: string, name: string) => !!MESS_KIN[test]?.test(name);

/** Fällige Messpunkte mit Verwandtschaft, in der Vorrangfolge von MESSPUNKTE */
export function kinDue(state: AppState, profile: EquipmentProfile, date: string, own: MessOwner = {}): MessDef[] {
  return MESSPUNKTE.filter((d) => MESS_KIN[d.id] && TEST_BY_ID[d.id] && d.ok(profile) && state.messLater?.[d.id] !== date && messDue(state, d, date, own));
}

/** Gibt es ab heute (`date`) in der Woche eine andere offene Einheit mit verwandter Übung? Dann wartet der Messpunkt auf sie. */
export function kinLater(state: AppState, b: PlanBlock, f: Focus, week: number, date: string, test: string, role: string): boolean {
  const def = MESSPUNKTE.find((d) => d.id === test);
  if (!def) return false;
  const mo = addDays(mondayOf(b.start), (week - 1) * 7);
  return dayRoleMap(state, b, f, week).some((d) => {
    if (d.role === role || addDays(mo, WEEKDAYS.indexOf(d.day)) < date || state.sessions.some((s) => s.blockId === b.id && s.week === week && s.role === d.role && s.done)) return false;
    const p0 = state.equipment.find((e) => e.id === placeOf(state, b.id, week, d.role, d.profileId));
    const m = dayMods(state, b, week, d.role, d.day);
    if (!p0 || m.short || m.gentle || m.skip || !f.roles[d.role]) return false;
    const p = withDay(p0, m);
    return def.ok(p) && roleSlots(f.roles[d.role].blocks, p).some((r) => !r.chain && isKin(test, r.name));
  });
}
