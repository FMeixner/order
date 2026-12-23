/* Belastungstests (2.1.1): beschädigte Daten, voller Speicher, zwei Fenster, Zurück-Taste, ohne Netz, schmale Schirme, Eingaben */
import { expect, test, type Page } from "@playwright/test";
import { fixture, seed, stored } from "./fixture";

const f = fixture("kensei");
const put = async (page: Page, raw: string) => { await page.evaluate((r) => localStorage.setItem("order:v1", r), raw); await page.reload(); };
const tab = (page: Page, l: string) => page.locator(".tabbar button", { hasText: l }).click();

test("beschädigte Daten legen die App nicht lahm", async ({ page }) => {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push(e.message));
  await page.goto("./");
  const cases: Record<string, unknown> = {
    "Einheit ohne entries": { ...f, sessions: [{ id: "b1:1:druecken", date: f.plan[0].start, blockId: "b1", focusId: "kensei", week: 1, role: "druecken", profileId: "g", done: true }, null] },
    "Ort ohne Angaben": { ...f, equipment: f.equipment.map((e) => ({ id: e.id, name: e.name })) },
    "Listen fehlen": { ...f, sessions: {}, schedule: undefined },
    "Orden gibt es nicht": { ...f, plan: [{ ...f.plan[0], focusId: "gibtsnicht" }] },
  };
  for (const [name, st] of Object.entries(cases)) {
    await put(page, JSON.stringify(st));
    for (const l of ["Jahr", "Stand", "Almanach", "Heute"]) { await tab(page, l); await expect(page.getByText("Hier ist etwas schiefgegangen"), `${name}: ${l}`).toHaveCount(0); }
  }
  expect(errs).toEqual([]);
});

test("Unlesbarer Stand: beiseitegelegt, nie überschrieben, aus der Kopie wiederherstellbar", async ({ page }) => {
  await seed(page, f);
  await page.goto("./");
  await page.locator(".day-btn").nth(1).click();
  await page.getByRole("button", { name: "Einheit abschließen" }).click();
  await page.waitForTimeout(400);
  const good = await stored(page);
  expect(good.sessions.filter((s) => s.done)).toHaveLength(1);
  const broken = JSON.stringify(good).slice(0, 900);
  await put(page, broken);
  await expect(page.getByText("Deine Daten ließen sich nicht lesen")).toBeVisible();
  await page.getByRole("textbox").first().fill("Neu"); // würde früher den alten Stand überschreiben
  expect(await page.evaluate(() => localStorage.getItem("order:v1:defekt"))).toBe(broken);
  await page.getByRole("button", { name: "Kopie wiederherstellen" }).click();
  await expect(page.locator(".day-btn").first()).toBeVisible();
  expect((await stored(page)).sessions.filter((s) => s.done)).toHaveLength(1);
});

test("Kaputte Sicherungsdatei: Meldung, eigener Stand bleibt", async ({ page }) => {
  await seed(page, f);
  await page.goto("./");
  await page.getByLabel("Setup").click();
  await page.locator("main .collapse-head", { hasText: "Sichern und Wiederherstellen" }).click();
  for (const text of ["kein JSON", "[]", "5", '{"fremd":1}']) {
    await page.locator('input[type="file"]').first().setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from(text) });
    await expect(page.getByText("Die Datei konnte nicht gelesen werden.")).toBeAttached();
  }
  expect((await stored(page)).plan[0].focusId).toBe("kensei");
});

test("Voller Speicher wird gemeldet", async ({ page }) => {
  await seed(page, f);
  await page.goto("./");
  await expect(page.locator(".day-btn").first()).toBeVisible();
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("voll", "QuotaExceededError"); }; });
  await page.getByLabel("Setup").click();
  await page.locator("main input").first().fill("Neu");
  await expect(page.getByText("Änderungen werden gerade nicht gespeichert")).toBeVisible();
});

test("Zwei Fenster: Änderungen aus dem anderen bleiben erhalten", async ({ context }) => {
  const a = await context.newPage(); await seed(a, f); await a.goto("./");
  const b = await context.newPage(); await b.goto("./");
  for (const [p, i, v] of [[a, 0, "ALPHA"], [b, 0, "ALPHA"]] as const) { await p.getByLabel("Setup").click(); if (p === a) await p.locator("main input").nth(i).fill(v); }
  await expect(b.locator("main input").first()).toHaveValue("ALPHA");
  await b.locator(".tabbar button", { hasText: "Heute" }).click();
  await b.locator(".day-btn").nth(1).click();
  await b.getByRole("button", { name: "Einheit abschließen" }).click();
  await b.waitForTimeout(300);
  const st = await stored(b);
  expect(st.user.name).toBe("ALPHA");
  expect(st.sessions.filter((s) => s.done)).toHaveLength(1);
});

test("Zurück schließt Fenster und führt zu Heute, Escape schließt das Fenster", async ({ page }) => {
  await seed(page, f);
  await page.goto("./");
  await tab(page, "Jahr"); await tab(page, "Stand");
  await page.getByLabel("Anleitung").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".tabbar button.on")).toHaveText("Stand");
  await page.goBack();
  await expect(page.locator(".tabbar button.on")).toHaveText("Heute");
  for (let i = 0; i < 3; i++) {
    await page.getByLabel("Anleitung").click(); await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape"); await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await tab(page, "Jahr"); await page.getByLabel("Anleitung").click(); await page.getByLabel("Schließen").click();
  await expect(page.locator(".tabbar button.on")).toHaveText("Jahr");
  await page.goBack();
  await expect(page.locator(".tabbar button.on")).toHaveText("Heute");
});

test("Ohne Netz und bei hängendem Netz startet die App vollständig", async ({ page, context }) => {
  await seed(page, f);
  await page.goto("./");
  await page.evaluate(async () => { await navigator.serviceWorker.register("./sw.js"); await navigator.serviceWorker.ready; });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  for (const l of ["Jahr", "Stand", "Almanach", "Heute"]) { await tab(page, l); await expect(page.getByText("Hier ist etwas schiefgegangen")).toHaveCount(0); await expect(page.getByText("Lädt …")).toHaveCount(0); }
  await page.getByLabel("Anleitung").click();
  await expect(page.getByRole("dialog").getByRole("searchbox").or(page.getByRole("dialog").locator("input")).first()).toBeVisible();
});

test("Setup passt auf 320 px, alle Reiter auch quer", async ({ page }) => {
  await seed(page, f);
  for (const [width, height] of [[320, 640], [360, 740], [780, 360]]) {
    await page.setViewportSize({ width, height });
    await page.goto("./");
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    for (const l of ["Jahr", "Stand", "Almanach", "Heute"]) { await tab(page, l); await page.waitForTimeout(100); expect(await wide(), `${l} ${width}`).toBeLessThanOrEqual(0); }
    await page.getByLabel("Setup").click();
    for (let i = 0; i < 40; i++) { const c = page.locator('main .collapse-head[aria-expanded="false"]').first(); if (!(await c.count())) break; await c.click(); }
    expect(await wide(), `Setup ${width}`).toBeLessThanOrEqual(0);
  }
});

test("Zahlenfelder: Komma geht, Minus und Buchstaben nicht", async ({ page }) => {
  await seed(page, f);
  await page.goto("./");
  let n = 0;
  for (let d = 0; d < await page.locator(".day-btn").count() && n < 2; d++) {
    await page.locator(".day-btn").nth(d).click();
    for (const row of await page.locator("main .ex-row").all()) {
      await row.click({ timeout: 2000 }).catch(() => undefined);
      const w = page.getByLabel("Gewicht", { exact: true }).first();
      if (!(await w.count())) continue;
      await w.click(); await w.pressSequentially("-x12,5"); expect(await w.inputValue()).toBe("12,5");
      await w.press("Tab"); n++; break;
    }
  }
  expect(n).toBeGreaterThan(0);
  const all = (await stored(page)).sessions.flatMap((s) => Object.values(s.entries)).flatMap((e) => e.sets).map((s) => s.weight).filter((x) => x != null);
  expect(all.length).toBeGreaterThan(0);
  expect(all.every((x) => x! > 5 && x! < 20)).toBe(true);
});
