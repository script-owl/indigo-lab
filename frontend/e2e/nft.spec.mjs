import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("direct gallery link loads every artwork and its metadata", async ({
  page,
}, info) => {
  const manifest = JSON.parse(
    await readFile(new URL("../app/collection.json", import.meta.url), "utf8"),
  );
  await page.goto("/nft/");
  await expect(page.locator("[data-testid^=nft-]")).toHaveCount(
    manifest.length,
  );
  for (const entry of manifest) {
    const card = page.getByTestId("nft-" + entry.id);
    await expect(card).toContainText(entry.name);
    const img = card.locator("img");
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((node) => node.naturalWidth))
      .toBe(600);
    const response = await page.request.get(
      "/collection/" + entry.id + ".json",
    );
    const metadata = await response.json();
    expect(metadata.name).toBe(entry.name);
    expect(new URL(metadata.image, response.url()).pathname).toBe(entry.image);
  }
  await page.screenshot({
    path: info.outputPath("gallery.png"),
    fullPage: true,
  });
});

test("gallery keeps ownership and token balances across tabs", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Quantité").fill("7");
  await page.getByRole("button", { name: "Créer sur A" }).click();
  await page.getByRole("link", { name: "Galerie NFT" }).click();
  const first = page.getByTestId("nft-1");
  await expect(first).toHaveAttribute("data-owner", "A");
  await expect
    .poll(() => first.locator("img").evaluate((img) => img.naturalWidth))
    .toBeGreaterThan(0);
  await first.click();
  await page.getByRole("button", { name: "Transférer vers B" }).click();
  await expect(first).toHaveAttribute("data-owner", "B");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "English" }).click();
  await page.getByRole("link", { name: "Token ERC-20" }).click();
  await expect(page.getByRole("heading", { level: 3 })).toHaveText(/7\s*CINDT/);
  await page.getByRole("link", { name: "NFT gallery" }).click();
  await expect(first).toHaveAttribute("data-owner", "B");
  await page.getByRole("button", { name: /^Account B/ }).click();
  await expect(page.locator("[data-testid^=nft-]")).toHaveCount(1);
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(first).toHaveAttribute("data-owner", "A");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
