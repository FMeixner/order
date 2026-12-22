import { expect, test } from "@playwright/test";
import { fixture, seed, stored } from "./fixture";

test("Weitsprung läuft als erster Satz der Sprünge mit und wird gespeichert (1.97)", async ({ page }) => {
  const f = fixture("knight");
  await seed(page, f);
  await page.goto("./");
  const n = await page.locator(".day-btn").count();
  for (let i = 0; i < n; i++) {
    await page.locator(".day-btn").nth(i).click();
    if (await page.locator(".ex-row").filter({ hasText: "Broad Jump" }).count() || await page.locator(".ex-row").filter({ hasText: "Squat Jump" }).count()) break;
  }
  const card = page.locator(".messpunkt").filter({ hasText: "Standweitsprung" });
  await expect(card).toHaveCount(1);
  await card.locator(".collapse-head").click();
  await expect(card.getByText(/Ersetzt den ersten Satz von (Broad|Squat) Jump/)).toBeVisible();
  await page.screenshot({ path: "test-results/messkin.png" });
  await card.getByRole("textbox").fill("221");
  await card.getByRole("button", { name: "Speichern" }).click();
  expect((await stored(page)).checkpoints?.["t-broad"]?.[0]?.value).toBe(221);
});
