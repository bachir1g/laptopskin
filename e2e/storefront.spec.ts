import { test, expect, type Page } from "@playwright/test";

const LOCALES = ["ar", "fr", "en"] as const;

function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
  });
  return errors;
}

test.describe("storefront", () => {
  test("home renders in three languages with correct direction", async ({ page }) => {
    for (const locale of LOCALES) {
      await page.goto(`/${locale}`);
      await expect(page.locator("h1").first()).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
    }
  });

  test("no horizontal overflow at required viewports", async ({ page }) => {
    test.setTimeout(240_000);
    const widths = [320, 360, 390, 430, 768, 1024, 1366, 1440, 1920];
    const measure = async (label: string, w: number) => {
      await page.setViewportSize({ width: w, height: 820 });
      await page.waitForTimeout(120);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${label} overflow at ${w}px`).toBeLessThanOrEqual(1);
    };
    for (const url of ["/ar", "/fr/shop", "/fr/product/monolith", "/ar/finder", "/ar/checkout"]) {
      await page.goto(url);
      for (const w of widths) await measure(url, w);
    }
  });

  test("no console errors on key pages", async ({ page }) => {
    const errors = watchConsole(page);
    for (const url of ["/ar", "/fr", "/en/shop", "/ar/product/monolith", "/ar/finder", "/fr/custom", "/ar/checkout"]) {
      await page.goto(url);
      await page.waitForLoadState("networkidle");
    }
    expect(errors).toEqual([]);
  });

  test("search autocomplete returns a model", async ({ page }) => {
    await page.goto("/fr");
    const input = page.getByPlaceholder("Rechercher un modèle, un design…").first();
    await input.click();
    await input.fill("pavilion");
    const results = page.locator("#search-results [role='option']");
    await expect(results.first()).toBeVisible();
    await expect(results.first()).toContainText("Pavilion");
  });

  test("finder preselects model from URL", async ({ page }) => {
    await page.goto("/fr/finder?model=hp-pavilion-15-eg");
    await expect(page.locator("#finder-model option:checked")).toHaveText("Pavilion 15 (15-eg)");
    await expect(page.getByText("Modèle sélectionné")).toBeVisible();
    await expect(page.getByText("Provisoire").first()).toBeVisible();
  });

  test("cart to checkout creates a trackable order", async ({ page }) => {
    await page.goto("/fr/product/monolith");
    await page.getByRole("button", { name: "Ajouter au panier" }).first().click();
    await expect(page.getByText("Ajouté au panier").first()).toBeVisible();
    await page.getByRole("link", { name: "Passer commande" }).first().click();
    await page.waitForURL(/\/fr\/checkout/);

    await page.locator("#co-name").fill("Client Playwright");
    await page.locator("#co-phone").fill("0551234567");
    await page.locator("#co-wilaya").selectOption("16");
    await page.locator("#co-commune").fill("Alger Centre");
    await page.locator("#co-address").fill("12 rue Didouche Mourad");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Confirmer la commande" }).click();

    await page.waitForURL(/\/fr\/order\/LM-/, { timeout: 30_000 });
    await expect(page.getByRole("heading", { name: "Commande reçue" })).toBeVisible();
    const ref = page.url().match(/order\/(LM-[A-Z0-9-]+)/)?.[1];
    expect(ref).toBeTruthy();

    await page.goto(`/fr/track?ref=${ref}`);
    await page.locator("#tr-phone").fill("0551234567");
    await page.getByRole("button", { name: "Suivre ma commande" }).click();
    await expect(page.getByText(ref!).first()).toBeVisible();
    await expect(page.getByText("Commande reçue").first()).toBeVisible();
  });

  test("custom editor uploads artwork, validates print spec and adds to cart", async ({ page }) => {
    await page.goto("/fr/custom");
    await page.locator('input[type="file"]').first().setInputFiles("e2e/fixtures/artwork.png");
    await expect(page.getByText("Fichier conforme")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("4302 × 2811 px").first()).toBeVisible();
    await page.getByPlaceholder("Votre texte").fill("PLAYWRIGHT");
    await page.getByRole("button", { name: "Texte personnalisé" }).click();
    await page.getByRole("button", { name: "Ajouter au panier" }).click();
    await expect(page.getByText("Ajouté au panier").first()).toBeVisible();
  });

  test("order page denies access without token", async ({ page }) => {
    await page.goto("/fr/order/LM-000000-XXXX");
    await expect(page.getByText("Page introuvable").first()).toBeVisible();
  });
});
