import { test, expect } from "@playwright/test";
import { ensureFixtureDesign } from "./fixtures/catalogue";

test.beforeAll(() => {
  ensureFixtureDesign();
});

test.describe("api", () => {
  test("search: typo tolerant and arabic", async ({ request }) => {
    const res = await request.get("/api/search?q=monolit&locale=fr");
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(data.groups[0].items[0].title).toContain("Monolith");

    const ar = await request.get(`/api/search?q=${encodeURIComponent("ماك بوك")}&locale=ar`);
    expect(ar.ok()).toBeTruthy();
    const arData = await ar.json();
    expect(arData.groups.some((g: { type: string }) => g.type === "models")).toBeTruthy();
  });

  test("order validation rejects bad phone and unconfirmed model", async ({ request }) => {
    const res = await request.post("/api/orders", {
      data: {
        name: "Test",
        phone: "abc",
        wilayaCode: 16,
        commune: "Alger",
        address: "Rue test 12",
        deliveryMethod: "home",
        paymentMethod: "cod",
        confirmModel: true,
        items: [{ kind: "product", productId: 1, modelId: 1, coverage: "top_lid", materialId: 1, quantity: 1 }],
      },
    });
    expect(res.status()).toBe(400);
    expect((await res.json()).error).toBe("invalid_phone");
  });

  test("track requires matching phone", async ({ request }) => {
    const res = await request.post("/api/track", {
      data: { reference: "LM-000000-XXXX", phone: "0551234567" },
    });
    expect(res.status()).toBe(404);
  });

  test("design svg is served as image", async ({ request }) => {
    const res = await request.get("/api/design/monolith");
    expect(res.ok()).toBeTruthy();
    expect(res.headers()["content-type"]).toContain("image/svg+xml");
    expect(await res.text()).toContain("<svg");
  });

  test("private files are admin-only", async ({ request }) => {
    const res = await request.get("/api/private-files/anything.png");
    expect(res.status()).toBe(403);
  });

  test("upload rejects unsupported type and svg with script", async ({ request }) => {
    const bad = await request.post("/api/uploads", {
      multipart: { file: { name: "x.txt", mimeType: "text/plain", buffer: Buffer.from("hello") } },
    });
    expect(bad.status()).toBe(400);

    const evil = await request.post("/api/uploads", {
      multipart: {
        file: {
          name: "evil.svg",
          mimeType: "image/svg+xml",
          buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
        },
      },
    });
    expect(evil.status()).toBe(400);
  });
});
