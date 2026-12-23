import type { DatabaseSync } from "node:sqlite";
import { BRANDS, type CoverageKey } from "./seed-data/catalog";
import { DESIGN_SEEDS } from "./seed-data/designs";
import { SOUTHERN_WILAYAS, WILAYAS } from "./seed-data/wilayas";
import { hashPassword } from "./password";
import { cutPathSvg } from "./print";

export const SEED_VERSION = 7;

export const COVERAGES: { key: CoverageKey; delta: number }[] = [
  { key: "top_lid", delta: 0 },
  { key: "palm_rest", delta: 500 },
  { key: "trackpad", delta: 250 },
  { key: "keyboard_deck", delta: 600 },
  { key: "bottom_cover", delta: 500 },
  { key: "full", delta: 1400 },
];

function insertSettings(db: DatabaseSync) {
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
  const stmt = db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)");
  for (const [k, v] of Object.entries(settings)) stmt.run(k, v);
}

function insertAdmin(db: DatabaseSync) {
  const count = (db.prepare("SELECT COUNT(*) AS c FROM admin_users").get() as { c: number }).c;
  if (count > 0) return;
  const adminUser = process.env.ADMIN_USERNAME || "admin";
  const adminPass = process.env.ADMIN_PASSWORD || "admin1234";
  db.prepare("INSERT INTO admin_users (username, password_hash, role) VALUES (?, ?, 'owner')").run(
    adminUser,
    hashPassword(adminPass),
  );
}

function insertAnnouncements(db: DatabaseSync) {
  const count = (db.prepare("SELECT COUNT(*) AS c FROM announcements").get() as { c: number }).c;
  if (count > 0) return;
  db.prepare("INSERT INTO announcements (message_fr, message_ar, message_en, sort) VALUES (?, ?, ?, 1)").run(
    "Livraison vers les wilayas couvertes · Paiement à la livraison possible",
    "توصيل إلى الولايات المتاحة · إمكانية الدفع عند الاستلام",
    "Delivery to covered wilayas · Cash on delivery available",
  );
  db.prepare("INSERT INTO announcements (message_fr, message_ar, message_en, sort) VALUES (?, ?, ?, 2)").run(
    "Nouveaux designs disponibles chaque semaine",
    "تصاميم جديدة كل أسبوع",
    "New designs every week",
  );
}

function insertWilayas(db: DatabaseSync) {
  const insWilaya = db.prepare(
    "INSERT OR IGNORE INTO wilayas (code, name_fr, name_ar, home_fee, office_fee, eta_min, eta_max) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  const insCommune = db.prepare("INSERT OR IGNORE INTO communes (wilaya_code, name_fr, name_ar) VALUES (?, ?, ?)");
  for (const w of WILAYAS) {
    const south = SOUTHERN_WILAYAS.has(w.code);
    insWilaya.run(w.code, w.fr, w.ar, south ? 700 : 400, south ? 400 : 250, south ? 4 : 2, south ? 8 : 5);
    insCommune.run(w.code, w.fr, w.ar);
  }
}

function insertCatalog(db: DatabaseSync) {
  const insBrand = db.prepare("INSERT OR IGNORE INTO brands (slug, name, name_ar, accent, sort) VALUES (?, ?, ?, ?, ?)");
  const insSeries = db.prepare("INSERT OR IGNORE INTO laptop_series (brand_id, slug, name, sort) VALUES (?, ?, ?, ?)");
  const insModel = db.prepare(
    `INSERT INTO laptop_models
      (brand_id, series_id, slug, name, product_number, model_identifier, generation, release_year, screen_size, aliases, verification_status, verification_source, verification_date, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insTemplate = db.prepare(
    `INSERT INTO device_templates
      (model_id, name, version, lid_width_mm, lid_height_mm, deck_width_mm, deck_height_mm, trackpad_width_mm, trackpad_height_mm, corner_radius_mm, logo_position, camera_position, ports, vents, cut_path_svg, verification_status, verification_source, verified_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insCoverage = db.prepare(
    `INSERT INTO template_coverages (template_id, coverage, is_available, artwork_width_mm, artwork_height_mm, bleed_mm, safe_margin_mm, tolerance_mm)
     VALUES (?, ?, ?, ?, ?, 2, 3, 0.5)
     ON CONFLICT(template_id, coverage) DO NOTHING`,
  );
  const today = new Date().toISOString().slice(0, 10);

  BRANDS.forEach((brand, bIdx) => {
    insBrand.run(brand.slug, brand.name, brand.nameAr, brand.accent, bIdx);
    const brandRow = db.prepare("SELECT id FROM brands WHERE slug = ?").get(brand.slug) as { id: number };
    const seriesIds = new Map<string, number>();
    brand.series.forEach((s, i) => {
      insSeries.run(brandRow.id, s.slug, s.name, i);
      const row = db.prepare("SELECT id FROM laptop_series WHERE brand_id = ? AND slug = ?").get(brandRow.id, s.slug) as { id: number };
      seriesIds.set(s.slug, row.id);
    });
    for (const m of brand.models) {
      const existing = db.prepare("SELECT id FROM laptop_models WHERE slug = ?").get(m.slug);
      if (existing) continue;
      const modelRes = insModel.run(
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
      const modelId = Number(modelRes.lastInsertRowid);
      const t = m.template;
      if (t) {
        const lidW = t.lid?.[0] ?? null;
        const lidH = t.lid?.[1] ?? null;
        const templateRes = insTemplate.run(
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
        const templateId = Number(templateRes.lastInsertRowid);
        for (const cov of t.coverages) {
          const isLid = cov.coverage === "top_lid";
          insCoverage.run(
            templateId,
            cov.coverage,
            cov.available ? 1 : 0,
            isLid && cov.available ? lidW : null,
            isLid && cov.available ? lidH : null,
          );
        }
      }
    }
  });
}

function insertPricing(db: DatabaseSync) {
  const stmt = db.prepare("INSERT OR IGNORE INTO coverage_prices (coverage, price_delta) VALUES (?, ?)");
  for (const c of COVERAGES) stmt.run(c.key, c.delta);
}

function insertMaterials(db: DatabaseSync) {
  const insMaterial = db.prepare(
    `INSERT OR IGNORE INTO materials (slug, name_fr, name_ar, name_en, finish, description_fr, description_ar, description_en, price_delta, sort)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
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
  materials.forEach((m, i) => insMaterial.run(...m, i));
}

function insertDesigns(db: DatabaseSync) {
  const insDesign = db.prepare(
    `INSERT INTO designs (slug, title_fr, title_ar, title_en, category, palette, tags, svg, artist, license, is_original, popularity, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Lamsa Studio', 'original', 1, ?, ?)`,
  );
  const insProduct = db.prepare("INSERT OR IGNORE INTO products (design_id, base_price, is_featured, is_active) VALUES (?, ?, ?, ?)");
  const exists = db.prepare("SELECT id FROM designs WHERE slug = ?");
  for (const d of DESIGN_SEEDS) {
    if (exists.get(d.slug)) continue;
    const active = d.active === false ? 0 : 1;
    const r = insDesign.run(
      d.slug,
      d.titleFr,
      d.titleAr,
      d.titleEn,
      d.category,
      JSON.stringify(d.palette),
      JSON.stringify(d.tags),
      d.svg,
      d.popularity,
      active,
    );
    insProduct.run(Number(r.lastInsertRowid), d.basePrice, d.featured ? 1 : 0, active);
  }
}

// Hidden designs (e.g. retired styles) are archived, not deleted: they remain
// in the database and can be re-activated from the admin panel.
function archiveHiddenDesigns(db: DatabaseSync) {
  const hidden = DESIGN_SEEDS.filter((d) => d.active === false);
  if (hidden.length === 0) return;
  const updDesign = db.prepare("UPDATE designs SET is_active = 0 WHERE slug = ?");
  const updProduct = db.prepare("UPDATE products SET is_active = 0 WHERE design_id = (SELECT id FROM designs WHERE slug = ?)");
  for (const d of hidden) {
    updDesign.run(d.slug);
    updProduct.run(d.slug);
  }
}

function insertPromo(db: DatabaseSync) {
  db.prepare("INSERT OR IGNORE INTO promo_codes (code, percent) VALUES (?, ?)").run("LAMSA10", 10);
}

function stampVersion(db: DatabaseSync) {
  db.prepare(
    "INSERT INTO settings (key, value) VALUES ('seed_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  ).run(String(SEED_VERSION));
}

export function seedDatabase(db: DatabaseSync) {
  db.exec("BEGIN");
  try {
    insertSettings(db);
    insertAdmin(db);
    insertAnnouncements(db);
    insertWilayas(db);
    insertCatalog(db);
    insertPricing(db);
    insertMaterials(db);
    insertDesigns(db);
    archiveHiddenDesigns(db);
    insertPromo(db);
    stampVersion(db);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

// Applies new seed data to an existing database without touching orders,
// customer data or values an administrator has edited.
export function applySeedUpdates(db: DatabaseSync) {
  db.exec("BEGIN");
  try {
    insertSettings(db);
    insertWilayas(db);
    insertCatalog(db);
    insertPricing(db);
    insertMaterials(db);
    insertDesigns(db);
    archiveHiddenDesigns(db);
    insertPromo(db);
    stampVersion(db);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
