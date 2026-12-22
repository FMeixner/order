import { expect, test, type Page } from "@playwright/test";
import type { AppState, PlanBlock } from "../src/types";
import { fixture, seed, stored } from "./fixture";

const blk = (id: string, focusId: string, start: string, end: string): PlanBlock => ({ id, focusId, label: "", start, end, load: "medium", travel: false });
const KEY = "previous:2026-12-20:next:2026-12-21";

function transitionFixture(): AppState {
  const s = fixture("slayer");
  return {
    ...s,
    schedule: { Mo: "g", Di: "g", Do: "g", Fr: "g" },
    roleOrder: {},
    sessions: [],
    plan: [
      blk("previous", "slayer", "2026-11-30", "2026-12-20"),
      blk("next", "kensei", "2026-12-21", "2027-01-17"),
      blk("later", "knight", "2027-01-18", "2027-02-14"),
    ],
  };
}

async function openAt(page: Page, date: string, state: AppState) {
  await page.clock.install({ time: new Date(`${date}T12:00:00Z`) });
  await seed(page, state);
  await page.goto("./");
}

async function openWeek(page: Page) {
  await page.getByRole("button", { name: "Setup" }).click();
  await page.getByRole("button", { name: /Deine Woche/ }).click();
}

const block = (s: AppState, id: string) => s.plan.find((b) => b.id === id);

test("Setup: nächste Phase snapshotet die Woche, Rollen und Schwerpunkt bleiben an ihrem eigenen Ort", async ({ page }) => {
  await openAt(page, "2026-12-19", transitionFixture());
  await openWeek(page);
  await page.getByRole("radio", { name: /Kensei/ }).click();
  await page.getByLabel("Ort am Mo").selectOption("h");
  await expect.poll(async () => block(await stored(page), "next")?.schedule?.Mo).toBe("h");

  let s = await stored(page);
  expect(s.schedule.Mo).toBe("g");
  expect(block(s, "previous")?.schedule).toBeUndefined();
  expect(block(s, "next")?.schedule).toMatchObject({ Mo: "h", Di: "g", Do: "g", Fr: "g" });

  // Ein zusätzlicher Tag nur in der Vorplanung darf die globale Schwerpunkt-Logik nicht still umstellen.
  // Seit 1.88 führt das Band: erst fünf Tage wählen, dann ist ein weiterer Ort frei.
  await expect(page.getByLabel("Ort am Sa").locator("option[value=h]")).toBeDisabled();
  await page.getByRole("radio", { name: "5 Tage" }).click();
  await page.getByLabel("Ort am Sa").selectOption("h");
  await expect.poll(async () => block(await stored(page), "next")?.schedule?.Sa).toBe("h");
  const saSharpen = page.getByLabel("Ort am Sa").locator("xpath=..").getByRole("button", { name: "Schwerpunkt", exact: true });
  await expect(saSharpen).toHaveAttribute("aria-pressed", "true");
  await saSharpen.click();
  await expect.poll(async () => (await stored(page)).sharpenDays?.includes("Sa")).toBe(false);
  expect((await stored(page)).schedule.Sa).toBeUndefined();

  const role = page.getByLabel("Einheit am Mo");
  const current = await role.inputValue();
  const values = await role.locator("option").evaluateAll((options) => options.map((o) => (o as HTMLOptionElement).value));
  const other = values.find((value) => value !== current)!;
  await role.selectOption(other);
  await expect.poll(async () => (await stored(page)).roleOrder.next?.[0]).toBe(other);
  s = await stored(page);
  expect(s.roleOrder.previous).toBeUndefined();
  expect(block(s, "next")?.schedule?.Mo).toBe("h");
  expect(s.schedule.Mo).toBe("g");

  // Schwerpunkt-Tage sind weiterhin genau ein globaler Speicher.
  await page.getByRole("button", { name: "Schwerpunkt", exact: true }).first().click();
  await expect.poll(async () => (await stored(page)).sharpenDays?.includes("Mo")).toBe(false);
  expect((await stored(page)).schedule.Mo).toBe("g");

  await page.getByRole("button", { name: "Wie allgemeiner Wochenplan" }).click();
  await expect.poll(async () => block(await stored(page), "next")?.schedule).toBeUndefined();
  await expect(page.getByLabel("Ort am Mo")).toHaveValue("g");
  expect((await stored(page)).roleOrder.next?.[0]).toBe(other);
});

test("Setup: ein bereits phaseneigener Wochenplan wird angezeigt und nicht mehr global überschrieben", async ({ page }) => {
  const s = transitionFixture();
  s.plan = s.plan.map((b) => b.id === "previous" ? { ...b, schedule: { ...s.schedule, Mo: "h" } } : b);
  await openAt(page, "2026-12-19", s);
  await openWeek(page);
  await expect(page.getByLabel("Ort am Mo")).toHaveValue("h");
  await page.getByLabel("Ort am Di").selectOption("h");
  await expect.poll(async () => block(await stored(page), "previous")?.schedule?.Di).toBe("h");
  expect((await stored(page)).schedule.Di).toBe("g");
  await page.getByRole("button", { name: "Wie allgemeiner Wochenplan" }).click();
  await expect.poll(async () => block(await stored(page), "previous")?.schedule).toBeUndefined();
  await expect(page.getByLabel("Ort am Di")).toHaveValue("g");
});

test("Ordensdialog: Schließen entscheidet nichts, erneutes Öffnen und planmäßiger Start überleben das Neuladen", async ({ page }) => {
  await openAt(page, "2026-12-21", transitionFixture());
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const box = await dialog.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(390);

  // Warten, bis die ohnehin vorhandenen Freeze-Effekte geschrieben sind; danach darf Start nichts mehr am Plan ändern.
  await expect.poll(async () => !!block(await stored(page), "next")?.frozen).toBe(true);
  await page.waitForTimeout(100); // übrige einmalige Plan-Effekte setzen, damit der Vergleich nur die Entscheidung misst
  const before = await stored(page);
  await page.getByRole("button", { name: "Schließen" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Ordenswechsel offen" })).toBeVisible();
  expect((await stored(page)).transitionDecisions ?? {}).toEqual({});
  expect((await stored(page)).plan).toEqual(before.plan);

  await page.getByRole("button", { name: "Entscheidung öffnen" }).click();
  await expect(dialog).toBeVisible();
  await page.getByRole("button", { name: "Kensei planmäßig starten" }).click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(async () => (await stored(page)).transitionDecisions?.[KEY]).toBe("start");
  const after = await stored(page);
  expect(after.plan).toEqual(before.plan);
  expect(after.sessions).toEqual(before.sessions);
  await page.reload();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Ordenswechsel offen" })).toHaveCount(0);
});

test("Ordensdialog: eine Woche Verlängerung rückt Folgephasen, Frühbuchungen bleiben unverändert erhalten", async ({ page }) => {
  const s = transitionFixture();
  s.sessions = [{
    id: "early", date: "2026-12-19", blockId: "next", focusId: "kensei", week: 1, role: "druecken", profileId: "g",
    entries: {}, drills: {}, done: true,
  }];
  await openAt(page, "2026-12-21", s);
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("bereits 1 Einheit erledigt");
  await expect.poll(async () => !!block(await stored(page), "next")?.frozen).toBe(true);
  const before = await stored(page);
  await page.getByRole("button", { name: "Slayer um eine Woche verlängern" }).click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(async () => (await stored(page)).transitionDecisions?.[KEY]).toBe("extend");
  const after = await stored(page);
  expect(block(after, "previous")?.end).toBe("2026-12-27");
  expect(block(after, "next")).toMatchObject({ start: "2026-12-28", end: "2027-01-24" });
  expect(block(after, "later")).toMatchObject({ start: "2027-01-25", end: "2027-02-21" });
  expect(after.sessions).toEqual(before.sessions);
  expect(after.sessions[0].date).toBe("2026-12-19");
  await page.reload();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("Der frühe bearbeitbare Blick bucht weiter auf das tatsächliche Datum", async ({ page }) => {
  const s = transitionFixture();
  const roles = ["kraft_a", "arme_kurz", "home_hypertrophie", "kraft_contrast"];
  const dates = ["2026-12-14", "2026-12-15", "2026-12-17", "2026-12-18"];
  s.sessions = roles.map((role, i) => ({
    id: `done-${role}`, date: dates[i], blockId: "previous", focusId: "slayer", week: 3, role, profileId: "g",
    entries: {}, drills: {}, done: true,
  }));
  await openAt(page, "2026-12-19", s);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".hero-focus")).toContainText("Kensei");
  await page.locator(".day-btn").first().click();
  await page.locator(".ex-row").first().click();
  await page.getByRole("button", { name: "Satz 1" }).first().click();
  await page.getByRole("button", { name: "Einheit abschließen" }).click();
  await expect.poll(async () => (await stored(page)).sessions.some((x) => x.blockId === "next" && x.done)).toBe(true);
  const early = (await stored(page)).sessions.find((x) => x.blockId === "next" && x.done)!;
  expect(early.date).toBe("2026-12-19");
  expect(early.week).toBe(1);
});
