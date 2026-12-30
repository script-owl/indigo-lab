import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/Démonstration simulée/)).toBeVisible();
});

test("switch language, transfer, reset and remember English", async ({
  page,
}) => {
  const button = (name) => page.getByRole("button", { name });
  await page.getByLabel("Quantité").fill("12");
  await button("Créer sur A").click();
  await expect(page.getByText(/Création sur A/)).toBeVisible();
  await button("English").click();
  await expect(page.getByText(/Minted to A/)).toBeVisible();
  await page.getByLabel("Amount").fill("5");
  await button("Transfer from A to B").click();
  await expect(
    page.getByText(/Account A/).filter({ hasText: /7$/ }),
  ).toBeVisible();
  await expect(
    page.getByText(/Account B/).filter({ hasText: /5$/ }),
  ).toBeVisible();
  await button("Reset").click();
  await expect(page.getByRole("status")).toHaveText("Session reset.");
  await expect(page.getByRole("heading", { level: 3 })).toHaveText(/0\s*CINDT/);
  await page.reload();
  await expect(page.getByText(/Simulated demo/)).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("reject invalid amounts and insufficient funds", async ({ page }) => {
  await page.getByLabel("Quantité").fill("-1");
  await page.getByRole("button", { name: "Créer sur A" }).click();
  await expect(page.getByRole("status")).toContainText("entier positif");
  await page.getByLabel("Quantité").fill("1");
  await page.getByRole("button", { name: "Transférer de A vers B" }).click();
  await expect(page.getByRole("status")).toContainText("insuffisant");
  await expect(
    page.getByText("Aucune opération pour le moment."),
  ).toBeVisible();
});
