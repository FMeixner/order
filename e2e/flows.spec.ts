import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import { fixture, monday, seed, stored } from "./fixture";
import type { AppState } from "../src/types";

test("Einheit abschließen: Satz eintragen, abschließen, im Log", async ({ page }) => {
  // Sonntags springt Heute danach auf die neue Woche: Uhr auf Montag, sonst hängt der Test am Wochentag (2.9)
  await page.clock.setFixedTime(new Date(`${monday()}T09:00:00Z`));
  await seed(page);
  await page.goto("./");
  // Unabhängig vom Wochentag: den Krafttag wählen
  await page.locator(".day-btn").filter({ hasText: "Unterkörper" }).click();
  // 1.55: alle Karten starten zugeklappt — erst Antippen öffnet die Übung
  await expect(page.locator(".slot")).toHaveCount(0);
  await page.locator(".ex-row").first().click();
  await page.getByRole("button", { name: "Satz 1" }).first().click();
  await page.getByRole("button", { name: "Einheit abschließen" }).click();
  // Die Ansicht springt zur nächsten offenen Einheit; der erledigte Tag trägt ein Häkchen
  await expect(page.locator(".day-btn.done")).toHaveCount(1);
  const st = await stored(page);
  expect(st.sessions.filter((s) => s.done).length).toBe(1);
  await page.getByRole("button", { name: "Almanach" }).click();
  await page.getByRole("radio", { name: "Log" }).click();
  await expect(page.getByText("1 abgeschlossene Einheiten")).toBeVisible();
});

test("Freie Jagd: Schritt für Schritt, der letzte Schritt stoppt die Uhr, Wieder aufnehmen speichert nur die neue Zeit", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.getByRole("button", { name: "Almanach" }).click();
  await page.getByRole("radio", { name: "Bestien" }).click();
  await page.getByPlaceholder("Suchen: Name oder Übung").fill("Huldra");
  await page.locator(".collapse-head").filter({ hasText: "Huldra" }).click();
  await page.getByRole("button", { name: /^Jagen/ }).first().click();
  await page.getByRole("button", { name: /^▶ Start/ }).click();
  const now = page.locator(".beast-now");
  await expect(now).toBeVisible();
  await expect(now.locator(".beast-now-next")).toContainText("Danach");
  await page.screenshot({ path: "test-results/beast-now.png" });
  await page.waitForTimeout(1200);
  // Fertig bei Wiederholungen, Weiter bei Zeitstationen, bis die Uhr stoppt
  for (let i = 0; i < 80 && (await now.count()); i++) await now.locator("button.grow").click();
  await expect(page.getByText(/Besiegt und eingetragen/)).toBeVisible();
  const first = (await stored(page)).beastTimes["ng-fjalar"];
  expect(first?.length).toBe(1);
  await page.getByRole("button", { name: /Wieder aufnehmen/ }).click();
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: /Stopp/ }).click();
  const after = (await stored(page)).beastTimes["ng-fjalar"];
  expect(after.length).toBe(1);
  expect(after[0].seconds).toBeGreaterThan(first[0].seconds);
});

test("Kurz: spontan für heute, als Wochentag merken, kurze Einheit", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.locator(".day-btn").filter({ hasText: "Unterkörper" }).click();
  const minutes = async () => Number((await page.getByText(/etwa \d+ Min/).first().innerText()).match(/etwa (\d+) Min/)![1]);
  const before = await minutes();
  await page.getByRole("button", { name: "Tag bearbeiten" }).click();
  await page.getByRole("button", { name: "Kurz", exact: true }).click();
  await expect(page.getByRole("button", { name: "Kurz", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(/etwa \d+ Min · \d+ Übung(en)? · Kurz/)).toBeVisible();
  // Kurz spart Zeit. Zeilen zählen nicht: Ein Kurztag gibt nichts an andere Tage ab, was sonst wandern würde (2.2)
  expect(await minutes()).toBeLessThanOrEqual(before - 15);
  await page.getByText(/^Kurz: jeden /).click();
  const st = await stored(page);
  expect(Object.values(st.dayFlags ?? {}).filter((f) => f?.short).length).toBe(1);
});

test("Diese Woche: 3 Tage, Bericht, Tage antippen, doch trainieren (1.99)", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.locator(".day-btn").first().click();
  await page.getByRole("button", { name: "Tag bearbeiten" }).click();
  await page.getByRole("radio", { name: "3 Tage", exact: true }).click();
  await expect(page.getByRole("heading", { name: /fällt aus$/ })).toBeVisible();
  await expect(page.locator(".day-btn").first()).toContainText("fällt aus");
  const chips = page.getByRole("group", { name: "Trainingstage dieser Woche" });
  const all = await chips.locator("button").count();
  await expect(chips.locator("button[aria-pressed=false]")).toHaveCount(all - 3);
  await page.screenshot({ path: "test-results/tage.png", fullPage: true });
  let st = await stored(page);
  expect(Object.values(st.dayAdj ?? {}).some((x) => (x as { skip?: boolean }).skip)).toBe(true);
  await page.getByRole("button", { name: "Doch trainieren" }).click();
  await expect(page.locator(".ex-row").first()).toBeVisible();
  await page.getByRole("radio", { name: `${all} Tage`, exact: true }).click();
  st = await stored(page);
  expect(Object.values(st.dayAdj ?? {}).some((x) => (x as { skip?: boolean }).skip)).toBe(false);
});

test("Deine Woche: Einheiten tauschen, fixierte Tage nur als Hinweis, Ordenssymbol", async ({ page }) => {
  const st = fixture();
  st.dayFlags = { Fr: { short: true } };
  await seed(page, st);
  await page.goto("./");
  await page.getByRole("button", { name: "Setup" }).click();
  await page.getByRole("button", { name: /Deine Woche/ }).click();
  await expect(page.locator(".week-fixed")).toHaveText("kurz");
  await expect(page.getByRole("button", { name: /^Kurz am / })).toHaveCount(0);
  // Einheit des ersten Tages auf die des zweiten setzen: die beiden tauschen
  const roleSel = page.locator("select.week-role");
  const second = await roleSel.nth(1).inputValue();
  const first = await roleSel.nth(0).inputValue();
  await roleSel.nth(0).selectOption(second);
  await expect(roleSel.nth(1)).toHaveValue(first);
  await page.getByRole("button", { name: "Jahr", exact: true }).click();
  await expect(page.locator(".stack-card .order-mark").first()).toBeAttached();
});

test("Plan: Phase antippen zeigt den Orden, Bearbeiten erst im zweiten Schritt", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.getByRole("button", { name: "Jahr", exact: true }).click();
  await page.locator(".sc-name").first().click();
  await expect(page.getByRole("dialog")).toContainText("Assassin");
  await expect(page.getByRole("button", { name: "Speichern" })).toHaveCount(0);
  await page.getByRole("dialog").getByRole("button", { name: "Phase bearbeiten" }).click();
  await expect(page.getByRole("button", { name: "Speichern" })).toBeVisible();
});

test("Plan als Stapel: Woche länger, Phase anhängen mit Empfehlung, Bearbeiten-Seite (ohne Testwoche, 1.53)", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.getByRole("button", { name: "Jahr", exact: true }).click();
  const card = page.locator(".stack-card").first();
  await expect(card.locator(".sc-weeks")).toHaveText("10 Wo.");
  await card.getByRole("button", { name: "Eine Woche länger" }).click();
  await expect(card.locator(".sc-weeks")).toHaveText("11 Wo.");
  await card.getByRole("button", { name: "Phase bearbeiten" }).click();
  await expect(page.getByRole("dialog").getByText("Testwoche am Ende")).toHaveCount(0);
  await page.getByRole("dialog").getByRole("button", { name: "Speichern" }).click();
  await expect(card.locator(".sc-axes")).toBeVisible();
  await page.getByRole("button", { name: "+ Phase anhängen" }).click();
  const next = page.locator(".stack-card").nth(1);
  await next.getByRole("button", { name: "Phase bearbeiten" }).click();
  const dlg = page.getByRole("dialog");
  await expect(dlg.locator(".sc-alt .tag.rec")).toHaveText("empfohlen");
  await expect(dlg.getByRole("button", { name: "In zwei Phasen teilen" })).toBeVisible();
  await dlg.getByRole("button", { name: "Abbrechen" }).click();
  const st = await stored(page);
  expect(st.plan.length).toBe(2);
  expect(st.plan.some((b) => b.focusId === "test")).toBe(false);
});

test("Jahr planen: Vorlage, Richtung, Zeichen, Orden, Übernehmen", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.getByRole("button", { name: "Jahr", exact: true }).click();
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Jahr planen" }).click();
  const dlg = page.getByRole("dialog");
  // 1.63: Form statt Zielauswahl — Ausdauer per + nach außen, der Rest nach innen
  await dlg.getByRole("button", { name: "Gleichmäßig" }).click();
  for (let i = 0; i < 3; i++) await dlg.getByRole("button", { name: "Ausdauer mehr" }).click();
  await expect(dlg.getByText("Daraus: 1 Ausdauer")).toBeVisible();
  await dlg.getByRole("button", { name: "Weiter" }).click();
  await dlg.getByRole("button", { name: "Vorlage Semester-Rhythmus" }).click();
  await expect(dlg.locator(".sec-row").nth(3)).toBeVisible();
  // Abschnitte geändert: Zeichen erst neu setzen, dann wählen
  await dlg.getByRole("button", { name: "Fokus neu setzen" }).click();
  await expect(dlg.getByRole("button", { name: "Fokus neu setzen" })).toHaveCount(0);
  await expect(dlg.locator(".kl-card").first()).toBeVisible();
  // Art der ersten künftigen Klammer von Hand: Regeneration (wird gepinnt)
  await dlg.locator(".kl-card").first().getByRole("radio", { name: "Erneuerung" }).click();
  await dlg.getByRole("button", { name: "Weiter" }).click();
  await expect(dlg.locator(".kl-part").first()).toBeVisible();
  await dlg.getByRole("button", { name: "Übernehmen" }).click();
  const st = await stored(page);
  expect(st.plan.length).toBeGreaterThan(3);
  expect(st.plan.some((b) => b.focusId === "test")).toBe(false);
  expect(st.plan.find((b) => b.start <= new Date().toISOString().slice(0, 10))?.focusId).toBe("assassin");
  expect(st.plan.some((b) => b.klammer === "regeneration" && b.pin?.klammer)).toBe(true);
  expect(st.sectionsChanged).toBe(false);
  expect(st.yearAim).toBe("ausdauer");
  expect(st.yearAims).toEqual([{ aim: "ausdauer", prio: 1 }]);
  expect(st.testPolicy).toBe("none");
  expect(st.yearShape?.ausdauer).toBe(1);
  await expect(page.locator(".yp-kl").first()).toBeVisible();
});

test("Sicherung: speichern und wieder laden", async ({ page }, info) => {
  const st = fixture();
  st.sessions = [{ id: "x", date: st.plan[0].start, blockId: "b1", focusId: "assassin", week: 1, role: "kraft_a", profileId: "g", entries: {}, drills: {}, menu: {}, done: true }];
  await seed(page, st);
  await page.goto("./");
  await page.getByRole("button", { name: "Setup" }).click();
  await page.locator(".collapse-head").filter({ hasText: "Sichern und Wiederherstellen" }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Sichern (.json)" }).click()]);
  const file = info.outputPath("backup.json");
  await dl.saveAs(file);
  const saved = JSON.parse(fs.readFileSync(file, "utf8"));
  expect(saved.sessions.length).toBe(1);
  // Speicher leeren, Sicherung zurückspielen
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("order:v1")!); s.sessions = []; localStorage.setItem("order:v1", JSON.stringify(s)); });
  await page.reload();
  await page.getByRole("button", { name: "Setup" }).click();
  await page.locator(".collapse-head").filter({ hasText: "Sichern und Wiederherstellen" }).click();
  await page.locator('input[type="file"]').setInputFiles(file);
  await expect(page.getByText("Sicherung geladen.")).toBeVisible();
  expect((await stored(page)).sessions.length).toBe(1);
});

test("Warm-up: nach links startet rechts von selbst", async ({ page }) => {
  // Ordensstart-Fragen weg (sonst je nach Wochentag davor; CI-Rot vom 13.12.)
  const st = fixture();
  st.plan[0].interviewed = true;
  await seed(page, st);
  await page.goto("./");
  await page.locator(".part-title").filter({ hasText: "Warm-up" }).first().click();
  const row = page.locator(".part").first().locator(".ex-row").filter({ hasText: /je Seite|R .*L / }).first();
  test.skip((await row.count()) === 0, "kein Seiten-Drill im Warm-up dieses Tages");
  await row.click();
  const left = page.locator(".drill-group").filter({ hasText: "Links" }).locator(".set-btn").first();
  test.skip((await left.count()) === 0, "kein Seiten-Drill im Warm-up dieses Tages");
  await left.click();
  // Ist heute kein Trainingstag (z. B. Sonntag), zeigt die App eine Vorschau ohne Uhr (CI-Rot vom 13.12.)
  await page.waitForTimeout(300);
  test.skip((await page.locator(".timerbar").count()) === 0, "Vorschau ohne Uhr: heute kein Trainingstag");
  await page.locator(".timerbar button", { hasText: "Weiter" }).click(); // Vorlauf
  await page.locator(".timerbar button", { hasText: "Weiter" }).click(); // links fertig
  await expect(page.locator(".timerbar-label")).toContainText("Rechts");
});

test("Leise an allen Tagen (alter schweißfreier Ort): nur leise Bestien", async ({ page }) => {
  const st = fixture();
  st.equipment = st.equipment.map((e) => ({ ...e, sweatFree: true }));
  await seed(page, st);
  await page.goto("./");
  for (const day of await page.locator(".day-btn").all()) {
    await day.click();
    // 1.55: Karten starten zugeklappt — erst aufklappen, dann die Bestienkarten prüfen.
    // Aufgeklappte Zeilen sind kein .ex-row mehr, die Liste schrumpft also beim Öffnen:
    // deshalb immer die erste verbleibende Zeile antippen — nth() über eine schrumpfende
    // Liste wartet auf ein Element, das es nie wieder gibt (CI-Rot vom 5.12.).
    for (let n = await page.locator(".ex-row").count(); n > 0; n--) {
      await page.locator(".ex-row").first().click();
      await expect(page.locator(".ex-row")).toHaveCount(n - 1);
    }
    for (const card of await page.locator(".card.beast").all()) await expect(card).not.toContainText(/jump|burpee|split lunge|sprint|\brun\b/i);
  }
});

test("Warm-up anpassen: entfernen und hinzufügen, dauerhaft für den Tag", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.locator(".day-btn").filter({ hasText: "Unterkörper" }).click();
  await page.getByRole("button", { name: "Warm-up bearbeiten", exact: true }).click();
  const names = page.locator(".part").first().locator(".drill-name");
  const n = await names.count();
  const first = await names.first().innerText();
  await page.getByRole("button", { name: `${first} entfernen` }).click();
  await expect(names).toHaveCount(n - 1);
  await page.getByLabel("Warm-up: Übung hinzufügen").selectOption({ index: 1 });
  await expect(names).toHaveCount(n);
  const st = await stored(page);
  const ed = st.drillEdits["assassin:kraft_a"].wu;
  expect(ed.off.length).toBe(1);
  expect(ed.add.length).toBe(1);
  await page.getByRole("button", { name: "Auf Vorgabe zurücksetzen" }).first().click();
  expect((await stored(page)).drillEdits?.["assassin:kraft_a"]).toBeUndefined();
});

test("Schwertblock: je Hieb eine Karte mit Technikabfrage, fällt ein, wenn abgehakt (1.61)", async ({ page }) => {
  const st = fixture();
  st.equipment = st.equipment.map((e) => (e.id === "h" ? { ...e, has: { ...e.has, sword: true } } : e));
  await seed(page, st);
  await page.goto("./");
  await page.locator(".day-btn").filter({ hasText: "Schwert und Bestie" }).click();
  const part = page.locator(".part-sword").first();
  await expect(part).toBeVisible();
  const rows = part.locator(".ex-row");
  const n = await rows.count();
  expect(n).toBeGreaterThan(1);
  await rows.first().click();
  await part.getByRole("radio", { name: "Unsauber" }).click();
  expect(Object.values((await stored(page)).tech ?? {}).some((t) => (t as { r: string }).r === "unsauber")).toBe(true);
  for (const btn of await part.locator(".drill-card .set-btn").all()) await btn.click();
  await expect(part.locator(".ex-row.done")).toHaveCount(1, { timeout: 6000 });
});

test("Intensiv: Schalter im Anpassen-Menü, löst Leise, Hinweis in der Einheit", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.locator(".day-btn").filter({ hasText: "Schwert und Bestie" }).click();
  await page.getByRole("button", { name: "Tag bearbeiten" }).click();
  await page.getByRole("button", { name: "Leise", exact: true }).click();
  await page.getByRole("button", { name: "Intensiv", exact: true }).click();
  await expect(page.getByRole("button", { name: "Leise", exact: true })).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByText(/etwa \d+ Min · \d+ Übung(en)? · Intensiv/)).toBeVisible();
  const st = await stored(page);
  expect(Object.values(st.energy ?? {})).toContain(true);
});

test("Bestien bleiben nach dem ersten Klick fest, auch wenn sich das Warm-up ändert", async ({ page }) => {
  // Cooper-Test (1.95) nicht fällig, sonst ersetzt er die Grundlage am Bonustag
  const f = fixture();
  await seed(page, { ...f, checkpoints: { ...(f.checkpoints ?? {}), "t-cooper": [{ date: f.plan[0].start, value: 2600 }] } } as typeof f);
  await page.goto("./");
  await page.locator(".day-btn").filter({ hasText: "Bonus" }).click();
  await page.locator(".ex-row").filter({ hasNotText: "Bestie" }).first().click();
  await page.getByRole("button", { name: "Satz 1" }).first().click();
  const pins = async () => {
    const st = await stored(page);
    const s = st.sessions.find((x: { role: string }) => x.role === "bonus");
    return JSON.stringify(s?.beastRuns ?? null);
  };
  const before = await pins();
  expect(Object.keys(JSON.parse(before)).length).toBeGreaterThanOrEqual(1);
  // Warm-up leeren: ändert die Zeitschätzung, die Bestien dürfen sich nicht ändern
  await page.getByRole("button", { name: "Warm-up bearbeiten", exact: true }).click();
  const rm = page.locator(".drill-remove");
  while (await rm.count()) await rm.first().click();
  await page.getByRole("button", { name: "Satz 2" }).first().click();
  expect(await pins()).toBe(before);
});

test("Satz antippen speichert das Ziel, „Zu schwer“ fragt den letzten Satz", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.locator(".day-btn").filter({ hasText: "Oberkörper", hasNotText: "Swing" }).click();
  // 1.55: die Übung liegt zu — erst ihre Zeile aufklappen
  await page.locator(".ex-row").filter({ hasText: "Cable Face Pull" }).first().click();
  const card = page.locator(".slot").filter({ has: page.getByText("Cable Face Pull", { exact: true }) });
  const dose = (await card.locator(".slot-dose strong").innerText()).match(/× (\d+)/)![1];
  for (let i = 1; i <= 4; i++) await card.getByRole("button", { name: `Satz ${i}`, exact: true }).click();
  let e = (await stored(page)).sessions[0].entries;
  const key = Object.keys(e).find((k) => k.includes("Cable Face Pull"))!;
  expect(e[key].sets.map((x: { reps: number }) => x.reps)).toEqual([+dose, +dose, +dose, +dose]);
  await card.getByRole("button", { name: "Zu schwer" }).click();
  await card.getByLabel("Geschaffte Wiederholungen").fill("9");
  e = (await stored(page)).sessions[0].entries;
  expect(e[key].sets.map((x: { reps: number }) => x.reps)).toEqual([+dose, +dose, +dose, 9]);
  await card.getByRole("button", { name: "Sehr leicht" }).click();
  e = (await stored(page)).sessions[0].entries;
  expect(e[key].sets.map((x: { reps: number }) => x.reps)).toEqual([+dose + 2, +dose + 2, +dose + 2, +dose + 2]);
  // Fertig: Die Übung klappt nach kurzer Zeit ein, Antippen öffnet sie wieder
  await page.locator("body").click({ position: { x: 5, y: 5 } });
  const done = page.getByRole("button", { name: "Face Pull erledigt, aufklappen" });
  await expect(done).toBeVisible({ timeout: 6000 });
  await done.click();
  await expect(card.getByRole("button", { name: "Sehr leicht" })).toBeVisible();
});

test("Onboarding Dein Jahr: Vorlage, Schwerpunkt, Vorschlag als Stapel (ohne Testwochen, 1.53)", async ({ page }) => {
  await seed(page, { ...fixture(), onboarded: false, plan: [], user: { ...fixture().user, skills: [] } });
  await page.goto("./");
  page.on("dialog", (d) => d.accept());
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "Weiter" }).click();
  await expect(page.getByRole("heading", { name: "Dein Jahr" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Weiter" })).toBeDisabled();
  await page.getByRole("button", { name: "Vorlage Semester-Rhythmus" }).click();
  await expect(page.locator(".sec-row").nth(3)).toBeVisible();
  await page.getByRole("radio", { name: "Schwerpunkt" }).click();
  await page.getByRole("radio", { name: "Kraft", exact: true }).click();
  await expect(page.getByRole("radio", { name: "zweimal im Jahr" })).toHaveCount(0);
  await page.getByRole("button", { name: "Vorschlag erstellen" }).click();
  await expect(page.locator(".stack-card").first()).toBeVisible();
  const st = await stored(page);
  expect(st.plan.length).toBeGreaterThan(2);
  expect(st.plan.every((b) => b.focusId)).toBe(true);
  expect(st.plan.filter((b) => b.focusId === "test").length).toBe(0);
  expect(st.yearAim).toBe("kraft");
  await page.getByRole("button", { name: "Weiter" }).click();
  await page.getByRole("button", { name: "Los geht's" }).click();
  expect((await stored(page)).onboarded).toBe(true);
});

test("Laufen ersetzen: Auslaufen wird Rudergerät, gleiche Zeit", async ({ page }) => {
  await seed(page, fixture("king"));
  await page.goto("./");
  await page.locator(".day-btn").filter({ hasText: "Chaos A" }).click();
  await expect(page.getByText("Lockeres Auslaufen")).toBeVisible();
  await page.getByRole("button", { name: "Tag bearbeiten" }).click();
  await page.getByRole("radio", { name: "Rudergerät" }).click();
  // 1.54: noch eingeklappt – die Zeile zeigt schon den Ersatz
  await expect(page.locator(".ex-name, .slot-name").filter({ hasText: "Rudergerät" })).toBeVisible();
  await expect(page.getByText("Lockeres Auslaufen")).toHaveCount(0);
});

test("Ansage-Drill: Start ruft Ansagen in großer Schrift, Stopp hält an, Runde von Hand abhaken", async ({ page }) => {
  await seed(page, fixture("scout"));
  await page.goto("./");
  await page.locator(".day-btn").filter({ hasText: "Reaktion" }).first().click();
  const card = page.locator(".collapse").filter({ hasText: "Ansage: Richtung" });
  await card.locator(".collapse-head").click();
  await card.getByRole("radio", { name: "Nur Schrift" }).click();
  await card.getByRole("button", { name: "Start" }).click();
  await expect(card.locator(".call-cue")).not.toHaveText("Bereit", { timeout: 6000 });
  await expect(card.locator(".call-cue")).toHaveText(/Links|Rechts|Vor|Zurück|Unten/);
  await card.getByRole("button", { name: "Stopp" }).click();
  await expect(card.locator(".call-stage")).toHaveCount(0);
  await card.getByRole("button", { name: "Runde 1" }).click();
  const st = await stored(page);
  expect(st.callMode).toBe("text");
  expect(st.sessions.some((s) => s.drills?.["ca:schritte"]?.[0])).toBe(true);
});

test("Skill-Karte Schwert in Kensei: Stufe und Ansage, Ja gibt beim Abschließen den Stern (2.4)", async ({ page }) => {
  // Sonntags springt Heute danach auf die neue Woche: Uhr auf Montag, sonst hängt der Test am Wochentag (2.9)
  await page.clock.setFixedTime(new Date(`${monday()}T09:00:00Z`));
  const st = fixture("kensei");
  st.equipment = st.equipment.map((e) => ({ ...e, has: { ...e.has, sword: true } }));
  st.schedule = { Mo: "g", Di: "g", Do: "g", Fr: "g" };
  st.user = { ...st.user, skills: ["schwert_hiebe"] };
  await seed(page, st);
  await page.goto("./");
  await page.locator(".day-btn").nth(3).click();
  await expect(page.getByText("Skill · Schwert ☆☆☆☆☆")).toBeVisible();
  await expect(page.getByText("Oberstich", { exact: true }).first()).toBeVisible();
  const card = page.locator(".collapse").filter({ hasText: "Ansage: Klinge" }).last();
  await card.locator(".collapse-head").click();
  await expect(card.getByText("Alle Hiebe sauber auf Ansage?")).toHaveCount(0);
  await card.getByRole("button", { name: "Runde 1" }).click();
  await card.getByRole("button", { name: "Runde 2" }).click();
  await card.getByRole("radio", { name: "Ja" }).click();
  await expect(card.getByText("hast du Schwert ★")).toBeVisible();
  await expect(page.getByText("1/3", { exact: true })).toBeVisible();
  expect((await stored(page)).user.skills).toEqual(["schwert_hiebe"]);
  await page.getByRole("button", { name: /abschließen/i }).last().click();
  await expect.poll(async () => (await stored(page)).user.skills).toContain("schwert_ruf_1");
  // Vor Freitag wird auf heute gebucht und der nächste offene Tag gezeigt: zurück zur erledigten Einheit
  await page.locator(".day-btn").filter({ hasText: "✓" }).first().click();
  await expect(page.getByText("Skill · Schwert ★☆☆☆☆")).toBeVisible();
  await page.getByRole("button", { name: /Setup|Einstellungen/ }).first().click();
  await page.getByText("Können", { exact: true }).first().click();
  await page.getByText("Schwert ★☆☆☆☆").click();
  await expect(page.getByRole("checkbox", { name: /Auf Ansage/ }).first()).toBeChecked();
});

test("Stand: Jahresnetz oben, darunter Leistung gegen Normen, Verlauf eine Ebene; Setup liegt oben rechts (1.94)", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.getByRole("button", { name: "Stand", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Dein Jahr" })).toBeVisible();
  await expect(page.locator(".net-plan")).toHaveCount(1);
  await page.locator(".net-label").filter({ hasText: "Kraft" }).first().click();
  await expect(page.locator(".net-detail")).toContainText("Kraft");
  await expect(page.getByText(/Lücke|fehlt|Aufmerksamkeit/)).toHaveCount(0);
  expect(await page.locator(".collapse-head").filter({ hasText: "Verlauf" }).count()).toBeLessThanOrEqual(1);
  // Leistung (1.94): direkt unter dem Netz, jede Größe mit Norm als Zeile; keine Achsen-Details und kein Volumen mehr
  const perf = page.getByLabel("Leistung");
  await expect(perf.getByRole("heading", { name: "Leistung" })).toBeVisible();
  await expect(perf.locator(".perf-name").filter({ hasText: "VO₂max" })).toBeVisible();
  await expect(perf.locator(".perf-name").filter({ hasText: "Standweitsprung" })).toBeVisible();
  const order = await page.locator(".dash > section").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") ?? e.querySelector("h2")?.textContent));
  expect(order.indexOf("Leistung")).toBe(order.indexOf("Dein Jahr") + 1);
  await expect(page.locator(".collapse-head").filter({ hasText: "Details je Achse" })).toHaveCount(0);
  await expect(page.getByLabel("Volumen diese Woche")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Jahr gestalten" })).toHaveCount(0);
  await page.getByRole("button", { name: "Setup", exact: true }).click();
  await expect(page.getByText("Equipment-Profile")).toBeVisible();
  await expect(page.getByText("Getauschte Übungen")).toHaveCount(0);
});

test("Einheit: Teile mit Überschrift, Warm-up zu, Training offen, Weitsprung nicht bei Leise (1.60)", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.locator(".day-btn").first().click();
  const titles = await page.locator(".part-title").allInnerTexts();
  expect(titles.some((t) => /WARM-UP|Warm-up/i.test(t))).toBe(true);
  expect(titles.some((t) => /TRAINING|Training/i.test(t))).toBe(true);
  await expect(page.locator(".part-title").filter({ hasText: /Warm-up/i }).first()).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator(".part-title").filter({ hasText: /Training/i }).first()).toHaveAttribute("aria-expanded", "true");
});

test.describe("Zeitstrahl", () => {
  test.use({ colorScheme: "dark", viewport: { width: 390, height: 844 } });
  test("ganzes Jahr ohne Scrollen, Ab heute gemerkt, Zeichen antippen zeigt Details, Jahresbilanz im Jahr-Reiter (1.57)", async ({ page }) => {
    const st = fixture();
    st.plan = st.plan.map((b) => ({ ...b, meso: "m1", klammer: "muskel", kcal: "deficit" }));
    await seed(page, st);
    await page.goto("./");
    await page.getByRole("button", { name: "Jahr", exact: true }).click();
    const yp = page.locator(".yp").first();
    await expect(yp).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect(await yp.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await page.screenshot({ path: "test-results/timeline-plan.png" });
    await page.getByRole("radio", { name: "Ab heute" }).first().click();
    expect((await stored(page)).yearView).toBe("ahead");
    await page.locator(".yp-kl").first().click();
    await expect(page.locator(".yp-detail")).toContainText("Muskelaufbau");
    await expect(page.locator(".yp-detail")).toContainText("Defizit");
    await page.locator(".yp-chip").first().click();
    await expect(page.locator(".stack-card.flash")).toHaveCount(1);
    await expect(page.getByLabel("Jahresbilanz")).toContainText("Muskelaufbau");
    await expect(page.getByLabel("Jahresbilanz")).toContainText("10 Wo.");
    await page.getByRole("button", { name: "Stand", exact: true }).click();
    await expect(page.locator(".yp")).toHaveCount(0);
    await page.screenshot({ path: "test-results/timeline-stand.png", fullPage: true });
  });
});

test("Letzte Ordenswoche: Vorschlag, den nächsten Orden nach Schwachstellen zu planen (1.57)", async ({ page }) => {
  const st = fixture();
  const end = new Date(`${st.plan[0].start}T12:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 6);
  st.plan[0] = { ...st.plan[0], end: end.toISOString().slice(0, 10) };
  await seed(page, st);
  await page.goto("./");
  await expect(page.getByText(/Nächster Orden: nach Schwachstellen planen/)).toBeVisible();
  await page.getByRole("button", { name: "Nach Schwachstellen planen" }).click();
  await expect(page.getByRole("tab", { name: /1 · Ziel/ })).toBeVisible();
});

test("Befinden: Einheit mit +3 abschließen speichert den Wert, Stand zeigt die Karte", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.locator(".day-btn").filter({ hasText: "Unterkörper" }).click();
  await page.locator(".ex-row").first().click();
  await page.getByRole("button", { name: "Satz 1" }).first().click();
  // 1.65: Befinden steht im Cool-down
  await expect(page.getByRole("radiogroup", { name: "Befinden" })).toHaveCount(0);
  await page.locator(".part-title").filter({ hasText: /Cool-down/i }).click();
  await page.getByRole("radiogroup", { name: "Befinden" }).getByRole("radio", { name: "+3" }).click();
  await page.getByRole("button", { name: "Einheit abschließen" }).click();
  const st = await stored(page);
  expect(st.feeling.map((f) => f.value)).toEqual([3]);
  await page.getByRole("button", { name: "Stand", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Befinden" })).toBeVisible();
  await expect(page.getByText("Noch zu wenige Einheiten mit Befinden.")).toBeVisible();
  await page.getByLabel("Leistung").screenshot({ path: "test-results/performance-card.png" });
});

test("Ideenparkplatz: Idee notieren, abhaken", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.getByRole("button", { name: "Jahr", exact: true }).click();
  await page.getByRole("button", { name: "Idee notieren" }).click();
  await page.getByLabel("Idee").fill("Kettlebell-Sport ausprobieren");
  await page.getByLabel("Idee").press("Enter");
  await page.getByRole("button", { name: "Idee notieren" }).click();
  await page.getByLabel("Idee").fill("Kletterblock im Sommer");
  await page.getByRole("button", { name: "Merken" }).click();
  await page.getByRole("button", { name: /Ideen für später/ }).click();
  await page.getByRole("checkbox", { name: "Kettlebell-Sport ausprobieren" }).check();
  const st = await stored(page);
  expect(st.ideas?.map((i) => [i.text, !!i.done])).toEqual([["Kettlebell-Sport ausprobieren", true], ["Kletterblock im Sommer", false]]);
});

test("Notiz an der Übung: anlegen, bleibt nach dem Neuladen, gilt nur am eigenen Ort", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.locator(".day-btn").filter({ hasText: "Unterkörper" }).click();
  await page.locator(".ex-row").first().click();
  const slot = page.locator(".slot").first();
  const name = (await slot.locator(".slot-name").textContent())!;
  await slot.getByRole("button", { name: "Notiz zur Übung" }).click();
  await slot.getByRole("textbox", { name: "Notiz zur Übung" }).fill("Sitz 4");
  await slot.getByRole("textbox", { name: "Notiz zur Übung" }).press("Enter");
  await expect(slot.locator(".ex-note")).toHaveText("Sitz 4");
  await expect(slot.getByRole("button", { name: "Notiz zur Übung" })).toHaveCount(0);
  await page.reload();
  await page.locator(".day-btn").filter({ hasText: "Unterkörper" }).click();
  await page.locator(".ex-row").first().click();
  await expect(page.locator(".slot").first().locator(".ex-note")).toHaveText("Sitz 4");
  const st = await stored(page);
  const key = Object.keys(st.exNotes ?? {})[0];
  const pid = key.split("|")[0];
  expect(key).toBe(`${pid}|${name}`);
  expect(["g", "h"]).toContain(pid);
  // Anderes Profil: die Notiz gehört dort nicht hin
  await page.evaluate((s) => localStorage.setItem("order:v1", s), JSON.stringify({ ...st, exNotes: { [`${pid === "g" ? "h" : "g"}|${name}`]: "Sitz 4" } }));
  await page.reload();
  await page.locator(".day-btn").filter({ hasText: "Unterkörper" }).click();
  await expect(page.locator(".ex-note")).toHaveCount(0);
});

test("Hilfe: Abschnitte zu, Suche öffnet Treffer und blendet den Rest aus", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.getByRole("button", { name: "Anleitung" }).click();
  const dlg = page.getByRole("dialog");
  await expect(dlg.locator("details.help-sec[open]")).toHaveCount(0);
  await dlg.getByRole("searchbox", { name: "How-to durchsuchen" }).fill("Zuspitzung");
  await expect(dlg.locator("details.help-sec[open]").first()).toContainText("Zuspitzung");
  await expect(dlg.locator("details.help-sec:not([hidden])")).toHaveCount(await dlg.locator("details.help-sec[open]").count());
  await expect(dlg.locator(".help-search span")).toHaveText(/Frage/);
  await dlg.getByRole("searchbox", { name: "How-to durchsuchen" }).fill("");
  await expect(dlg.locator("details.help-sec[open]")).toHaveCount(0);
  await expect(dlg.locator("details.help-sec[hidden]")).toHaveCount(0);
});

test("Skill-Karte im Kensei: Mülleimer löscht sie nach Rückfrage nur für heute, der Stift holt sie zurück (1.67, 1.99)", async ({ page }) => {
  await seed(page, fixture("kensei"));
  await page.goto("./");
  await page.locator(".day-btn").first().click();
  const part = page.locator(".part", { hasText: "Skill" });
  await expect(part.first()).toBeVisible();
  await part.first().locator(".ex-row").first().click();
  await page.getByRole("button", { name: "Für heute löschen", exact: true }).first().click();
  await page.getByRole("button", { name: "Ja", exact: true }).click();
  const st = await stored(page);
  expect(Object.values(st.dropToday ?? {}).flat()).toContain("slot");
  await expect(page.locator(".adjust-btn .dot-changed")).toBeVisible();
  await page.locator(".adjust-btn").click();
  await page.getByRole("button", { name: /Heutigen Trainingstag wiederherstellen/ }).click();
  await expect(page.locator(".adjust-btn .dot-changed")).toHaveCount(0);
});

test("Orden wechseln: Vorschau alt und neu, erst Übernehmen ändert den Plan (1.99)", async ({ page }) => {
  const st = fixture("slayer");
  await seed(page, st);
  await page.goto("./");
  await page.getByRole("button", { name: "Jahr", exact: true }).click();
  await page.locator(".sc-name").first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Orden wechseln" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.locator(".sc-alt").first().click();
  await expect(dlg.getByText("Neu", { exact: true })).toBeVisible();
  expect((await stored(page)).plan.length).toBe(1);
  await page.screenshot({ path: "test-results/switch.png", fullPage: true });
  await dlg.getByRole("button", { name: "Übernehmen" }).click();
  const s = await stored(page);
  expect(s.plan.length).toBeGreaterThan(1);
  expect(s.orderSwitches?.length).toBe(1);
  expect(s.plan[0].focusId).toBe("slayer");
});

test("Reps for Time: Uhr, Zeit eintragen, Frage nach dem Absetzen, Karte klappt zu; Stand zeigt Muster und Puls (1.99)", async ({ page }) => {
  const st = fixture("slayer");
  await seed(page, st);
  await page.goto("./");
  let found = false;
  for (const d of await page.locator(".day-btn").all()) {
    await d.click();
    const row = page.locator(".ex-row", { hasText: "auf Zeit" });
    if (await row.count()) { await row.first().click(); found = true; break; }
  }
  expect(found).toBe(true);
  await page.locator(".card", { hasText: "Reps for Time" }).getByPlaceholder("oder mm.ss").fill("3.10");
  await page.locator(".card", { hasText: "Reps for Time" }).getByPlaceholder("oder mm.ss").press("Enter");
  await page.screenshot({ path: "test-results/rft.png", fullPage: true });
  let s = await stored(page);
  expect(Object.values(s.rftTimes ?? {}).flat()[0]?.seconds).toBe(190);
  await page.locator(".card", { hasText: "Reps for Time" }).getByRole("radio", { name: "Gar nicht", exact: true }).click();
  s = await stored(page);
  expect(s.sessions.find((x) => x.rft)?.rft?.breaks).toBe(0);
  await page.screenshot({ path: "test-results/rft2.png", fullPage: true });
  // Mit der Antwort klappt die Karte zu
  await expect(page.locator(".card", { hasText: "Reps for Time" })).toHaveCount(0);
  await expect(page.locator(".ex-row.done", { hasText: "3:10" })).toBeVisible();
  await page.getByRole("button", { name: "Stand", exact: true }).click();
  await page.getByRole("button", { name: /Sätze diese Woche/ }).click();
  await expect(page.getByText("Drücken waagerecht")).toBeVisible();
  await page.getByText("Verlauf aus dem Puls schätzen").click();
  await page.getByLabel("Ruhepuls").fill("52");
  await page.getByLabel("Maximalpuls").fill("186");
  await page.getByLabel("Maximalpuls").locator("xpath=..").getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByText(/Aus dem Puls ≈ 54,7/)).toBeVisible();
  await page.screenshot({ path: "test-results/stand.png", fullPage: true });
});

test("Slayer-Montag: Side Hyperextension mit Scheibe bleibt im Superset, Zeile mit //", async ({ page }) => {
  const f = fixture("slayer");
  await seed(page, { ...f, user: { ...f.user, bodyweight: 85 }, swaps: { "w-do-6a:g": "Side Hyperextension" },
    slots: { "w-do-6a|Side Hyperextension": { weight: 5, target: 20, stage: 0, fb: [], topHits: 0, updated: "2026-12-01", loaded: true } } } as never);
  await page.goto("./");
  await page.locator(".day-btn").first().click();
  const row = page.locator(".ex-row", { hasText: "Skipping Jumps" });
  await expect(row).toContainText("Side Hyperextension");
  await expect(row).toContainText("//");
  // Koppeln und Lösen erst nach dem Stift (1.59.2)
  await expect(page.getByRole("button", { name: /Mit nächster als Superset/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Supersets und Reihenfolge bearbeiten" }).click();
  await expect(page.getByRole("button", { name: "Side Hyperextension lösen" })).toBeVisible();
});

test("Messpunkt: Mülleimer (früher „Nicht heute“) – bleibt weg, auch nach Auf- und Zuklappen und Neuladen (1.62, 1.67)", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.locator(".day-btn").filter({ hasText: "Unterkörper" }).click();
  // ein echter Messpunkt, nicht die Schwerpunkt-Karte im selben Stil
  const card = page.locator(".messpunkt").filter({ hasText: "Burpees" }).first();
  await expect(card).toBeVisible();
  const before = await page.locator(".messpunkt").count();
  await card.locator(".collapse-head").click();
  await card.getByRole("button", { name: "Für heute löschen", exact: true }).click();
  await card.getByRole("button", { name: "Ja", exact: true }).click();
  await expect(page.locator(".messpunkt")).toHaveCount(before - 1);
  const st = await stored(page);
  expect(Object.keys(st.messLater ?? {}).length).toBe(1);
  await page.reload();
  await page.locator(".day-btn").filter({ hasText: "Unterkörper" }).click();
  await expect(page.locator(".messpunkt")).toHaveCount(before - 1);
});

test("Training per Griff umsortieren gilt nur für diese Einheit (1.89)", async ({ page }) => {
  await seed(page, fixture("kensei"));
  await page.goto("./");
  await page.locator(".day-btn").first().click();
  await expect(page.locator(".drag-grip")).toHaveCount(0);
  await page.getByRole("button", { name: "Supersets und Reihenfolge bearbeiten" }).click();
  const rows = page.locator(".drag-item");
  await expect(rows.first()).toBeVisible();
  const before = await rows.locator(".ex-row").allInnerTexts();
  const grip = rows.nth(1).locator(".drag-grip");
  await rows.nth(1).evaluate((e) => e.scrollIntoView({ block: "center" }));
  const from = await grip.boundingBox();
  const to = await rows.first().boundingBox();
  await page.mouse.move(from!.x + from!.width / 2, from!.y + from!.height / 2);
  await page.mouse.down();
  await page.mouse.move(from!.x + from!.width / 2, to!.y + 4, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => Object.keys((await stored(page)).dayOrder ?? {}).length).toBe(1);
  const after = await rows.locator(".ex-row").allInnerTexts();
  expect(after[0]).toBe(before[1]);
  expect(after[1]).toBe(before[0]);
});

test("Verschieben, dann koppeln: verbindet die Übung, die gerade darunter steht (2.1)", async ({ page }) => {
  await seed(page, fixture("kensei"));
  await page.goto("./");
  await page.locator(".day-btn").first().click();
  await page.getByRole("button", { name: "Supersets und Reihenfolge bearbeiten" }).click();
  const rows = page.locator(".drag-item");
  await expect(rows.first()).toBeVisible();
  const n = await rows.count();
  // Letzte Einzelübung mit Kopplung unter die zweite Karte ziehen
  const names = async () => (await rows.locator(".ex-row").allInnerTexts()).map((x) => x.split("\n")[1] ?? x);
  const before = await names();
  const grip = rows.nth(3).locator(".drag-grip");
  await rows.nth(2).evaluate((e) => e.scrollIntoView({ block: "center" }));
  const from = await grip.boundingBox(), to = await rows.nth(2).boundingBox();
  await page.mouse.move(from!.x + from!.width / 2, from!.y + from!.height / 2);
  await page.mouse.down();
  await page.mouse.move(from!.x + from!.width / 2, to!.y + 4, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => (await names())[2]).toBe(before[3]);
  await rows.nth(1).getByRole("button", { name: /Mit nächster als Superset/ }).click();
  await expect(rows).toHaveCount(n - 1);
  // Die Karte bleibt an zweiter Stelle und enthält die hochgezogene Übung
  const joined = await rows.nth(1).locator(".ex-row").innerText();
  expect(joined).toContain(before[3].replace(" //", ""));
  expect(joined).toContain(before[1].replace(" //", ""));
});

test("Halteübung im Superset: Pause nach dem Halten (2.2)", async ({ page }) => {
  await page.clock.install();
  await seed(page, fixture("kensei"));
  await page.goto("./");
  await page.locator(".day-btn").nth(1).click();
  const row = page.locator(".ex-row", { hasText: "Hollow Hold" }).first();
  await row.click();
  await page.locator(".slot", { hasText: "Hollow Hold" }).locator(".set-btn").first().click();
  await page.clock.runFor(30_000);
  await expect(page.getByText("Pause, dann nächste Runde").first()).toBeVisible();
});

/** Freelancer mit den Tagen Mo Di Do Fr, Interview geöffnet */
async function freelancer(page: Page, schedule: AppState["schedule"] = { Mo: "g", Di: "g", Do: "h", Fr: "g" }) {
  const st = fixture("freelancer");
  st.schedule = schedule;
  await seed(page, st);
  await page.goto("./");
  await page.getByRole("button", { name: "Freelancer einrichten" }).click();
  const m = page.getByRole("dialog"), next = () => m.getByRole("button", { name: "Weiter" }).click();
  const day = (d: string, who: string) => m.getByRole("radiogroup", { name: d, exact: true }).getByRole("radio", { name: who }).click();
  return { m, next, day, end: st.plan[0].end };
}

test("Freelancer: viermal eine andere App, ein Tag von Order, zwölf Wochen, abhaken und zurücknehmen (2.9)", async ({ page }) => {
  const { m, next, day, end } = await freelancer(page);
  for (const d of ["Montag", "Dienstag", "Donnerstag", "Freitag"]) await day(d, "Extern");
  await day("Samstag", "Order");
  await m.getByLabel("Ort Samstag").selectOption("h");
  await expect(m.getByText("4 Einheiten von außen, 1 von Order.")).toBeVisible();
  await page.screenshot({ path: "test-results/iv-1-woche.png" });
  await next();
  await expect(m.getByRole("button", { name: "Weiter" })).toBeDisabled();
  await m.getByLabel("Name", { exact: true }).fill("Athletik 12");
  await page.screenshot({ path: "test-results/iv-2-name.png" });
  await next();
  await page.screenshot({ path: "test-results/iv-3-genau.png" });
  await next();
  await expect(m.getByRole("button", { name: "Weiter" })).toBeDisabled();
  await m.getByRole("radiogroup", { name: "Muskelaufbau" }).getByRole("radio", { name: "viel" }).click();
  for (const a of ["Kraft", "Kondition"]) await m.getByRole("radiogroup", { name: a, exact: true }).getByRole("radio", { name: "etwas" }).click();
  await page.screenshot({ path: "test-results/iv-4-inhalt.png" });
  await next();
  await page.screenshot({ path: "test-results/iv-5-zeit.png" });
  await next();
  await expect(m.getByText(/zu kurz kommt: Ausdauer/)).toBeVisible();
  await m.getByRole("radio", { name: /Selbst wählen/ }).click();
  await expect(m.getByRole("button", { name: "Weiter" })).toBeDisabled();
  await m.getByRole("button", { name: "Skill", exact: true }).click();
  await page.screenshot({ path: "test-results/iv-6-ziel.png" });
  await next();
  await expect(m.getByText("Mo, Di, Do, Fr · Athletik 12")).toBeVisible();
  await expect(m.getByText("Samstag · Skill")).toBeVisible();
  for (let i = 0; i < 2; i++) await m.getByRole("button", { name: "Eine Woche länger" }).click();
  await expect(m.getByText("12 Wochen", { exact: true })).toBeVisible();
  await page.screenshot({ path: "test-results/iv-7-fertig.png" });
  await m.getByRole("button", { name: "Ab jetzt so trainieren" }).click();
  await expect(page.locator(".hero-focus")).toHaveText("Athletik 12");
  await expect(page.locator(".hero-week")).toContainText("/12");
  await expect(page.getByText("Ordensstart")).toHaveCount(0);
  await expect(page.locator(".day-btn")).toHaveCount(5);
  await page.locator(".day-btn").nth(0).click();
  await page.getByRole("radio", { name: "+3" }).click();
  await page.screenshot({ path: "test-results/iv-8-heute.png" });
  await page.getByRole("button", { name: "Einheit erledigt" }).click();
  let s = await stored(page);
  expect(s.plan[0].end > end).toBe(true);
  expect(s.plan[0].schedule).toMatchObject({ Mo: "g", Sa: "h", Mi: null });
  expect(s.schedule.Sa).toBeUndefined();
  expect(s.sessions[0].plan!.own!.tick).toBe(true);
  expect(s.feeling.map((x) => x.value)).toEqual([3]);
  // Die anderen Tage bleiben offen, egal welcher Wochentag heute ist
  await expect(page.locator(".day-btn")).toHaveCount(5);
  await page.reload();
  await page.locator(".day-btn.done").click();
  await page.getByRole("button", { name: "Haken zurücknehmen" }).click();
  s = await stored(page);
  expect(s.sessions.filter((x) => x.done)).toHaveLength(0);
  expect(s.feeling).toHaveLength(0);
  await page.getByRole("button", { name: "Einheit erledigt" }).click();
  // Orders Tag: normale Einheit mit Karten
  await page.locator(".day-btn").nth(4).click();
  await expect(page.getByRole("button", { name: "Einheit abschließen" })).toBeVisible();
  await page.screenshot({ path: "test-results/iv-9-order.png", fullPage: true });
  await page.locator("nav").getByRole("button", { name: /Jahr/ }).click();
  await expect(page.getByText("Athletik 12").first()).toBeVisible();
  await page.locator("nav").getByRole("button", { name: /Almanach/ }).click();
  await page.getByText("Log", { exact: true }).first().click();
  await expect(page.getByText(/Athletik 12 · Einheit 1/).first()).toBeVisible();
});

test("Freelancer: zwei Quellen, Personal Training zum Loggen mit eigener Übung, Fußball grob mit Körperkarte (2.9)", async ({ page }) => {
  const { m, next, day } = await freelancer(page);
  await day("Dienstag", "Extern");
  await day("Donnerstag", "Extern");
  await next();
  await m.getByRole("button", { name: "Personal Training" }).click();
  await m.getByRole("button", { name: "Donnerstag" }).click(); // abwählen: andere Quelle
  await next();
  await expect(m.getByRole("radio", { name: /alles loggen/ })).toHaveAttribute("aria-checked", "true");
  await next();
  await m.getByLabel("Übung suchen").fill("back squat");
  await m.getByRole("button", { name: "BB Back Squat", exact: true }).click();
  await m.getByLabel("Wiederholungen BB Back Squat").fill("5");
  await m.getByLabel("Übung suchen").fill("Belt Squat March");
  await m.getByRole("button", { name: /als eigene Übung anlegen/ }).click();
  await m.locator("svg").first().getByRole("button", { name: /Quadrizeps/ }).locator("ellipse").first().click();
  await m.getByRole("button", { name: "Übung anlegen" }).click();
  await expect(m.getByText("Belt Squat March")).toBeVisible();
  await next();
  await m.getByRole("button", { name: "Bis 60 Min" }).click();
  await expect(m.getByText(/^Vorschlag: /)).toBeVisible();
  await next();
  await expect(m.getByText("Was steht am Donnerstag an?")).toBeVisible();
  await m.getByRole("button", { name: "Fußball" }).click();
  await next(); await next();
  await m.getByRole("button", { name: "Rumpf (etwas)" }).click();
  await expect(m.getByRole("button", { name: "Rumpf", exact: true })).toHaveAttribute("aria-pressed", "false");
  await next(); await next(); await next();
  await expect(m.getByText("Dienstag · Personal Training")).toBeVisible();
  await expect(m.getByText("Donnerstag · Fußball")).toBeVisible();
  // Aus der Übersicht eine Frage ändern und zurück
  await m.getByRole("button", { name: /Order achtet auf/ }).click();
  await m.getByRole("radio", { name: /Selbst wählen/ }).click();
  await m.getByRole("button", { name: "Muskelaufbau" }).click();
  await next();
  await expect(m.getByRole("button", { name: /Order achtet auf/ })).toContainText("Muskelaufbau");
  await m.getByRole("button", { name: /Ab jetzt so trainieren|Speichern/ }).click();
  const s = await stored(page);
  expect(s.plan[0].own!.units.map((u) => [u.day, u.name, u.fill ?? 0])).toEqual([["Di", "Personal Training", 60], ["Do", "Fußball", 0]]);
  expect(s.plan[0].own!.units[1].muscles!.Rumpf).toBeUndefined();
  expect(s.plan[0].schedule).toBeUndefined();
  await page.locator(".day-btn").nth(1).click();
  await expect(page.getByText("Von außen, das Ende hat Order aufgefüllt.")).toBeVisible();
  for (const n of ["BB Back Squat", "Belt Squat March"]) await expect(page.locator(".ex-name, .slot-name").filter({ hasText: n }).first()).toBeVisible();
  await page.locator(".day-btn").nth(2).click();
  await expect(page.getByText("Von außen: Trainiere dort, hak hier ab.")).toBeVisible();
  await page.locator(".day-btn").nth(0).click();
  await expect(page.getByText(/^Von außen/)).toHaveCount(0);
  await page.reload();
  await page.locator(".day-btn").nth(1).click();
  await expect(page.locator(".ex-name, .slot-name").filter({ hasText: "Belt Squat March" }).first()).toBeVisible();
});

test("Freelancer: Übungen mit einem Haken, Tag kopieren, Aufgefülltes als Karte (2.9)", async ({ page }) => {
  const { m, next, day } = await freelancer(page, { Mo: "g", Do: "g" });
  await day("Montag", "Extern");
  await day("Donnerstag", "Extern");
  await next();
  await m.getByLabel("Name", { exact: true }).fill("Kurs");
  await next();
  await m.getByRole("radio", { name: /ein Haken/ }).click();
  await next();
  await m.getByLabel("Übung suchen").fill("back squat");
  await m.getByRole("button", { name: "BB Back Squat", exact: true }).click();
  await expect(m.getByRole("button", { name: "Weiter" })).toBeDisabled();
  await m.getByRole("radio", { name: "Do", exact: true }).click();
  await m.getByRole("button", { name: "Wie Montag" }).click();
  await next();
  await m.getByRole("button", { name: "Bis 45 Min" }).click();
  await next(); await next();
  await m.getByRole("button", { name: "Ab jetzt so trainieren" }).click();
  await page.locator(".day-btn").nth(0).click();
  await expect(page.locator(".outside-list")).toContainText("BB Back Squat");
  await expect(page.getByText("Danach ergänzt Order:")).toBeVisible();
  await expect(page.locator(".ex-name, .slot-name").filter({ hasText: "BB Back Squat" })).toHaveCount(0);
  await page.screenshot({ path: "test-results/iv-10-kurs.png", fullPage: true });
  await page.getByRole("button", { name: "Einheit abschließen" }).click();
  const s = await stored(page);
  expect(s.sessions.filter((x) => x.done)).toHaveLength(1);
  expect(s.sessions[0].plan!.own!.tick).toBe(true);
});
