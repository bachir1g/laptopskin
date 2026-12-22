import type { DatabaseSync } from "node:sqlite";
import { BRANDS, type CoverageKey } from "./seed-data/catalog";
import { DESIGN_SEEDS } from "./seed-data/designs";
import { SOUTHERN_WILAYAS, WILAYAS } from "./seed-data/wilayas";
import { hashPassword } from "./password";

export const COVERAGES: { key: CoverageKey; delta: number }[] = [
  { key: "top_lid", delta: 0 },
  { key: "palm_rest", delta: 500 },
  { key: "trackpad", delta: 250 },
  { key: "keyboard_deck", delta: 600 },
  { key: "bottom_cover", delta: 500 },
  { key: "full", delta: 1400 },
];

function cutPathSvg(widthMm: number, heightMm: number): string {
  const w = widthMm.toFixed(2);
  const h = heightMm.toFixed(2);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}"><path d="M0 0 H${w} V${h} H0 Z" fill="none" stroke="#000000" stroke-width="0.25"/></svg>`;
}

export function seedDatabase(db: DatabaseSync) {
  db.exec("BEGIN");
  try {
    // --- settings -----------------------------------------------------------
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
    const insSetting = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)");
    for (const [k, v] of Object.entries(settings)) insSetting.run(k, v);

    // --- admin user ---------------------------------------------------------
    const adminUser = process.env.ADMIN_USERNAME || "admin";
    const adminPass = process.env.ADMIN_PASSWORD || "admin1234";
    db.prepare("INSERT INTO admin_users (username, password_hash, role) VALUES (?, ?, 'owner')").run(
      adminUser,
      hashPassword(adminPass),
    );

    // --- announcement -------------------------------------------------------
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

    // --- wilayas + communes -------------------------------------------------
    const insWilaya = db.prepare(
      "INSERT INTO wilayas (code, name_fr, name_ar, home_fee, office_fee, eta_min, eta_max) VALUES (?, ?, ?, ?, ?, ?, ?)",
    );
    const insCommune = db.prepare("INSERT INTO communes (wilaya_code, name_fr, name_ar) VALUES (?, ?, ?)");
    for (const w of WILAYAS) {
      const south = SOUTHERN_WILAYAS.has(w.code);
      insWilaya.run(w.code, w.fr, w.ar, south ? 700 : 400, south ? 400 : 250, south ? 4 : 2, south ? 8 : 5);
      insCommune.run(w.code, w.fr, w.ar);
    }

    // --- brands / series / models / templates -------------------------------
    const insBrand = db.prepare("INSERT INTO brands (slug, name, name_ar, accent, sort) VALUES (?, ?, ?, ?, ?)");
    const insSeries = db.prepare("INSERT INTO laptop_series (brand_id, slug, name, sort) VALUES (?, ?, ?, ?)");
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
       VALUES (?, ?, ?, ?, ?, 2, 3, 0.5)`,
    );
    const today = new Date().toISOString().slice(0, 10);

    BRANDS.forEach((brand, bIdx) => {
      const brandRes = insBrand.run(brand.slug, brand.name, brand.nameAr, brand.accent, bIdx);
      const brandId = Number(brandRes.lastInsertRowid);
      const seriesIds = new Map<string, number>();
      brand.series.forEach((s, i) => {
        const r = insSeries.run(brandId, s.slug, s.name, i);
        seriesIds.set(s.slug, Number(r.lastInsertRowid));
      });
      brand.models.forEach((m) => {
        const modelRes = insModel.run(
          brandId,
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
      });
    });

    // --- coverage pricing ---------------------------------------------------
    const insCoveragePrice = db.prepare("INSERT INTO coverage_prices (coverage, price_delta) VALUES (?, ?)");
    for (const c of COVERAGES) insCoveragePrice.run(c.key, c.delta);

    // --- materials ----------------------------------------------------------
    const insMaterial = db.prepare(
      `INSERT INTO materials (slug, name_fr, name_ar, name_en, finish, description_fr, description_ar, description_en, price_delta, sort)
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
    ];
    materials.forEach((m, i) => insMaterial.run(...m, i));

    // --- designs + products -------------------------------------------------
    const insDesign = db.prepare(
      `INSERT INTO designs (slug, title_fr, title_ar, title_en, category, palette, tags, svg, artist, license, is_original, popularity)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Lamsa Studio', 'original', 1, ?)`,
    );
    const insProduct = db.prepare(
      "INSERT INTO products (design_id, base_price, is_featured) VALUES (?, ?, ?)",
    );
    DESIGN_SEEDS.forEach((d, i) => {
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
      );
      insProduct.run(Number(r.lastInsertRowid), d.basePrice, d.featured ? 1 : 0);
      void i;
    });

    // --- demo promo code ----------------------------------------------------
    db.prepare("INSERT INTO promo_codes (code, percent) VALUES (?, ?)").run("LAMSA10", 10);

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
