import { expect, test } from "@playwright/test";
import fs from "node:fs";
import { fixture, seed, stored } from "./fixture";

test("Einheit abschließen: Satz eintragen, abschließen, im Log", async ({ page }) => {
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
  const before = await page.locator(".ex-row").count();
  await page.getByRole("button", { name: "Anpassen für heute" }).click();
  await page.getByRole("button", { name: "Kurz", exact: true }).click();
  await expect(page.getByRole("button", { name: "Kurz", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(/etwa \d+ Min · \d+ Übung(en)? · Kurz/)).toBeVisible();
  // Kurz behält die Kernübungen, kürzt nur — nie mehr Zeilen als vorher (1.55: zugeklappte Karten)
  expect(await page.locator(".ex-row").count()).toBeLessThanOrEqual(before);
  await page.getByText(/^Kurz: jeden /).click();
  const st = await stored(page);
  expect(Object.values(st.dayFlags ?? {}).filter((f) => f?.short).length).toBe(1);
});

test("Fällt aus: Woche verdichten, Bericht, doch trainieren", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.locator(".day-btn").first().click();
  await page.getByRole("button", { name: "Anpassen für heute" }).click();
  await page.getByRole("button", { name: "Fällt aus", exact: true }).click();
  await expect(page.getByRole("heading", { name: /fällt aus$/ })).toBeVisible();
  await expect(page.locator(".day-btn").first()).toContainText("fällt aus");
  await expect(page.getByText("Andere Tage bis +15 Min")).toBeVisible();
  let st = await stored(page);
  expect(Object.values(st.dayAdj ?? {}).some((x) => (x as { skip?: boolean }).skip)).toBe(true);
  await page.getByRole("button", { name: "Doch trainieren" }).click();
  await expect(page.locator(".ex-row").first()).toBeVisible();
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
  await seed(page);
  await page.goto("./");
  await page.locator(".part-title").filter({ hasText: "Warm-up" }).first().click();
  const row = page.locator(".part").first().locator(".ex-row").filter({ hasText: /je Seite|R .*L / }).first();
  test.skip((await row.count()) === 0, "kein Seiten-Drill im Warm-up dieses Tages");
  await row.click();
  const left = page.locator(".drill-group").filter({ hasText: "Links" }).locator(".set-btn").first();
  test.skip((await left.count()) === 0, "kein Seiten-Drill im Warm-up dieses Tages");
  await left.click();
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
  await page.getByRole("button", { name: "Anpassen für heute" }).click();
  await page.getByRole("button", { name: "Leise", exact: true }).click();
  await page.getByRole("button", { name: "Intensiv", exact: true }).click();
  await expect(page.getByRole("button", { name: "Leise", exact: true })).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByText(/etwa \d+ Min · \d+ Übung(en)? · Intensiv/)).toBeVisible();
  const st = await stored(page);
  expect(Object.values(st.energy ?? {})).toContain(true);
});

test("Bestien bleiben nach dem ersten Klick fest, auch wenn sich das Warm-up ändert", async ({ page }) => {
  await seed(page);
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
  await page.getByRole("button", { name: "Anpassen für heute" }).click();
  await page.getByRole("radio", { name: "Rudergerät" }).click();
  // 1.54: noch eingeklappt – die Zeile zeigt schon den Ersatz
  await expect(page.locator(".ex-name, .slot-name").filter({ hasText: "Rudergerät" })).toBeVisible();
  await expect(page.getByText("Lockeres Auslaufen")).toHaveCount(0);
});

test("Testwoche: Testtag mit Warm-up zum Abhaken für den ganzen Tag und Cool-down am Ende", async ({ page }) => {
  const st = fixture();
  st.plan = [{ id: "t1", focusId: "test", label: "Testwoche", start: st.plan[0].start, end: st.plan[0].start.slice(0, 8) + st.plan[0].start.slice(8), load: "medium", travel: false }];
  const d = new Date(`${st.plan[0].start}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 6);
  st.plan[0].end = d.toISOString().slice(0, 10);
  await seed(page, st);
  await page.goto("./");
  await page.locator(".day-btn").filter({ hasText: "Park" }).click();
  await expect(page.locator(".collapse-head").filter({ hasText: "Warm-up" })).toHaveCount(1);
  await expect(page.locator(".collapse-head").filter({ hasText: "Cool-down" })).toHaveCount(1);
  await page.locator(".collapse-head").filter({ hasText: "Warm-up" }).click();
  await page.locator(".drill .set-btn").filter({ hasText: "×" }).first().click();
  const saved = await stored(page);
  expect(Object.keys(saved.testDrills?.["t1:Park"] ?? {}).length).toBe(1);
  // Tagesbilanz, sobald ein Wert da ist
  await page.locator(".test-row").filter({ hasText: "Standweitsprung" }).locator("input").first().fill("230");
  await page.locator(".test-row").filter({ hasText: "Standweitsprung" }).getByRole("button", { name: "Speichern" }).click();
  await expect(page.locator(".tw-sum")).toContainText("Standweitsprung");
  await expect(page.locator(".tw-result")).toHaveCount(0);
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

test("Stand: Jahresnetz oben, Details je Achse aufklappbar, Verlauf eine Ebene; Setup liegt oben rechts (1.60)", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.getByRole("button", { name: "Stand", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Dein Jahr" })).toBeVisible();
  await expect(page.locator(".net-plan")).toHaveCount(1);
  await page.locator(".net-label").filter({ hasText: "Kraft" }).first().click();
  await expect(page.locator(".net-detail")).toContainText("Kraft");
  await expect(page.getByText(/Lücke|fehlt|Aufmerksamkeit/)).toHaveCount(0);
  expect(await page.locator(".collapse-head").filter({ hasText: "Verlauf" }).count()).toBeLessThanOrEqual(1);
  await page.locator(".collapse-head").filter({ hasText: "Details je Achse" }).click();
  await expect(page.getByText("Kraftausdauer", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Messpunkte" })).toBeVisible();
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
  // Volumen Soll-Ist: geplant als Umriss, erledigt gefüllt
  const vol = page.getByLabel("Volumen diese Woche");
  await expect(vol.getByRole("heading", { name: "Volumen diese Woche" })).toBeVisible();
  await expect(vol.locator(".vol-planned").first()).toBeAttached();
  await vol.screenshot({ path: "test-results/volume-card.png" });
});

test("Ideenparkplatz: Idee notieren, abhaken, in der Testwoche sichtbar", async ({ page }) => {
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
  let st = await stored(page);
  expect(st.ideas?.map((i) => [i.text, !!i.done])).toEqual([["Kettlebell-Sport ausprobieren", true], ["Kletterblock im Sommer", false]]);
  // Testwoche: die offene Idee wartet
  st = { ...st, plan: st.plan.map((b) => ({ ...b, focusId: "test" })) };
  await page.evaluate((s) => localStorage.setItem("order:v1", s), JSON.stringify(st));
  await page.reload();
  await expect(page.getByText("1 Idee wartet.")).toBeVisible();
  await expect(page.getByText("Kletterblock im Sommer")).toBeVisible();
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

test("Schwerpunkt: „Für diesen Orden entfernen“ schaltet ihn für die Phase ab", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  let found = false;
  for (const d of await page.locator(".day-btn").all()) {
    await d.click();
    const card = page.getByText(/^Schwerpunkt:|^Mehr vom Ordensziel/).first();
    if (await card.count()) { await card.click(); found = true; break; }
  }
  expect(found).toBe(true);
  await page.getByRole("button", { name: "Für diesen Orden entfernen" }).click();
  await page.getByRole("button", { name: "Entfernen", exact: true }).click();
  expect((await stored(page)).plan.some((b: { sharpen?: string }) => b.sharpen === "off")).toBe(true);
  await expect(page.getByText(/^Schwerpunkt:|^Mehr vom Ordensziel/)).toHaveCount(0);
});

test("Testwoche: ein Versuch, Timer mit 4 s in Position, Korrektur, Auslassen, Cup erst komplett verdient (1.47 ohne 5RM)", async ({ page }) => {
  const st = fixture();
  const start = st.plan[0].start;
  const d = new Date(`${start}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 6);
  st.plan = [{ id: "t1", focusId: "test", label: "Testwoche", start, end: d.toISOString().slice(0, 10), load: "medium", travel: false }];
  await seed(page, st);
  await page.goto("./");
  await page.locator(".day-btn").filter({ hasText: "Studio" }).click();
  const balmung = page.locator(".collapse").filter({ hasText: "Balmung-Cup" }).first();
  // Ein Feld je Test; keine 5RM-Tests mehr (1.47)
  await expect(page.locator(".test-row").filter({ hasText: "Körpergewicht" }).locator("input")).toHaveCount(1);
  await expect(page.locator(".test-row").filter({ hasText: "5RM" })).toHaveCount(0);
  // Timer bei Burpees: Start → In Position, abbrechen geht
  const burp = page.locator(".test-row").filter({ hasText: "Burpees 1 Min" });
  await burp.getByRole("button", { name: "▶ Timer" }).click();
  await expect(burp.locator(".test-timer-num")).toContainText("In Position");
  await burp.getByRole("button", { name: "Abbrechen" }).click();
  const bw = page.locator(".test-row").filter({ hasText: "Körpergewicht" });
  await bw.locator("input").fill("80");
  await bw.getByRole("button", { name: "Speichern" }).click();
  // Ein Test reicht nicht für den Cup
  await expect(balmung.locator(".collapse-head")).not.toContainText("✓");
  // Korrektur: aufklappen, neuer Wert ersetzt den alten
  await page.getByRole("button", { name: "Körpergewicht erledigt, aufklappen" }).click({ timeout: 6000 });
  await bw.locator("input").fill("79");
  await bw.getByRole("button", { name: "Korrigieren" }).click();
  let s = await stored(page);
  expect(s.tests["t-bodyweight"].filter((r: { blockId: string }) => r.blockId === "t1").map((r: { value: number }) => r.value)).toEqual([79]);
  // Rest des Cups: Wert oder Auslassen, dann ist er verdient
  await burp.locator("input").fill("20");
  await burp.getByRole("button", { name: "Speichern" }).click();
  await page.locator(".test-row").filter({ hasText: "500 m Rudern" }).getByRole("button", { name: "Auslassen" }).click();
  s = await stored(page);
  expect(s.testSkips?.["t1:t-row500"]).toBe(true);
  await expect(page.locator(".collapse-head").filter({ hasText: "Balmung-Cup ✓" })).toHaveCount(1);
});

test("Testwoche: › zeigt die erste Woche des nächsten Ordens als Vorschau, ‹ führt zurück", async ({ page }) => {
  const st = fixture();
  const start = st.plan[0].start;
  const d = new Date(`${start}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 6);
  const end = d.toISOString().slice(0, 10);
  const n = new Date(`${start}T12:00:00Z`); n.setUTCDate(n.getUTCDate() + 7);
  const nEnd = new Date(n); nEnd.setUTCDate(nEnd.getUTCDate() + 27);
  st.plan = [{ id: "t1", focusId: "test", label: "Testwoche", start, end, load: "medium", travel: false },
    { id: "b2", focusId: "slayer", label: "", start: n.toISOString().slice(0, 10), end: nEnd.toISOString().slice(0, 10), load: "medium", travel: false }];
  await seed(page, st);
  await page.goto("./");
  await page.getByRole("button", { name: /Nächste Woche: Slayer/ }).click();
  await expect(page.locator(".hero-focus")).toContainText("Slayer");
  await expect(page.locator(".tag").filter({ hasText: "Vorschau" })).toHaveCount(1);
  await page.getByRole("button", { name: "Zurück zur Testwoche" }).first().click();
  await expect(page.locator(".hero-focus")).toContainText("Testwoche");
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
  await page.getByRole("button", { name: "Supersets bearbeiten" }).click();
  await expect(page.getByRole("button", { name: "Side Hyperextension lösen" })).toBeVisible();
});

test("Messpunkt „Nicht heute“ bleibt weg, auch nach Auf- und Zuklappen und Neuladen (1.62)", async ({ page }) => {
  await seed(page);
  await page.goto("./");
  await page.locator(".day-btn").filter({ hasText: "Unterkörper" }).click();
  const card = page.locator(".messpunkt").first();
  await expect(card).toBeVisible();
  const before = await page.locator(".messpunkt").count();
  await card.locator(".collapse-head").click();
  await card.getByRole("button", { name: "Nicht heute" }).click();
  await expect(page.locator(".messpunkt")).toHaveCount(before - 1);
  const st = await stored(page);
  expect(Object.keys(st.messLater ?? {}).length).toBe(1);
  await page.reload();
  await page.locator(".day-btn").filter({ hasText: "Unterkörper" }).click();
  await expect(page.locator(".messpunkt")).toHaveCount(before - 1);
});
