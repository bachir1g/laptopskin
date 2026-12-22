// Captures documentation screenshots from the running dev server.
import { chromium } from "@playwright/test";
import fs from "node:fs";

const base = "http://localhost:3000";
const out = "docs/screenshots";
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await ctx.newPage();

async function shot(name, url, wait = "networkidle") {
  await page.goto(base + url, { waitUntil: wait });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/${name}.png` });
  console.log("captured", name);
}

await shot("home-fr", "/fr");
await shot("home-ar", "/ar");
await shot("shop-fr", "/fr/shop");
await shot("product-fr", "/fr/product/aurora-fold");
await shot("finder-ar", "/ar/finder?model=hp-pavilion-15-eg");
await shot("custom-fr", "/fr/custom");
await shot("brands-fr", "/fr/brands");

// checkout with one item in the cart
await page.goto(`${base}/fr/product/monolith`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: "Ajouter au panier" }).first().click();
await page.waitForTimeout(500);
await page.goto(`${base}/fr/checkout`, { waitUntil: "networkidle" });
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/checkout-fr.png` });

// mobile
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const mp = await mctx.newPage();
await mp.goto(`${base}/ar`, { waitUntil: "networkidle" });
await mp.waitForTimeout(400);
await mp.screenshot({ path: `${out}/home-mobile-ar.png` });
await mp.goto(`${base}/fr/shop`, { waitUntil: "networkidle" });
await mp.screenshot({ path: `${out}/shop-mobile-fr.png` });
console.log("captured mobile");

// admin
await page.goto(`${base}/admin/login`, { waitUntil: "networkidle" });
await page.fill('input[name="username"]', "admin");
await page.fill('input[name="password"]', "admin1234");
await page.click('button[type="submit"]');
await page.waitForURL("**/admin");
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/admin-dashboard.png` });
await page.goto(`${base}/admin/orders`, { waitUntil: "networkidle" });
await page.screenshot({ path: `${out}/admin-orders.png` });
await page.goto(`${base}/admin/catalog`, { waitUntil: "networkidle" });
await page.screenshot({ path: `${out}/admin-catalog.png` });
console.log("captured admin");

await browser.close();
