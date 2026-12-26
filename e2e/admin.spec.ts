import { test, expect } from "@playwright/test";

test.describe("admin", () => {
  test("rejects wrong credentials", async ({ page }) => {
    await page.goto("/admin/login");
    await page.locator('input[name="username"]').fill("admin");
    await page.locator('input[name="password"]').fill("wrong-password");
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page.getByText("Identifiant ou mot de passe incorrect.")).toBeVisible();
  });

  test("login and browse every admin module", async ({ page }) => {
    await page.goto("/admin/login");
    await page.locator('input[name="username"]').fill("admin");
    await page.locator('input[name="password"]').fill("admin1234");
    await page.getByRole("button", { name: "Se connecter" }).click();
    await page.waitForURL("**/admin");
    await expect(page.getByRole("heading", { name: "Tableau de bord" })).toBeVisible();

    const paths = [
      "/admin/processing",
      "/admin/orders",
      "/admin/production",
      "/admin/payments",
      "/admin/catalog",
      "/admin/designs",
      "/admin/materials",
      "/admin/shipping",
      "/admin/customers",
      "/admin/requests",
      "/admin/reviews",
      "/admin/reports",
      "/admin/settings",
      "/admin/audit",
    ];
    for (const p of paths) {
      const response = await page.goto(p);
      expect(response?.status(), p).toBeLessThan(400);
      await expect(page.locator("h1"), p).toBeVisible();
    }
  });

  test("order detail shows print specs and actions", async ({ page }) => {
    await page.goto("/admin/login");
    await page.locator('input[name="username"]').fill("admin");
    await page.locator('input[name="password"]').fill("admin1234");
    await page.getByRole("button", { name: "Se connecter" }).click();
    await page.waitForURL("**/admin");
    await page.goto("/admin/orders");
    const firstOrder = page.locator("tbody a").first();
    await firstOrder.click();
    await expect(page.getByText("Mettre à jour le statut")).toBeVisible();
    await expect(page.getByText("Gabarit", { exact: false }).first()).toBeVisible();
  });
});
