import { describe, expect, it } from "vitest";
import { DM_VARIANTS, FOCUS_BY_ID, LS_VARIANTS, SB_VARIANTS, SKILLS, SWORD } from "../data";
import { moduleDrills, pathLevel, pathList, pathNext, swordLevel, swordList, swordNext, weaponTag } from "./plan";
import { swordSeconds, weaponSeconds } from "./duration";
import { emptyState } from "../store";

const ids = (v: string, skills: string[] | null) => swordList(v, skills).map((d) => d.id);
/** Verdichtete Fassungen aller Stufen vor deiner (Einnorden), wie sie swordList vor den Stufen-Inhalt stellt */
const rawEcho = (lv: number) => SWORD.levels.slice(0, lv).flatMap((l) => l.echo ?? []);
/** Seit 1.75.1 eine Zeile „Einnorden“ statt einer Karte je Basic */
const echo = (lv: number) => (lv > 0 ? [{ id: "sword-einnorden" }] : []);
const echoOf = (m: "longsword" | "stab", lv: number) => (lv > 0 ? [{ id: `${m}-einnorden` }] : []);
const einn = (skills: string[]) => swordList("lernweg", skills).find((d) => d.id === "sword-einnorden");
const allSwordSkills = SWORD.levels.flatMap((l) => (l.skill ? [l.skill] : []));

describe("Schwert-Lernweg", () => {
  it("ohne Skill: Stufe 1, auch wenn der Orden eine schwerere Variante nennt", () => {
    expect(swordLevel(null)).toBe(0);
    expect(ids("drehhau", [])).toEqual(DM_VARIANTS.einzelmesser.map((d) => d.id));
  });
  it("Stufen nur der Reihe nach: ein späterer Skill ohne den früheren öffnet nichts", () => {
    expect(swordLevel(["schwert_kombi"])).toBe(0);
    expect(swordLevel(["schwert_hiebe", "schwert_stiche", "schwert_kombi"])).toBe(3);
    expect(swordLevel(allSwordSkills)).toBe(SWORD.levels.length - 1);
  });
  it("Lernweg: Inhalt der Stufe, danach freies Üben; feste Formate bleiben", () => {
    expect(ids("lernweg", ["schwert_hiebe"])).toEqual([...echo(1), ...DM_VARIANTS.stiche, ...DM_VARIANTS.lernweg].map((d) => d.id));
    expect(ids("bookend", ["schwert_hiebe"])).toEqual(DM_VARIANTS.bookend.map((d) => d.id));
    // als Klammer oder halber Tag ohne die lange Bahn (1.75.1)
    expect(moduleDrills("einzelmesser", { ...emptyState().user, skills: ["schwert_hiebe"] }, 1).map((d) => d.id)).toEqual([...echo(1), ...DM_VARIANTS.stiche.filter((d) => !d.id.endsWith("bahn"))].map((d) => d.id));
  });
  it("höhere Stufen schließen tiefere ein: Stich-Basics ab der Kombiformen-Stufe, mit weniger Volumen", () => {
    expect(ids("lernweg", ["schwert_hiebe", "schwert_stiche"])).toEqual([...echo(2), ...DM_VARIANTS.kombiform, ...DM_VARIANTS.lernweg].map((d) => d.id));
    expect(rawEcho(2).map((d) => d.id)).toEqual(["md-b-zorn", "md-b-zwerch", "md-b-scheitel", "md-b-oberstich", "md-b-mittelstich", "md-b-unterstich", "md-b-ring-hochtief", "md-b-ring-tiefmittel"]);
    expect(einn(["schwert_hiebe", "schwert_stiche"])?.desc).toMatch(/Oberstich.*Ringstich Tief und Mittel/);
    expect(einn(["schwert_hiebe"])?.desc).not.toMatch(/Oberstich/); // auf der Stufe selbst läuft der volle Stich, nicht das Echo
    expect(einn(["schwert_hiebe", "schwert_stiche"])!.value).toBeLessThanOrEqual(240);
    const b = rawEcho(2).find((d) => d.id === "md-b-oberstich")!;
    const full = DM_VARIANTS.stiche.find((d) => d.id === "md-oberstich")!;
    expect(b.value).toBeLessThan(full.value);
    expect(b.sets ?? 1).toBeLessThan(full.sets ?? 1);
  });
  it("Ringstiche: volle Fassung auf der Stich-Stufe, verdichtet im Einnorden aller höheren Stufen", () => {
    // Stich-Stufe: die vollen Ringstiche (10 × 2) laufen mit dem Stufeninhalt
    const stiche = ids("einzelmesser", ["schwert_hiebe"]);
    expect(stiche).toContain("md-ring-hochtief");
    expect(stiche).toContain("md-ring-tiefmittel");
    // Kombiformen-Stufe: die Ringstiche bleiben als Basics im Einnorden, die volle Fassung läuft nicht mehr
    const kombi = ids("einzelmesser", ["schwert_hiebe", "schwert_stiche"]);
    expect(kombi).toContain("sword-einnorden");
    expect(kombi).not.toContain("md-ring-hochtief");
    // die Kombiform-Stufe hat ihr Dauerelement (Conditioning) im Lernweg, nicht als halber Tag (1.75.1)
    expect(ids("lernweg", ["schwert_hiebe", "schwert_stiche"])).toContain("md-kombibahn");
    expect(kombi).not.toContain("md-kombibahn");
  });
  it("Stich-Check objektiviert: zählbare Ringstich-Serie statt Selbst-Rating", () => {
    const t = SKILLS.skills.find((s) => s.id === "schwert_stiche")!.test;
    expect(t).toContain("15 gültige");
    expect(t).toContain("beendet den Versuch");
  });
  it("Meisterhiebe nach den Kombiformen, dann Klinge & Faust, Bindearbeit, Drehhau (1.75)", () => {
    expect(swordNext(["schwert_hiebe", "schwert_stiche"])?.level).toBe("Meisterhiebe");
    const k = ["schwert_hiebe", "schwert_stiche", "schwert_kombi"];
    expect(ids("lernweg", k)).toEqual([...echo(3), ...DM_VARIANTS.meisterhiebe, ...DM_VARIANTS.lernweg].map((d) => d.id));
    expect(ids("lernweg", k)).toContain("ls-krumphau");
    const f = [...k, "schwert_meister"];
    expect(ids("lernweg", f)).toEqual([...echo(4), ...DM_VARIANTS.klinge_faust, ...DM_VARIANTS.lernweg].map((d) => d.id));
    expect(ids("lernweg", f)).toContain("md-doppelstoß");
    expect(einn(f)?.desc).toMatch(/Krumphau/);
    expect(ids("lernweg", [...f, "schwert_faust"])).toContain("ls-zorn-ort");
    expect(ids("lernweg", [...f, "schwert_faust"])).toContain("md-winden");
    // der Drehhau liegt hinter der Bindearbeit
    expect(ids("lernweg", [...f, "schwert_faust", "schwert_bind"])).toContain("md-drehhau");
    expect(ids("lernweg", [...f, "schwert_faust"])).not.toContain("md-drehhau");
  });
  it("Klingentanz nach dem Drehhau, Heaven Six auf der letzten Stufe", () => {
    const t = ["schwert_hiebe", "schwert_stiche", "schwert_kombi", "schwert_meister", "schwert_faust", "schwert_bind", "schwert_wechsel"];
    expect(ids("lernweg", t)).toEqual([...echo(7), ...DM_VARIANTS.klingentanz, ...DM_VARIANTS.lernweg].map((d) => d.id));
    expect(swordNext(t)?.level).toBe("Doppelmesser");
    expect(ids("lernweg", allSwordSkills)).toContain("md-heaven6");
  });
  it("Stufe 1 nur Einzelhiebe, ohne Kombiform und ohne doppelte Basics", () => {
    expect(ids("einzelmesser", null)).toEqual(["md-zornhau", "md-zwerchhau", "md-scheitelhau", "ls-schritt"]);
  });
  it("höhere Stufe: Tag wird länger, Bestie behält ihr Budget", () => {
    const base = swordSeconds("einzelmesser", undefined);
    expect(swordSeconds("einzelmesser", ["schwert_hiebe"])).toBeGreaterThan(swordSeconds("einzelmesser", []));
    expect(base).toBeGreaterThan(0);
  });
  it("nächster Schritt nennt Stufe und Test, auf der letzten Stufe nichts", () => {
    expect(swordNext([])).toEqual({ level: "Stiche", test: expect.stringContaining("Zornhau"), skill: expect.any(String) });
    expect(swordNext(allSwordSkills)).toBeNull();
  });
});

describe("Langschwert-Lernweg", () => {
  const ls = (v: string, skills: string[] | null) => pathList("longsword", v, skills).map((d) => d.id);
  it("eigener Weg ab null: ohne Skills die Grundhiebe, je Führungsseite", () => {
    expect(pathLevel("longsword", null)).toBe(0);
    expect(ls("lernweg", [])).toEqual([...LS_VARIANTS.grundhiebe.map((d) => d.id), "ls-frei"]);
    expect(ls("grundhiebe", [])).toEqual(LS_VARIANTS.grundhiebe.map((d) => d.id));
    expect(ls("bookend", [])).toEqual(["ls-bookend"]); // festes Format, kein Lernweg
  });
  it("Meisterhiebe hinter dem Grundhieb-Gate, Langer Tanz hinter dem Zorn-Ort", () => {
    expect(pathNext("longsword", [])?.level).toBe("Meisterhiebe");
    expect(pathLevel("longsword", ["langschwert_hiebe"])).toBe(1);
    expect(ls("lernweg", ["langschwert_hiebe"])).toEqual([...echoOf("longsword", 1).map((d) => d.id), ...LS_VARIANTS.meisterhiebe.map((d) => d.id), "ls-frei"]);
    expect(pathLevel("longsword", ["langschwert_hiebe", "langschwert_meister", "langschwert_ort"])).toBe(3);
    expect(pathNext("longsword", ["langschwert_hiebe", "langschwert_meister", "langschwert_ort"])).toBeNull();
    expect(ls("lernweg", ["langschwert_hiebe", "langschwert_meister", "langschwert_ort"])).toContain("ls-wechselhau");
  });
  it("bleibt für laufende Phasen mit alter Fassung; Slayer und Conqueror fechten seit 1.75 mit dem Kurzschwert", () => {
    const s = FOCUS_BY_ID.slayer;
    expect(s.roles.home_hypertrophie.blocks[0]).toMatchObject({ type: "module", module: "sword", variant: "stufe" });
    expect(FOCUS_BY_ID.conqueror.roles.work_capacity.blocks.some((b) => b.type === "module" && b.module === "sword" && b.variant === "bookend")).toBe(true);
    expect(weaponSeconds("longsword", "lernweg", undefined)).toBeGreaterThan(0);
    // Slayer (1.45): nur die Stufe, ohne die 10 Minuten freies Üben
    expect(weaponSeconds("longsword", "lernweg", undefined) - weaponSeconds("longsword", "stufe", undefined)).toBe(600);
  });
});

describe("Stab-Lernweg", () => {
  const sb = (v: string, skills: string[] | null) => pathList("stab", v, skills).map((d) => d.id);
  it("Haltung & Atem zuerst, Hiebe in Zeitlupe dahinter", () => {
    expect(pathLevel("stab", null)).toBe(0);
    expect(sb("lernweg", [])).toEqual([...SB_VARIANTS.haltung.map((d) => d.id), "sb-frei"]);
    expect(pathNext("stab", [])?.level).toBe("Hiebe in Zeitlupe");
    expect(pathLevel("stab", ["stab_haltung"])).toBe(1);
    expect(sb("lernweg", ["stab_haltung"])).toEqual([...echoOf("stab", 1).map((d) => d.id), ...SB_VARIANTS.zeitlupe.map((d) => d.id), "sb-frei"]);
    expect(sb("lernweg", ["stab_haltung", "stab_zeitlupe"])).toContain("sb-form"); // Zeptertanz offen
  });
  it("seit 1.75: Magician und King arbeiten mit dem Kurzschwert „mit dem Atem“, Ersatz ohne Kurzschwert", () => {
    const a = FOCUS_BY_ID.alchemist;
    const b = a.roles.stab_tanz.blocks.find((x) => x.type === "module" && x.module === "sword");
    expect(b).toMatchObject({ variant: "atem", fallbackFlow: "taichi" });
    expect(a.roles.stab_atem.blocks.some((x) => x.type === "module" && x.module === "flow" && x.variant === "stab")).toBe(true);
    const k = FOCUS_BY_ID.king;
    expect(weaponTag(k.roles.redner.blocks)).toBe("Kurzschwert");
    expect(weaponSeconds("stab", "lernweg", undefined)).toBeGreaterThan(0);
    // atem: der Lernweg in Zeitlupe (ein Satz, Atem-Hinweis), dazu Haltung, Klingenkreise, freies Fließen
    const at = pathList("sword", "atem", ["schwert_hiebe"]);
    expect(at.map((d) => d.id)).toEqual([...echo(1), ...DM_VARIANTS.stiche.filter((d) => !d.id.endsWith("bahn")), ...DM_VARIANTS.atem].map((d) => d.id));
    expect(at[1].note).toMatch(/Zeitlupe/);
    expect(at.find((d) => d.id === "md-oberstich")?.sets).toBeUndefined();
  });
});

describe("Slayer", () => {
  const w = FOCUS_BY_ID.slayer;
  const names = (role: string) => JSON.stringify(w.roles[role].blocks);
  it("Donnerstag: Kurzschwert-Stufe zuerst, keine Beinübungen (Freitag braucht frische Beine)", () => {
    const b = w.roles.home_hypertrophie.blocks;
    expect(b[0]).toMatchObject({ type: "module", module: "sword", variant: "stufe" });
    expect(names("home_hypertrophie")).not.toMatch(/Squat|Lunge|Swing|Deadlift|Jump/);
  });
  it("Blueprint-Pilot (1.50): Montag ohne Kniebeuge und ohne Bestie; die einzige Bestie der Woche steht am Donnerstag und füllt auf", () => {
    expect(names("kraft_a")).not.toMatch(/Back Squat/);
    expect(w.roles.kraft_a.blocks.some((b) => b.type === "beast")).toBe(false);
    const beasts = Object.entries(w.roles).filter(([k]) => k !== "wochenende_kondition").flatMap(([k, r]) => r.blocks.filter((b) => b.type === "beast" || (b.type === "superset" && b.finisher)).map(() => k));
    expect(beasts).toEqual(["home_hypertrophie"]);
    // 1.68: Auffüllen ist Standard für alle Bestien (abschaltbar mit fill: false)
    expect((w.roles.home_hypertrophie.blocks.find((b) => b.type === "beast") as { fill?: boolean }).fill).not.toBe(false);
  });
});
