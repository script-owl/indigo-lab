import { test, expect } from "@playwright/test";

test("developer mode records outcomes and replays without new operations", async ({
  page,
}, info) => {
  const requests = [];
  page.on("request", (r) => {
    if (r.url().includes(":8546")) requests.push(r.url());
  });
  await page.goto("/");
  const button = (name) => page.getByRole("button", { name, exact: true });
  await button("Mode développeur").click();
  await page.getByLabel("Quantité").fill("12");
  await button("Créer sur A").click();
  const panel = page.getByRole("complementary");
  await expect(panel).toContainText("Calcul en mémoire");
  await button("État").click();
  await expect(panel.locator(".changed")).toHaveCount(2);
  await page.screenshot({
    path: info.outputPath("inspector.png"),
    fullPage: true,
  });
  await button("Rejouer").click();
  await button("Suivant").click();
  await button("Direct").click();
  await expect(panel.locator("option")).toHaveCount(1);
  await button("Événements").click();
  await expect(panel).toContainText("Exemple théorique");
  await button("Code").click();
  await expect(panel).toContainText("_mint(msg.sender");
  await page.getByLabel("Quantité").fill("20");
  await button("Transférer de A vers B").click();
  await expect(panel).toContainText("insuffisant");
  await page.getByRole("link", { name: "Galerie NFT" }).click();
  await expect(panel).toHaveAccessibleName("Inspecteur NFT");
  await expect(panel.locator("option")).toHaveCount(0);
  await expect(panel).not.toContainText("insuffisant");
  await page.getByTestId("nft-1").click();
  await button("Transférer vers B").click();
  await expect(panel.locator("option")).toHaveCount(1);
  await expect(panel.locator(".nft-summary")).toContainText("Iris Orbit");
  await expect(panel.locator(".arrived")).toHaveText("Compte B");
  await expect(panel.locator(".trace-meta")).toContainText("ms");
  await button("Événements").click();
  await expect(panel).toContainText("Transfer(A, B, 1)");
  await button("État").click();
  await expect(panel.locator("tr").last()).toContainText("#1AB");
  await page.getByTestId("nft-1").click();
  await button("Transférer vers A").click();
  await expect(panel.locator(".arrived")).toHaveText("Compte A");
  await expect(panel.locator("option")).toHaveCount(2);
  await button("Rejouer").click();
  await expect(panel.locator(".arrived")).toHaveCount(0);
  await button("Direct").click();
  await expect(page.getByTestId("nft-1")).toHaveAttribute("data-owner", "A");
  await panel.getByRole("combobox").selectOption({ index: 1 });
  await expect(panel.locator(".arrived")).toHaveText("Compte B");
  await page.getByRole("link", { name: "Jeton ERC-20" }).click();
  await expect(panel.locator("option")).toHaveCount(2);
  await expect(panel).toContainText("insuffisant");
  await page.getByRole("link", { name: "Galerie NFT" }).click();
  await expect(panel.locator(".arrived")).toHaveText("Compte A");
  await button("English").click();
  await expect(panel).toHaveAccessibleName("NFT inspector");
  await expect(panel).toContainText("Browser simulation");
  await page.getByRole("link", { name: "Architecture" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Architecture",
  );
  expect(requests).toEqual([]);
});
