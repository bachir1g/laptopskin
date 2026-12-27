import type { Db } from "./db";
import { BRANDS, type CoverageKey } from "./seed-data/catalog";
import { SOUTHERN_WILAYAS, WILAYAS } from "./seed-data/wilayas";
import { hashPassword } from "./password";
import { cutPathSvg } from "./print";

export const SEED_VERSION = 12;

export const COVERAGES: { key: CoverageKey; delta: number }[] = [
  { key: "top_lid", delta: 0 },
  { key: "palm_rest", delta: 500 },
  { key: "trackpad", delta: 250 },
  { key: "keyboard_deck", delta: 600 },
  { key: "bottom_cover", delta: 500 },
  { key: "full", delta: 1400 },
];

async function insertSettings(db: Db) {
  const settings: Record<string, string> = {
    store_name: "Lamsa",
    default_locale: "ar",
    support_email: "",
    support_phone: "",
    whatsapp_number: "",
    instagram_url: "",
    facebook_url: "",
    payment_baridimob: "",
    payment_ccp: "",
    cod_enabled: "1",
    cib_enabled: "0",
    edahabia_enabled: "0",
    free_shipping_threshold: "0",
    production_days_min: "3",
    production_days_max: "5",
    returns_days: "7",
    company_city: "Alger",
    company_country: "Algérie",
  };
  for (const [k, v] of Object.entries(settings)) {
    await db.run("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO NOTHING", k, v);
  }
}

async function insertAdmin(db: Db) {
  const count = (await db.get<{ c: number }>("SELECT COUNT(*) AS c FROM admin_users"))?.c ?? 0;
  if (count > 0) return;
  const adminUser = process.env.ADMIN_USERNAME || "admin";
  const adminPass = process.env.ADMIN_PASSWORD || "admin1234";
  await db.run(
    "INSERT INTO admin_users (username, password_hash, role) VALUES (?, ?, 'owner')",
    adminUser,
    hashPassword(adminPass),
  );
}

async function insertAnnouncements(db: Db) {
  const count = (await db.get<{ c: number }>("SELECT COUNT(*) AS c FROM announcements"))?.c ?? 0;
  if (count > 0) return;
  await db.run(
    "INSERT INTO announcements (message_fr, message_ar, message_en, sort) VALUES (?, ?, ?, 1)",
    "Livraison vers les wilayas couvertes · Paiement à la livraison possible",
    "توصيل إلى الولايات المتاحة · إمكانية الدفع عند الاستلام",
    "Delivery to covered wilayas · Cash on delivery available",
  );
  await db.run(
    "INSERT INTO announcements (message_fr, message_ar, message_en, sort) VALUES (?, ?, ?, 2)",
    "Nouveaux designs disponibles chaque semaine",
    "تصاميم جديدة كل أسبوع",
    "New designs every week",
  );
}

async function insertWilayas(db: Db) {
  for (const w of WILAYAS) {
    const south = SOUTHERN_WILAYAS.has(w.code);
    await db.run(
      "INSERT INTO wilayas (code, name_fr, name_ar, home_fee, office_fee, eta_min, eta_max) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING",
      w.code,
      w.fr,
      w.ar,
      south ? 700 : 400,
      south ? 400 : 250,
      south ? 4 : 2,
      south ? 8 : 5,
    );
    await db.run(
      "INSERT INTO communes (wilaya_code, name_fr, name_ar) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
      w.code,
      w.fr,
      w.ar,
    );
  }
}

async function insertCatalog(db: Db) {
  const today = new Date().toISOString().slice(0, 10);

  for (let bIdx = 0; bIdx < BRANDS.length; bIdx++) {
    const brand = BRANDS[bIdx];
    await db.run(
      "INSERT INTO brands (slug, name, name_ar, accent, sort) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING",
      brand.slug,
      brand.name,
      brand.nameAr,
      brand.accent,
      bIdx,
    );
    const brandRow = await db.get<{ id: number }>("SELECT id FROM brands WHERE slug = ?", brand.slug);
    if (!brandRow) continue;

    const seriesIds = new Map<string, number>();
    for (let i = 0; i < brand.series.length; i++) {
      const s = brand.series[i];
      await db.run(
        "INSERT INTO laptop_series (brand_id, slug, name, sort) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING",
        brandRow.id,
        s.slug,
        s.name,
        i,
      );
      const row = await db.get<{ id: number }>(
        "SELECT id FROM laptop_series WHERE brand_id = ? AND slug = ?",
        brandRow.id,
        s.slug,
      );
      if (row) seriesIds.set(s.slug, row.id);
    }

    for (const m of brand.models) {
      const existing = await db.get<{ id: number }>("SELECT id FROM laptop_models WHERE slug = ?", m.slug);
      if (existing) continue;
      const modelRes = await db.get<{ id: number }>(
        `INSERT INTO laptop_models
          (brand_id, series_id, slug, name, product_number, model_identifier, generation, release_year, screen_size, aliases, verification_status, verification_source, verification_date, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         RETURNING id`,
        brandRow.id,
        seriesIds.get(m.series) ?? null,
        m.slug,
        m.name,
        m.productNumber ?? null,
        m.modelIdentifier ?? null,
        m.generation ?? null,
        m.year ?? null,
        m.screen ?? null,
        JSON.stringify(m.aliases),
        m.status,
        m.template?.source ?? null,
        m.template ? today : null,
        m.notes ?? null,
      );
      const modelId = Number(modelRes?.id ?? 0);
      const t = m.template;
      if (t) {
        const lidW = t.lid?.[0] ?? null;
        const lidH = t.lid?.[1] ?? null;
        const templateRes = await db.get<{ id: number }>(
          `INSERT INTO device_templates
            (model_id, name, version, lid_width_mm, lid_height_mm, deck_width_mm, deck_height_mm, trackpad_width_mm, trackpad_height_mm, corner_radius_mm, logo_position, camera_position, ports, vents, cut_path_svg, verification_status, verification_source, verified_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           RETURNING id`,
          modelId,
          t.name,
          t.version,
          lidW,
          lidH,
          t.deck?.[0] ?? null,
          t.deck?.[1] ?? null,
          t.trackpad?.[0] ?? null,
          t.trackpad?.[1] ?? null,
          t.cornerRadius ?? null,
          t.logoPosition ?? null,
          t.cameraPosition ?? null,
          JSON.stringify(t.ports ?? []),
          JSON.stringify(t.vents ?? []),
          lidW && lidH ? cutPathSvg(lidW, lidH) : null,
          t.status,
          t.source,
          today,
        );
        const templateId = Number(templateRes?.id ?? 0);
        for (const cov of t.coverages) {
          const isLid = cov.coverage === "top_lid";
          await db.run(
            `INSERT INTO template_coverages (template_id, coverage, is_available, artwork_width_mm, artwork_height_mm, bleed_mm, safe_margin_mm, tolerance_mm)
             VALUES (?, ?, ?, ?, ?, 2, 3, 0.5)
             ON CONFLICT(template_id, coverage) DO NOTHING`,
            templateId,
            cov.coverage,
            cov.available ? 1 : 0,
            isLid && cov.available ? lidW : null,
            isLid && cov.available ? lidH : null,
          );
        }
      }
    }
  }
}

async function insertPricing(db: Db) {
  for (const c of COVERAGES) {
    await db.run("INSERT INTO coverage_prices (coverage, price_delta) VALUES (?, ?) ON CONFLICT DO NOTHING", c.key, c.delta);
  }
}

async function insertMaterials(db: Db) {
  const materials: [string, string, string, string, string, string, string, string, number][] = [
    [
      "matte",
      "Mat",
      "مطفي",
      "Matte",
      "matte",
      "Vinyle mat au toucher doux, sans reflet. Idéal pour un rendu sobre et élégant.",
      "فينيل مطفي بملمس ناعم وبدون انعكاس. مناسب لمظهر أنيق وهادئ.",
      "Soft-touch matte vinyl with no glare. Ideal for a clean, elegant look.",
      0,
    ],
    [
      "glossy",
      "Brillant",
      "لامع",
      "Glossy",
      "glossy",
      "Vinyle brillant qui met en valeur les couleurs et les dégradés.",
      "فينيل لامع يبرز الألوان والتدرجات.",
      "Glossy vinyl that makes colours and gradients pop.",
      200,
    ],
    [
      "carbon",
      "Texturé Carbone",
      "ملمس الكربون",
      "Carbon Texture",
      "carbon",
      "Texture carbone structurée avec une protection renforcée contre les rayures.",
      "ملمس كربون منقوش مع حماية معززة من الخدوش.",
      "Structured carbon texture with enhanced scratch protection.",
      350,
    ],
    [
      "soft",
      "Soft Touch",
      "ملمس ناعم",
      "Soft Touch",
      "textured",
      "Finition veloutée anti-traces, agréable au toucher.",
      "لمسة مخملية مقاومة للبصمات، مريحة عند اللمس.",
      "Velvety fingerprint-resistant finish that feels great to the touch.",
      250,
    ],
    [
      "embossed-3d",
      "3D Embossé",
      "بارز ثلاثي الأبعاد",
      "3D Embossed",
      "embossed",
      "Texture en relief que l'on sent au toucher, effet premium.",
      "ملمس بارز محسوس، بطابع فاخر.",
      "Raised texture you can feel - a premium look.",
      400,
    ],
    [
      "holographic",
      "Holographique",
      "هولوغرافي",
      "Holographic",
      "holographic",
      "Reflets iridescents qui changent selon la lumière.",
      "انعكاسات قزحية تتغير حسب الإضاءة.",
      "Iridescent sheen that shifts with the light.",
      450,
    ],
    [
      "transparent",
      "Transparent",
      "شفاف",
      "Transparent",
      "transparent",
      "Protection discrète qui laisse apparaître la couleur de votre laptop.",
      "حماية خفية تُظهر لون لابتوبك الأصلي.",
      "Discreet protection that lets your laptop's colour show through.",
      150,
    ],
  ];
  for (let i = 0; i < materials.length; i++) {
    const m = materials[i];
    await db.run(
      `INSERT INTO materials (slug, name_fr, name_ar, name_en, finish, description_fr, description_ar, description_en, price_delta, sort)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT DO NOTHING`,
      ...m,
      i,
    );
  }
}

async function insertPromo(db: Db) {
  await db.run("INSERT INTO promo_codes (code, percent) VALUES (?, ?) ON CONFLICT DO NOTHING", "LAMSA10", 10);
}

async function stampVersion(db: Db) {
  await db.run(
    "INSERT INTO settings (key, value) VALUES ('seed_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    String(SEED_VERSION),
  );
}

export async function seedDatabase(db: Db) {
  await db.tx(async (tx) => {
    await insertSettings(tx);
    await insertAdmin(tx);
    await insertAnnouncements(tx);
    await insertWilayas(tx);
    await insertCatalog(tx);
    await insertPricing(tx);
    await insertMaterials(tx);
    await insertPromo(tx);
    await stampVersion(tx);
  });
}

/**
 * One-time purge of the legacy hand-made design catalogue (seed v11 → v12).
 * Order history survives: line snapshots keep their titles/svg, only the live
 * product links are detached so the rows can go.
 */
async function purgeSeededDesigns(db: Db) {
  await db.run("UPDATE order_items SET product_id = NULL WHERE product_id IS NOT NULL");
  await db.run("UPDATE reviews SET product_id = NULL WHERE product_id IS NOT NULL");
  await db.run("DELETE FROM design_images");
  await db.run("DELETE FROM products");
  await db.run("DELETE FROM designs");
}

// Applies new seed data to an existing database without touching orders,
// customer data or values an administrator has edited.
export async function applySeedUpdates(db: Db) {
  await db.tx(async (tx) => {
    await insertSettings(tx);
    await insertWilayas(tx);
    await insertCatalog(tx);
    await insertPricing(tx);
    await insertMaterials(tx);
    await purgeSeededDesigns(tx);
    await insertPromo(tx);
    await stampVersion(tx);
  });
}
