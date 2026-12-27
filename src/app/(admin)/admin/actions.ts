"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { get, run, tx, all } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { setAdminSession, clearSession } from "@/lib/auth";
import { requireAdmin, audit, slugify } from "@/lib/admin";
import { cutPathSvg } from "@/lib/print";
import { isSvgSafe } from "@/lib/upload";
import { addDesignImage } from "@/lib/design-images";
import sharp from "sharp";
import { fetchImageFromUrl, ImportError } from "@/lib/safe-fetch";

const ORDER_STATUSES = [
  "received",
  "awaiting_confirmation",
  "confirmed",
  "compatibility_check",
  "artwork_prep",
  "production",
  "quality_control",
  "ready_to_ship",
  "shipped",
  "delivered",
  "cancelled",
];

const COVERAGE_KEYS = ["top_lid", "palm_rest", "trackpad", "keyboard_deck", "bottom_cover", "full"];

function str(fd: FormData, key: string, max = 500): string {
  return String(fd.get(key) ?? "").trim().slice(0, max);
}

function num(fd: FormData, key: string): number | null {
  const v = String(fd.get(key) ?? "").trim();
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

// ------------------------------------------------------------------ auth

export async function adminLoginAction(formData: FormData) {
  const username = str(formData, "username", 60);
  const password = String(formData.get("password") ?? "");
  const user = await get<{ id: number; username: string; password_hash: string; role: string }>(
    "SELECT id, username, password_hash, role FROM admin_users WHERE username = ?",
    username,
  );
  if (!user || !verifyPassword(password, user.password_hash)) {
    redirect("/admin/login?error=1");
  }
  await setAdminSession(user.id, user.username);
  await audit({ id: user.id, username: user.username, role: user.role }, "auth.login", "admin", user.id);
  redirect("/admin");
}

export async function adminLogoutAction() {
  await clearSession("admin");
  redirect("/admin/login");
}

export async function changeAdminPasswordAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  if (next.length < 8) redirect("/admin/settings?error=password");
  const row = await get<{ password_hash: string }>("SELECT password_hash FROM admin_users WHERE id = ?", user.id);
  if (!row || !verifyPassword(current, row.password_hash)) redirect("/admin/settings?error=password");
  await run("UPDATE admin_users SET password_hash = ? WHERE id = ?", hashPassword(next), user.id);
  await audit(user, "auth.password", "admin", user.id);
  redirect("/admin/settings?saved=1");
}

// ------------------------------------------------------------------ orders

export async function updateOrderStatusAction(formData: FormData) {
  const user = await requireAdmin();
  const orderId = Number(formData.get("orderId"));
  const status = str(formData, "status", 40);
  const note = str(formData, "note", 300);
  const back = str(formData, "back", 20);
  const order = await get<{ id: number }>("SELECT id FROM orders WHERE id = ?", orderId);
  if (!order || !ORDER_STATUSES.includes(status)) redirect("/admin/orders?error=1");
  await run("UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", status, orderId);
  await run("INSERT INTO order_events (order_id, status, note, actor) VALUES (?, ?, ?, 'admin')", orderId, status, note || null);
  await audit(user, "order.status", "order", orderId, status);
  revalidatePath(`/admin/orders/${orderId}`);
  redirect(back === "processing" ? "/admin/processing?saved=1" : `/admin/orders/${orderId}?saved=1`);
}

export async function saveOrderNoteAction(formData: FormData) {
  const user = await requireAdmin();
  const orderId = Number(formData.get("orderId"));
  const note = str(formData, "adminNote", 500);
  await run("UPDATE orders SET admin_note = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", note || null, orderId);
  await audit(user, "order.note", "order", orderId);
  redirect(`/admin/orders/${orderId}?saved=1`);
}

export async function saveOrderTrackingAction(formData: FormData) {
  const user = await requireAdmin();
  const orderId = Number(formData.get("orderId"));
  const tracking = str(formData, "trackingNumber", 80);
  const provider = str(formData, "shippingProvider", 80);
  await run("UPDATE orders SET tracking_number = ?, shipping_provider = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", tracking || null, provider || null, orderId);
  await audit(user, "order.tracking", "order", orderId, `${provider} ${tracking}`);
  redirect(`/admin/orders/${orderId}?saved=1`);
}

export async function verifyPaymentAction(formData: FormData) {
  const user = await requireAdmin();
  const paymentId = Number(formData.get("paymentId"));
  const decision = str(formData, "decision", 20);
  const payment = await get<{ id: number; order_id: number; status: string; method: string }>(
    "SELECT id, order_id, status, method FROM payments WHERE id = ?",
    paymentId,
  );
  if (!payment || (decision !== "paid" && decision !== "rejected")) redirect("/admin/payments?error=1");
  await tx(async (tx) => {
    await tx.run("UPDATE payments SET status = ?, verified_by = ?, verified_at = CURRENT_TIMESTAMP WHERE id = ?", decision, user.username, paymentId);
    await tx.run("UPDATE orders SET payment_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", decision, payment.order_id);
    await tx.run(
      "INSERT INTO order_events (order_id, status, note, actor) VALUES (?, (SELECT status FROM orders WHERE id = ?), ?, 'admin')",
      payment.order_id,
      payment.order_id,
      decision === "paid" ? `Paiement vérifié (${payment.method})` : `Paiement rejeté (${payment.method})`,
    );
  });
  await audit(user, "payment.verify", "payment", paymentId, decision);
  redirect(str(formData, "back", 20) === "processing" ? "/admin/processing?saved=1" : "/admin/payments?saved=1");
}

export async function setOrderPaymentStatusAction(formData: FormData) {
  const user = await requireAdmin();
  const orderId = Number(formData.get("orderId"));
  const status = str(formData, "paymentStatus", 30);
  if (!["unpaid", "awaiting_verification", "paid", "rejected", "refunded"].includes(status)) redirect("/admin/orders?error=1");
  await run("UPDATE orders SET payment_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", status, orderId);
  await run("UPDATE payments SET status = ? WHERE order_id = ? AND id = (SELECT MAX(id) FROM payments WHERE order_id = ?)", status, orderId, orderId);
  await audit(user, "payment.status", "order", orderId, status);
  redirect(`/admin/orders/${orderId}?saved=1`);
}

export async function updatePrintJobAction(formData: FormData) {
  const user = await requireAdmin();
  const jobId = Number(formData.get("jobId"));
  const status = str(formData, "status", 30);
  const qcStatus = str(formData, "qcStatus", 30);
  const qcNote = str(formData, "qcNote", 300);
  if (!["queued", "preflight", "printing", "cutting", "qc", "done", "failed"].includes(status)) redirect("/admin/production?error=1");
  await run("UPDATE print_jobs SET status = ?, qc_status = ?, qc_note = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", status, qcStatus || null, qcNote || null, jobId);
  await audit(user, "printjob.status", "print_job", jobId, status);
  redirect(str(formData, "back", 20) === "processing" ? "/admin/processing?saved=1" : "/admin/production?saved=1");
}

// ------------------------------------------------------------------ moderation

export async function moderateReviewAction(formData: FormData) {
  const user = await requireAdmin();
  const id = Number(formData.get("id"));
  const decision = str(formData, "decision", 20);
  if (decision !== "approved" && decision !== "rejected") redirect("/admin/reviews?error=1");
  await run("UPDATE reviews SET status = ? WHERE id = ?", decision, id);
  await audit(user, "review.moderate", "review", id, decision);
  redirect("/admin/reviews?saved=1");
}

export async function updateRequestAction(formData: FormData) {
  const user = await requireAdmin();
  const kind = str(formData, "kind", 20);
  const id = Number(formData.get("id"));
  const status = str(formData, "status", 30);
  const note = str(formData, "adminNote", 500);
  const table = kind === "model" ? "model_requests" : "support_requests";
  if (!["new", "in_review", "added", "rejected", "done"].includes(status)) redirect("/admin/requests?error=1");
  await run(`UPDATE ${table} SET status = ?, admin_note = ? WHERE id = ?`, status, note || null, id);
  await audit(user, "request.status", kind, id, status);
  redirect("/admin/requests?saved=1");
}

// ------------------------------------------------------------------ settings

const SETTING_KEYS = [
  "support_phone",
  "support_email",
  "whatsapp_number",
  "instagram_url",
  "facebook_url",
  "payment_baridimob",
  "payment_ccp",
  "cod_enabled",
  "free_shipping_threshold",
  "production_days_min",
  "production_days_max",
  "returns_days",
  "company_city",
  "company_country",
];

export async function saveSettingsAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  for (const key of SETTING_KEYS) {
    if (!formData.has(key)) continue;
    const value = String(formData.get(key) ?? "").slice(0, 2000);
    await run(
      "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      key,
      value,
    );
  }
  await audit(user, "settings.save", "settings");
  redirect("/admin/settings?saved=1");
}

export async function saveWilayaFeesAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const rows = await all<{ code: number }>("SELECT code FROM wilayas");
  for (const { code } of rows) {
    const home = num(formData, `home_${code}`);
    const office = num(formData, `office_${code}`);
    const etaMin = num(formData, `eta_min_${code}`) ?? 2;
    const etaMax = num(formData, `eta_max_${code}`) ?? 5;
    const active = formData.get(`active_${code}`) ? 1 : 0;
    await run(
      "UPDATE wilayas SET home_fee = ?, office_fee = ?, eta_min = ?, eta_max = ?, is_active = ? WHERE code = ?",
      home,
      office,
      Math.max(0, Math.floor(etaMin)),
      Math.max(1, Math.floor(etaMax)),
      active,
      code,
    );
  }
  await audit(user, "shipping.save", "wilayas");
  redirect("/admin/shipping?saved=1");
}

export async function addAnnouncementAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const fr = str(formData, "messageFr", 200);
  const ar = str(formData, "messageAr", 200);
  const en = str(formData, "messageEn", 200);
  if (!fr || !ar) redirect("/admin/settings?error=announcement");
  await run("INSERT INTO announcements (message_fr, message_ar, message_en, sort) VALUES (?, ?, ?, (SELECT COALESCE(MAX(sort), 0) + 1 FROM announcements))", fr, ar, en || null);
  await audit(user, "announcement.add", "announcement");
  redirect("/admin/settings?saved=1");
}

export async function toggleAnnouncementAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const id = Number(formData.get("id"));
  await run("UPDATE announcements SET is_active = CASE is_active WHEN 1 THEN 0 ELSE 1 END WHERE id = ?", id);
  await audit(user, "announcement.toggle", "announcement", id);
  redirect("/admin/settings?saved=1");
}

export async function deleteAnnouncementAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const id = Number(formData.get("id"));
  await run("DELETE FROM announcements WHERE id = ?", id);
  await audit(user, "announcement.delete", "announcement", id);
  redirect("/admin/settings?saved=1");
}

// ------------------------------------------------------------------ catalog

export async function addBrandAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const name = str(formData, "name", 60);
  const accent = str(formData, "accent", 20) || "#101418";
  if (!name) redirect("/admin/catalog?error=brand");
  const slug = slugify(name);
  if (!slug || await get("SELECT id FROM brands WHERE slug = ?", slug)) redirect("/admin/catalog?error=brand");
  await run("INSERT INTO brands (slug, name, name_ar, accent, sort) VALUES (?, ?, ?, ?, (SELECT COALESCE(MAX(sort), 0) + 1 FROM brands))", slug, name, str(formData, "nameAr", 60) || null, accent);
  await audit(user, "brand.add", "brand", slug);
  redirect("/admin/catalog?saved=1");
}

export async function addSeriesAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const brandId = Number(formData.get("brandId"));
  const name = str(formData, "name", 60);
  if (!brandId || !name) redirect("/admin/catalog?error=series");
  await run("INSERT INTO laptop_series (brand_id, slug, name) VALUES (?, ?, ?) ON CONFLICT DO NOTHING", brandId, slugify(name), name);
  await audit(user, "series.add", "brand", brandId, name);
  redirect("/admin/catalog?saved=1");
}

export async function addModelAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const brandId = Number(formData.get("brandId"));
  const seriesId = Number(formData.get("seriesId")) || null;
  const name = str(formData, "name", 80);
  if (!brandId || !name) redirect("/admin/catalog?error=model");
  const brand = await get<{ name: string }>("SELECT name FROM brands WHERE id = ?", brandId);
  const slug = slugify(`${brand?.name ?? ""} ${name}`);
  if (!slug || (await get("SELECT id FROM laptop_models WHERE slug = ?", slug))) redirect("/admin/catalog?error=model");
  const res = await get<{ id: number }>(
    `INSERT INTO laptop_models (brand_id, series_id, slug, name, product_number, model_identifier, screen_size, aliases, verification_status, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, '[]', 'pending', ?)
     RETURNING id`,
    brandId,
    seriesId,
    slug,
    name,
    str(formData, "productNumber", 60) || null,
    str(formData, "modelIdentifier", 60) || null,
    str(formData, "screenSize", 20) || null,
    str(formData, "notes", 300) || null,
  );
  const modelId = Number(res?.id ?? 0);
  await audit(user, "model.add", "laptop_model", modelId, slug);
  redirect(`/admin/catalog/${modelId}?saved=1`);
}

export async function saveTemplateAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const modelId = Number(formData.get("modelId"));
  const model = await get<{ id: number }>("SELECT id FROM laptop_models WHERE id = ?", modelId);
  if (!model) redirect("/admin/catalog?error=template");

  const lidW = num(formData, "lidWidthMm");
  const lidH = num(formData, "lidHeightMm");
  const deckW = num(formData, "deckWidthMm");
  const deckH = num(formData, "deckHeightMm");
  const tpW = num(formData, "trackpadWidthMm");
  const tpH = num(formData, "trackpadHeightMm");
  const corner = num(formData, "cornerRadiusMm");
  const version = str(formData, "version", 20) || "1";
  const status = str(formData, "status", 30) || "pending";
  const source = str(formData, "source", 300);

  await tx(async (tx) => {
    const existing = await tx.get<{ id: number }>("SELECT id FROM device_templates WHERE model_id = ? ORDER BY id DESC LIMIT 1", modelId);
    let templateId = existing?.id;
    if (templateId) {
      await tx.run(
        `UPDATE device_templates SET version = ?, lid_width_mm = ?, lid_height_mm = ?, deck_width_mm = ?, deck_height_mm = ?,
         trackpad_width_mm = ?, trackpad_height_mm = ?, corner_radius_mm = ?, verification_status = ?, verification_source = ?, verified_at = ?
         WHERE id = ?`,
        version,
        lidW,
        lidH,
        deckW,
        deckH,
        tpW,
        tpH,
        corner,
        status,
        source || null,
        status === "verified" ? new Date().toISOString().slice(0, 10) : null,
        templateId,
      );
    } else {
      const res = await tx.get<{ id: number }>(
        `INSERT INTO device_templates (model_id, name, version, lid_width_mm, lid_height_mm, deck_width_mm, deck_height_mm,
          trackpad_width_mm, trackpad_height_mm, corner_radius_mm, verification_status, verification_source, verified_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         RETURNING id`,
        modelId,
        str(formData, "templateName", 80) || "Template",
        version,
        lidW,
        lidH,
        deckW,
        deckH,
        tpW,
        tpH,
        corner,
        status,
        source || null,
        status === "verified" ? new Date().toISOString().slice(0, 10) : null,
      );
      templateId = Number(res?.id ?? 0);
    }

    if (!templateId) throw new Error("template");
    for (const cov of COVERAGE_KEYS) {
      const on = formData.get(`cov_${cov}_on`) ? 1 : 0;
      const w = num(formData, `cov_${cov}_w`);
      const h = num(formData, `cov_${cov}_h`);
      const available = on && w != null && h != null ? 1 : 0;
      await tx.run(
        `INSERT INTO template_coverages (template_id, coverage, is_available, artwork_width_mm, artwork_height_mm)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(template_id, coverage) DO UPDATE SET is_available = excluded.is_available,
           artwork_width_mm = excluded.artwork_width_mm, artwork_height_mm = excluded.artwork_height_mm`,
        templateId,
        cov,
        available,
        available ? w : null,
        available ? h : null,
      );
    }

    if (lidW && lidH) {
      await tx.run("UPDATE device_templates SET cut_path_svg = ? WHERE id = ?", cutPathSvg(lidW, lidH), templateId);
    }
    await tx.run("UPDATE laptop_models SET verification_status = ? WHERE id = ?", status, modelId);
  });

  await audit(user, "template.save", "laptop_model", modelId, status);
  redirect(`/admin/catalog/${modelId}?saved=1`);
}

// ------------------------------------------------------------------ designs / materials

export async function saveProductAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const productId = Number(formData.get("productId"));
  const basePrice = num(formData, "basePrice");
  const compareAt = num(formData, "compareAt");
  if (!productId || basePrice == null || basePrice < 0) redirect("/admin/designs?error=product");
  if (compareAt != null && compareAt <= basePrice) redirect(`/admin/designs?error=compare&id=${productId}`);
  await run(
    "UPDATE products SET base_price = ?, compare_at_price = ?, badge = ?, is_featured = ?, is_active = ? WHERE id = ?",
    Math.round(basePrice),
    compareAt != null ? Math.round(compareAt) : null,
    str(formData, "badge", 30) || null,
    formData.get("featured") ? 1 : 0,
    formData.get("active") ? 1 : 0,
    productId,
  );
  await run(
    "UPDATE designs SET is_active = ? WHERE id = (SELECT design_id FROM products WHERE id = ?)",
    formData.get("active") ? 1 : 0,
    productId,
  );
  await audit(user, "product.save", "product", productId, String(basePrice));
  redirect("/admin/designs?saved=1");
}

export async function addDesignAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const titleFr = str(formData, "titleFr", 80);
  const titleAr = str(formData, "titleAr", 80);
  const titleEn = str(formData, "titleEn", 80);
  const category = str(formData, "category", 30);
  const price = num(formData, "basePrice") ?? 2400;
  if (!titleFr || !titleAr || !titleEn || !category) redirect("/admin/designs?error=design");

  let svg = str(formData, "svgText", 200000);
  const file = formData.get("svgFile");
  if (file instanceof File && file.size > 0) {
    if (file.size > 2 * 1024 * 1024 || file.type !== "image/svg+xml") redirect("/admin/designs?error=svg");
    svg = Buffer.from(await file.arrayBuffer()).toString("utf8");
  }
  if (!svg.trim() || !isSvgSafe(svg) || !svg.includes("<svg")) redirect("/admin/designs?error=svg");

  const baseSlug = slugify(titleEn || titleFr) || `design-${Date.now()}`;
  let slug = baseSlug;
  let n = 1;
  while (await get("SELECT id FROM designs WHERE slug = ?", slug)) slug = `${baseSlug}-${++n}`;

  const palette = svg.match(/#[0-9a-fA-F]{6}/g)?.slice(0, 4) ?? [];
  await tx(async (tx) => {
    const res = await tx.get<{ id: number }>(
      `INSERT INTO designs (slug, title_fr, title_ar, title_en, category, palette, tags, svg, artist, license, is_original, popularity)
       VALUES (?, ?, ?, ?, ?, ?, '[]', ?, ?, 'original', 1, 0)
       RETURNING id`,
      slug,
      titleFr,
      titleAr,
      titleEn,
      category,
      JSON.stringify([...new Set(palette)]),
      svg,
      str(formData, "artist", 60) || "Lamsa Studio",
    );
    await tx.run("INSERT INTO products (design_id, base_price) VALUES (?, ?)", Number(res?.id ?? 0), Math.round(Math.max(0, price)));
  });
  await audit(user, "design.add", "design", slug);
  redirect("/admin/designs?saved=1");
}

export async function archiveDesignAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const productId = Number(formData.get("productId"));
  await run("UPDATE products SET is_active = 0 WHERE id = ?", productId);
  await run("UPDATE designs SET is_active = 0 WHERE id = (SELECT design_id FROM products WHERE id = ?)", productId);
  await audit(user, "product.archive", "product", productId);
  redirect("/admin/designs?saved=1");
}

export async function saveMaterialAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const id = Number(formData.get("id"));
  const delta = num(formData, "priceDelta") ?? 0;
  await run("UPDATE materials SET price_delta = ?, is_active = ? WHERE id = ?", Math.round(delta), formData.get("active") ? 1 : 0, id);
  await audit(user, "material.save", "material", id, String(delta));
  redirect("/admin/materials?saved=1");
}

export async function addMaterialAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const nameFr = str(formData, "nameFr", 60);
  const finish = str(formData, "finish", 30);
  if (!nameFr || !finish) redirect("/admin/materials?error=material");
  const slug = slugify(nameFr);
  if (await get("SELECT id FROM materials WHERE slug = ?", slug)) redirect("/admin/materials?error=material");
  await run(
    "INSERT INTO materials (slug, name_fr, name_ar, name_en, finish, price_delta, sort) VALUES (?, ?, ?, ?, ?, ?, (SELECT COALESCE(MAX(sort), 0) + 1 FROM materials))",
    slug,
    nameFr,
    str(formData, "nameAr", 60) || nameFr,
    str(formData, "nameEn", 60) || nameFr,
    finish,
    Math.round(num(formData, "priceDelta") ?? 0),
  );
  await audit(user, "material.add", "material", slug);
  redirect("/admin/materials?saved=1");
}

// ------------------------------------------------------------------ design import

export async function importDesignAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const titleFr = str(formData, "titleFr", 80);
  const titleAr = str(formData, "titleAr", 80);
  const titleEn = str(formData, "titleEn", 80);
  const category = str(formData, "category", 30);
  const price = Math.max(0, Math.round(num(formData, "basePrice") ?? 2800));
  const sourceName = str(formData, "sourceName", 200);
  const sourceUrl = str(formData, "sourceUrl", 500);
  const licenseNote = str(formData, "licenseNote", 500);
  const artist = str(formData, "artist", 120);
  const licenseConfirmed = formData.get("licenseConfirmed") === "on";
  if (!titleFr || !titleAr || !titleEn || !category) redirect("/admin/import?error=fields");

  const file = formData.get("file");
  let buffer: Buffer | null = null;
  let finalUrl = "";
  let importError = "";

  if (file instanceof File && file.size > 0) {
    if (file.size > 10 * 1024 * 1024) importError = "file_too_large";
    else buffer = Buffer.from(await file.arrayBuffer());
  } else if (sourceUrl) {
    try {
      const fetched = await fetchImageFromUrl(sourceUrl);
      buffer = fetched.buffer;
      finalUrl = fetched.finalUrl;
    } catch (err) {
      importError = err instanceof ImportError ? err.code : "download_failed";
    }
  } else {
    importError = "file";
  }
  if (importError) redirect(`/admin/import?error=${importError}`);
  if (!buffer) redirect("/admin/import?error=file");

  let optimized: Buffer;
  try {
    const meta = await sharp(buffer).metadata();
    if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format) || !meta.width || !meta.height || meta.width < 600 || meta.height < 400) {
      redirect("/admin/import?error=type");
    }
    optimized = await sharp(buffer)
      .rotate()
      .resize({ width: 1200, height: 800, fit: "cover", position: "attention" })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    redirect("/admin/import?error=type");
  }

  const stats = await sharp(optimized).stats();
  const means = stats.channels.slice(0, 3).map((c) => Math.max(0, Math.min(255, Math.round(c.mean))));
  const toHex = (n: number) => n.toString(16).padStart(2, "0");
  const dominant = means.length === 3 ? `#${toHex(means[0])}${toHex(means[1])}${toHex(means[2])}` : "#101418";
  const palette = [...new Set([dominant, "#101418"])];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800"><image href="data:image/webp;base64,${optimized.toString("base64")}" width="1200" height="800"/></svg>`;

  const baseSlug = slugify(titleEn || titleFr) || `import-${Date.now()}`;
  let slug = baseSlug;
  let n = 1;
  while (await get("SELECT id FROM designs WHERE slug = ?", slug)) slug = `${baseSlug}-${++n}`;

  const active = licenseConfirmed ? 1 : 0;
  await tx(async (tx) => {
    const res = await tx.get<{ id: number }>(
      `INSERT INTO designs (slug, title_fr, title_ar, title_en, category, palette, tags, svg, artist, license, is_original, popularity, is_active, image_source, license_note, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, 0, 0, ?, ?, ?, CURRENT_TIMESTAMP)
       RETURNING id`,
      slug,
      titleFr,
      titleAr,
      titleEn,
      category,
      JSON.stringify(palette),
      svg,
      artist || sourceName || null,
      licenseConfirmed ? "licensed" : "pending-verification",
      active,
      finalUrl || sourceUrl || sourceName || "upload",
      licenseNote || null,
    );
    await tx.run("INSERT INTO products (design_id, base_price, is_active) VALUES (?, ?, ?)", Number(res?.id ?? 0), price, active);
  });
  await audit(user, "design.import", "design", slug, `${finalUrl || sourceName || "upload"} · ${licenseConfirmed ? "published" : "draft (licence à confirmer)"}`);
  redirect("/admin/import?saved=1");
}

// ------------------------------------------------------------------ bulk import

const BULK_MAX_FILES = 20;
const BULK_KINDS = ["artwork", "mockup", "detail", "lifestyle"] as const;
const BULK_ANGLES = ["flat", "lid_back", "three_quarter", "front", "top", "inner_deck", "side", "closeup"] as const;

function titleFromFilename(name: string): string {
  const base = name.replace(/\.[A-Za-z0-9]+$/, "");
  let decoded = base;
  try {
    decoded = decodeURIComponent(base);
  } catch {
    /* keep raw */
  }
  return (decoded.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim() || "Design").slice(0, 80);
}

/** Resize one source to the 1200×800 card preview and pull a 2-colour palette from it. */
async function designPreview(source: Buffer): Promise<{ webp: Buffer; palette: string[] } | null> {
  try {
    const meta = await sharp(source).metadata();
    if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format) || !meta.width || !meta.height || meta.width < 600 || meta.height < 400) {
      return null;
    }
    const optimized = await sharp(source)
      .rotate()
      .resize({ width: 1200, height: 800, fit: "cover", position: "attention" })
      .webp({ quality: 82 })
      .toBuffer();
    const stats = await sharp(optimized).stats();
    const means = stats.channels.slice(0, 3).map((c) => Math.max(0, Math.min(255, Math.round(c.mean))));
    const rgb = [means[0] ?? 0, means[1] ?? means[0] ?? 0, means[2] ?? means[0] ?? 0];
    const toHex = (n: number) => n.toString(16).padStart(2, "0");
    return { webp: optimized, palette: [...new Set([`#${toHex(rgb[0])}${toHex(rgb[1])}${toHex(rgb[2])}`, "#101418"])] };
  } catch {
    return null;
  }
}

/**
 * Quick add. Default mode: every dropped image joins ONE design's gallery
 * (each image keeps its own kind / angle / caption). "separate" mode keeps
 * the old one-design-per-image workflow.
 */
export async function bulkImportDesignsAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const mode = formData.get("mode") === "separate" ? "separate" : "group";
  const category = str(formData, "category", 30);
  const price = Math.max(0, Math.round(num(formData, "basePrice") ?? 2800));
  const licenseConfirmed = formData.get("licenseConfirmed") === "on";
  const artist = str(formData, "artist", 120);
  if (!category) redirect("/admin/import?error=fields");

  const files = formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) redirect("/admin/import?error=file");
  if (files.length > BULK_MAX_FILES) redirect("/admin/import?error=too_many_files");

  // ------------------------------------------------ one design, full gallery
  if (mode === "group") {
    const titleFr = str(formData, "titleFr", 80);
    if (!titleFr) redirect("/admin/import?error=fields");
    const titleAr = str(formData, "titleAr", 80) || titleFr;
    const titleEn = str(formData, "titleEn", 80) || titleFr;

    type Candidate = { source: Buffer; kind: (typeof BULK_KINDS)[number]; angle: (typeof BULK_ANGLES)[number]; alt: string };
    const candidates: Candidate[] = [];
    let failed = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > 10 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        failed += 1;
        continue;
      }
      const rawKind = str(formData, `kind_${i}`, 20);
      const rawAngle = str(formData, `angle_${i}`, 20);
      const kind = (BULK_KINDS as readonly string[]).includes(rawKind) ? (rawKind as Candidate["kind"]) : "mockup";
      const angle = (BULK_ANGLES as readonly string[]).includes(rawAngle) ? (rawAngle as Candidate["angle"]) : "three_quarter";
      candidates.push({ source: Buffer.from(await file.arrayBuffer()), kind, angle, alt: str(formData, `alt_${i}`, 160) });
    }
    if (candidates.length === 0) redirect("/admin/import?error=file");

    let preview: { webp: Buffer; palette: string[] } | null = null;
    while (candidates.length > 0 && !preview) {
      preview = await designPreview(candidates[0].source);
      if (!preview) {
        candidates.shift();
        failed += 1;
      }
    }
    if (!preview) redirect("/admin/import?error=file");
    const chosenPreview = preview;

    const baseSlug = slugify(titleEn || titleFr) || `design-${Date.now()}`;
    let slug = baseSlug;
    let n = 1;
    while (await get("SELECT id FROM designs WHERE slug = ?", slug)) slug = `${baseSlug}-${++n}`;

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800"><image href="data:image/webp;base64,${chosenPreview.webp.toString("base64")}" width="1200" height="800"/></svg>`;
    const active = licenseConfirmed ? 1 : 0;

    let designId = 0;
    try {
      await tx(async (tx) => {
        const res = await tx.get<{ id: number }>(
          `INSERT INTO designs (slug, title_fr, title_ar, title_en, category, palette, tags, svg, artist, license, is_original, popularity, is_active, image_source, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, 0, 0, ?, ?, CURRENT_TIMESTAMP)
           RETURNING id`,
          slug,
          titleFr,
          titleAr,
          titleEn,
          category,
          JSON.stringify(chosenPreview.palette),
          svg,
          artist || null,
          licenseConfirmed ? "licensed" : "pending-verification",
          active,
          "upload",
        );
        designId = Number(res?.id ?? 0);
        await tx.run("INSERT INTO products (design_id, base_price, is_active) VALUES (?, ?, ?)", designId, price, active);
      });
    } catch {
      redirect("/admin/import?error=file");
    }

    let added = 0;
    let printNotice: "print_warning" | "print_reject" | null = null;
    for (const c of candidates) {
      const outcome = await addDesignImage({
        designId,
        slug,
        kind: c.kind,
        angle: c.angle,
        source: c.source,
        alt: c.alt || undefined,
        makePrimary: added === 0,
      });
      if (!outcome.ok) {
        failed += 1;
        continue;
      }
      added += 1;
      if (outcome.readiness === "reject") printNotice = "print_reject";
      else if (outcome.readiness === "warning" && !printNotice) printNotice = "print_warning";
    }

    if (added === 0) {
      await run("DELETE FROM products WHERE design_id = ?", designId);
      await run("DELETE FROM designs WHERE id = ?", designId);
      await audit(user, "design.import_group", "design", slug, `échec · ${failed} fichier(s) ignoré(s) · ${category}`);
      redirect(`/admin/import?error=file&failed=${failed}`);
    }

    await audit(
      user,
      "design.import_group",
      "design",
      slug,
      `${added} image(s) · ${failed} ignoré(s) · ${category} · ${price} DZD · ${licenseConfirmed ? "published" : "draft (licence à confirmer)"}`,
    );
    const params = new URLSearchParams({ saved: String(added) });
    if (failed > 0) params.set("failed", String(failed));
    if (printNotice) params.set("notice", printNotice);
    redirect(`/admin/designs/${designId}?${params.toString()}`);
  }

  // ------------------------------------------------ one design per image
  let created = 0;
  let failed = 0;

  for (const file of files) {
    if (file.size > 10 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      failed += 1;
      continue;
    }
    const source = Buffer.from(await file.arrayBuffer());

    const preview = await designPreview(source);
    if (!preview) {
      failed += 1;
      continue;
    }

    const title = titleFromFilename(file.name);
    const baseSlug = slugify(title) || `design-${Date.now()}`;
    let slug = baseSlug;
    let n = 1;
    while (await get("SELECT id FROM designs WHERE slug = ?", slug)) slug = `${baseSlug}-${++n}`;

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800"><image href="data:image/webp;base64,${preview.webp.toString("base64")}" width="1200" height="800"/></svg>`;
    const active = licenseConfirmed ? 1 : 0;

    let designId = 0;
    try {
      await tx(async (tx) => {
        const res = await tx.get<{ id: number }>(
          `INSERT INTO designs (slug, title_fr, title_ar, title_en, category, palette, tags, svg, artist, license, is_original, popularity, is_active, image_source, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, 0, 0, ?, ?, CURRENT_TIMESTAMP)
           RETURNING id`,
          slug,
          title,
          title,
          title,
          category,
          JSON.stringify(preview.palette),
          svg,
          artist || null,
          licenseConfirmed ? "licensed" : "pending-verification",
          active,
          "upload",
        );
        designId = Number(res?.id ?? 0);
        await tx.run("INSERT INTO products (design_id, base_price, is_active) VALUES (?, ?, ?)", designId, price, active);
      });
    } catch {
      failed += 1;
      continue;
    }

    // Best-effort gallery photo: artwork first, then a looser mockup size.
    for (const kind of ["artwork", "mockup"] as const) {
      const photo = await addDesignImage({ designId, slug, kind, angle: "flat", source, makePrimary: true });
      if (photo.ok) break;
    }

    created += 1;
  }

  await audit(user, "design.bulk_import", "design", "-", `${created} créé(s) · ${failed} échoué(s) · ${category} · ${price} DZD`);
  const params = new URLSearchParams();
  if (created > 0) params.set("saved", String(created));
  if (failed > 0) params.set("failed", String(failed));
  if (created === 0) params.set("error", "file");
  redirect(`/admin/import?${params.toString()}`);
}

// ------------------------------------------------------------------ promo codes

export async function addPromoAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const code = str(formData, "code", 30).toUpperCase();
  const percent = num(formData, "percent");
  if (!code || percent == null || percent <= 0 || percent > 90) redirect("/admin/settings?error=promo");
  await run("INSERT INTO promo_codes (code, percent, is_active) VALUES (?, ?, 1) ON CONFLICT(code) DO UPDATE SET percent = excluded.percent, is_active = 1", code, Math.round(percent));
  await audit(user, "promo.add", "promo", code, String(percent));
  redirect("/admin/settings?saved=1");
}

export async function togglePromoAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const code = str(formData, "code", 30);
  await run("UPDATE promo_codes SET is_active = CASE is_active WHEN 1 THEN 0 ELSE 1 END WHERE code = ?", code);
  await audit(user, "promo.toggle", "promo", code);
  redirect("/admin/settings?saved=1");
}
