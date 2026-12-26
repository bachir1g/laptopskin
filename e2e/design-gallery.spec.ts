import { test, expect } from "@playwright/test";
import path from "node:path";
import { ensureFixtureDesign } from "./fixtures/catalogue";

const FIXTURE = path.join(__dirname, "fixtures", "artwork.png");

/**
 * End-to-end life of a gallery image: upload → storefront → delete.
 * The test removes everything it creates, so the fixture catalogue is left
 * exactly as it found it.
 */
test.describe("design gallery", () => {
  test.beforeAll(() => {
    ensureFixtureDesign();
  });
  test("upload, preview in store, then remove", async ({ page }) => {
    await page.goto("/admin/login");
    await page.locator('input[name="username"]').fill("admin");
    await page.locator('input[name="password"]').fill("admin1234");
    await page.getByRole("button", { name: "Se connecter" }).click();
    await page.waitForURL("**/admin");

    await page.goto("/admin/designs");
    const manage = page.getByRole("link", { name: "Gérer" }).first();
    await expect(manage).toBeVisible();
    const editorUrl = await manage.getAttribute("href");
    expect(editorUrl).toMatch(/^\/admin\/designs\/\d+$/);

    // ---------------------------------------------------------- upload
    await page.goto(editorUrl!);
    await expect(page.getByRole("heading", { name: /Galerie/ })).toBeVisible();
    const slug = await page.getByRole("link", { name: "Voir en boutique" }).getAttribute("href");

    await page.locator('select[name="kind"]').first().selectOption("artwork");
    await page.locator('select[name="angle"]').first().selectOption("flat");
    await page.locator('input[name="files"]').setInputFiles(FIXTURE);
    await page.getByRole("button", { name: "Ajouter à la galerie" }).click();

    await page.waitForURL(/saved=1/);
    await expect(page.getByText(/1 image en galerie|2 images en galerie/).first()).toBeVisible();
    const uploadedThumb = page.locator('img[src*="designs/"]').first();
    await expect(uploadedThumb).toBeVisible();

    // ---------------------------------------------------------- storefront
    expect(slug).toMatch(/^\/fr\/product\/[a-z0-9-]+$/);
    const store = await page.context().newPage();
    const response = await store.goto(slug!);
    expect(response?.status()).toBeLessThan(400);
    const storeShot = store.locator('img[src*="designs/"]').first();
    await expect(storeShot).toBeVisible();
    await store.close();

    // ---------------------------------------------------------- cleanup
    await page.goto(editorUrl!);
    const deleteBtn = page.getByRole("button", { name: "Supprimer" }).first();
    await expect(deleteBtn).toBeVisible();
    await deleteBtn.click();

    await page.waitForURL(/deleted_image=\d+/);
    await expect(page.getByText("Aucune image pour l'instant")).toBeVisible();
    await expect(page.locator('img[src*="designs/"]')).toHaveCount(0);
  });

  test("empty gallery keeps the vector preview on the product page", async ({ page }) => {
    await page.goto("/admin/login");
    await page.locator('input[name="username"]').fill("admin");
    await page.locator('input[name="password"]').fill("admin1234");
    await page.getByRole("button", { name: "Se connecter" }).click();
    await page.waitForURL("**/admin");

    await page.goto("/admin/designs");
    const manage = page.getByRole("link", { name: "Gérer" }).first();
    await expect(manage).toBeVisible();
    const editorUrl = await manage.getAttribute("href");
    await page.goto(editorUrl!);
    const slug = await page.getByRole("link", { name: "Voir en boutique" }).getAttribute("href");

    await page.goto(slug!);
    await expect(page.locator('img[src*="designs/"]')).toHaveCount(0);
    // The procedural mockup is an inline <svg>, so the page still renders art.
    await expect(page.locator("main svg").first()).toBeVisible();
  });
});
