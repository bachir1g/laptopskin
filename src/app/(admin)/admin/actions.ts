"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { get, run, tx, all } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { setAdminSession, clearSession } from "@/lib/auth";
import { requireAdmin, audit, slugify } from "@/lib/admin";
import { cutPathSvg } from "@/lib/print";
import { isSvgSafe } from "@/lib/upload";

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
  const user = get<{ id: number; username: string; password_hash: string; role: string }>(
    "SELECT id, username, password_hash, role FROM admin_users WHERE username = ?",
    username,
  );
  if (!user || !verifyPassword(password, user.password_hash)) {
    redirect("/admin/login?error=1");
  }
  await setAdminSession(user.id, user.username);
  audit({ id: user.id, username: user.username, role: user.role }, "auth.login", "admin", user.id);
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
  const row = get<{ password_hash: string }>("SELECT password_hash FROM admin_users WHERE id = ?", user.id);
  if (!row || !verifyPassword(current, row.password_hash)) redirect("/admin/settings?error=password");
  run("UPDATE admin_users SET password_hash = ? WHERE id = ?", hashPassword(next), user.id);
  audit(user, "auth.password", "admin", user.id);
  redirect("/admin/settings?saved=1");
}

// ------------------------------------------------------------------ orders

export async function updateOrderStatusAction(formData: FormData) {
  const user = await requireAdmin();
  const orderId = Number(formData.get("orderId"));
  const status = str(formData, "status", 40);
  const note = str(formData, "note", 300);
  const order = get<{ id: number }>("SELECT id FROM orders WHERE id = ?", orderId);
  if (!order || !ORDER_STATUSES.includes(status)) redirect("/admin/orders?error=1");
  run("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?", status, orderId);
  run("INSERT INTO order_events (order_id, status, note, actor) VALUES (?, ?, ?, 'admin')", orderId, status, note || null);
  audit(user, "order.status", "order", orderId, status);
  revalidatePath(`/admin/orders/${orderId}`);
  redirect(`/admin/orders/${orderId}?saved=1`);
}

export async function saveOrderNoteAction(formData: FormData) {
  const user = await requireAdmin();
  const orderId = Number(formData.get("orderId"));
  const note = str(formData, "adminNote", 500);
  run("UPDATE orders SET admin_note = ?, updated_at = datetime('now') WHERE id = ?", note || null, orderId);
  audit(user, "order.note", "order", orderId);
  redirect(`/admin/orders/${orderId}?saved=1`);
}

export async function saveOrderTrackingAction(formData: FormData) {
  const user = await requireAdmin();
  const orderId = Number(formData.get("orderId"));
  const tracking = str(formData, "trackingNumber", 80);
  const provider = str(formData, "shippingProvider", 80);
  run("UPDATE orders SET tracking_number = ?, shipping_provider = ?, updated_at = datetime('now') WHERE id = ?", tracking || null, provider || null, orderId);
  audit(user, "order.tracking", "order", orderId, `${provider} ${tracking}`);
  redirect(`/admin/orders/${orderId}?saved=1`);
}

export async function verifyPaymentAction(formData: FormData) {
  const user = await requireAdmin();
  const paymentId = Number(formData.get("paymentId"));
  const decision = str(formData, "decision", 20);
  const payment = get<{ id: number; order_id: number; status: string; method: string }>(
    "SELECT id, order_id, status, method FROM payments WHERE id = ?",
    paymentId,
  );
  if (!payment || (decision !== "paid" && decision !== "rejected")) redirect("/admin/payments?error=1");
  tx(() => {
    run("UPDATE payments SET status = ?, verified_by = ?, verified_at = datetime('now') WHERE id = ?", decision, user.username, paymentId);
    run("UPDATE orders SET payment_status = ?, updated_at = datetime('now') WHERE id = ?", decision, payment.order_id);
    run(
      "INSERT INTO order_events (order_id, status, note, actor) VALUES (?, (SELECT status FROM orders WHERE id = ?), ?, 'admin')",
      payment.order_id,
      payment.order_id,
      decision === "paid" ? `Paiement vérifié (${payment.method})` : `Paiement rejeté (${payment.method})`,
    );
  });
  audit(user, "payment.verify", "payment", paymentId, decision);
  redirect("/admin/payments?saved=1");
}

export async function setOrderPaymentStatusAction(formData: FormData) {
  const user = await requireAdmin();
  const orderId = Number(formData.get("orderId"));
  const status = str(formData, "paymentStatus", 30);
  if (!["unpaid", "awaiting_verification", "paid", "rejected", "refunded"].includes(status)) redirect("/admin/orders?error=1");
  run("UPDATE orders SET payment_status = ?, updated_at = datetime('now') WHERE id = ?", status, orderId);
  run("UPDATE payments SET status = ? WHERE order_id = ? AND id = (SELECT MAX(id) FROM payments WHERE order_id = ?)", status, orderId, orderId);
  audit(user, "payment.status", "order", orderId, status);
  redirect(`/admin/orders/${orderId}?saved=1`);
}

export async function updatePrintJobAction(formData: FormData) {
  const user = await requireAdmin();
  const jobId = Number(formData.get("jobId"));
  const status = str(formData, "status", 30);
  const qcStatus = str(formData, "qcStatus", 30);
  const qcNote = str(formData, "qcNote", 300);
  if (!["queued", "preflight", "printing", "cutting", "qc", "done", "failed"].includes(status)) redirect("/admin/production?error=1");
  run("UPDATE print_jobs SET status = ?, qc_status = ?, qc_note = ?, updated_at = datetime('now') WHERE id = ?", status, qcStatus || null, qcNote || null, jobId);
  audit(user, "printjob.status", "print_job", jobId, status);
  redirect("/admin/production?saved=1");
}

// ------------------------------------------------------------------ moderation

export async function moderateReviewAction(formData: FormData) {
  const user = await requireAdmin();
  const id = Number(formData.get("id"));
  const decision = str(formData, "decision", 20);
  if (decision !== "approved" && decision !== "rejected") redirect("/admin/reviews?error=1");
  run("UPDATE reviews SET status = ? WHERE id = ?", decision, id);
  audit(user, "review.moderate", "review", id, decision);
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
  run(`UPDATE ${table} SET status = ?, admin_note = ? WHERE id = ?`, status, note || null, id);
  audit(user, "request.status", kind, id, status);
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
    run(
      "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      key,
      value,
    );
  }
  audit(user, "settings.save", "settings");
  redirect("/admin/settings?saved=1");
}

export async function saveWilayaFeesAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const rows = all<{ code: number }>("SELECT code FROM wilayas");
  for (const { code } of rows) {
    const home = num(formData, `home_${code}`);
    const office = num(formData, `office_${code}`);
    const etaMin = num(formData, `eta_min_${code}`) ?? 2;
    const etaMax = num(formData, `eta_max_${code}`) ?? 5;
    const active = formData.get(`active_${code}`) ? 1 : 0;
    run(
      "UPDATE wilayas SET home_fee = ?, office_fee = ?, eta_min = ?, eta_max = ?, is_active = ? WHERE code = ?",
      home,
      office,
      Math.max(0, Math.floor(etaMin)),
      Math.max(1, Math.floor(etaMax)),
      active,
      code,
    );
  }
  audit(user, "shipping.save", "wilayas");
  redirect("/admin/shipping?saved=1");
}

export async function addAnnouncementAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const fr = str(formData, "messageFr", 200);
  const ar = str(formData, "messageAr", 200);
  const en = str(formData, "messageEn", 200);
  if (!fr || !ar) redirect("/admin/settings?error=announcement");
  run("INSERT INTO announcements (message_fr, message_ar, message_en, sort) VALUES (?, ?, ?, (SELECT COALESCE(MAX(sort), 0) + 1 FROM announcements))", fr, ar, en || null);
  audit(user, "announcement.add", "announcement");
  redirect("/admin/settings?saved=1");
}

export async function toggleAnnouncementAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const id = Number(formData.get("id"));
  run("UPDATE announcements SET is_active = CASE is_active WHEN 1 THEN 0 ELSE 1 END WHERE id = ?", id);
  audit(user, "announcement.toggle", "announcement", id);
  redirect("/admin/settings?saved=1");
}

export async function deleteAnnouncementAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const id = Number(formData.get("id"));
  run("DELETE FROM announcements WHERE id = ?", id);
  audit(user, "announcement.delete", "announcement", id);
  redirect("/admin/settings?saved=1");
}

// ------------------------------------------------------------------ catalog

export async function addBrandAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const name = str(formData, "name", 60);
  const accent = str(formData, "accent", 20) || "#101418";
  if (!name) redirect("/admin/catalog?error=brand");
  const slug = slugify(name);
  if (!slug || get("SELECT id FROM brands WHERE slug = ?", slug)) redirect("/admin/catalog?error=brand");
  run("INSERT INTO brands (slug, name, name_ar, accent, sort) VALUES (?, ?, ?, ?, (SELECT COALESCE(MAX(sort), 0) + 1 FROM brands))", slug, name, str(formData, "nameAr", 60) || null, accent);
  audit(user, "brand.add", "brand", slug);
  redirect("/admin/catalog?saved=1");
}

export async function addSeriesAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const brandId = Number(formData.get("brandId"));
  const name = str(formData, "name", 60);
  if (!brandId || !name) redirect("/admin/catalog?error=series");
  run("INSERT OR IGNORE INTO laptop_series (brand_id, slug, name) VALUES (?, ?, ?)", brandId, slugify(name), name);
  audit(user, "series.add", "brand", brandId, name);
  redirect("/admin/catalog?saved=1");
}

export async function addModelAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const brandId = Number(formData.get("brandId"));
  const seriesId = Number(formData.get("seriesId")) || null;
  const name = str(formData, "name", 80);
  if (!brandId || !name) redirect("/admin/catalog?error=model");
  const slug = slugify(`${get<{ name: string }>("SELECT name FROM brands WHERE id = ?", brandId)?.name ?? ""} ${name}`);
  if (!slug || get("SELECT id FROM laptop_models WHERE slug = ?", slug)) redirect("/admin/catalog?error=model");
  const res = run(
    `INSERT INTO laptop_models (brand_id, series_id, slug, name, product_number, model_identifier, screen_size, aliases, verification_status, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, '[]', 'pending', ?)`,
    brandId,
    seriesId,
    slug,
    name,
    str(formData, "productNumber", 60) || null,
    str(formData, "modelIdentifier", 60) || null,
    str(formData, "screenSize", 20) || null,
    str(formData, "notes", 300) || null,
  );
  audit(user, "model.add", "laptop_model", Number(res.lastInsertRowid), slug);
  redirect(`/admin/catalog/${Number(res.lastInsertRowid)}?saved=1`);
}

export async function saveTemplateAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const modelId = Number(formData.get("modelId"));
  const model = get<{ id: number }>("SELECT id FROM laptop_models WHERE id = ?", modelId);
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

  tx(() => {
    const existing = get<{ id: number }>("SELECT id FROM device_templates WHERE model_id = ? ORDER BY id DESC LIMIT 1", modelId);
    let templateId = existing?.id;
    if (templateId) {
      run(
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
      const res = run(
        `INSERT INTO device_templates (model_id, name, version, lid_width_mm, lid_height_mm, deck_width_mm, deck_height_mm,
          trackpad_width_mm, trackpad_height_mm, corner_radius_mm, verification_status, verification_source, verified_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
      templateId = Number(res.lastInsertRowid);
    }

    if (!templateId) throw new Error("template");
    for (const cov of COVERAGE_KEYS) {
      const on = formData.get(`cov_${cov}_on`) ? 1 : 0;
      const w = num(formData, `cov_${cov}_w`);
      const h = num(formData, `cov_${cov}_h`);
      const available = on && w != null && h != null ? 1 : 0;
      run(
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
      run("UPDATE device_templates SET cut_path_svg = ? WHERE id = ?", cutPathSvg(lidW, lidH), templateId);
    }
    run("UPDATE laptop_models SET verification_status = ? WHERE id = ?", status, modelId);
  });

  audit(user, "template.save", "laptop_model", modelId, status);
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
  run(
    "UPDATE products SET base_price = ?, compare_at_price = ?, badge = ?, is_featured = ?, is_active = ? WHERE id = ?",
    Math.round(basePrice),
    compareAt != null ? Math.round(compareAt) : null,
    str(formData, "badge", 30) || null,
    formData.get("featured") ? 1 : 0,
    formData.get("active") ? 1 : 0,
    productId,
  );
  run(
    "UPDATE designs SET is_active = ? WHERE id = (SELECT design_id FROM products WHERE id = ?)",
    formData.get("active") ? 1 : 0,
    productId,
  );
  audit(user, "product.save", "product", productId, String(basePrice));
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
  while (get("SELECT id FROM designs WHERE slug = ?", slug)) slug = `${baseSlug}-${++n}`;

  const palette = svg.match(/#[0-9a-fA-F]{6}/g)?.slice(0, 4) ?? [];
  tx(() => {
    const res = run(
      `INSERT INTO designs (slug, title_fr, title_ar, title_en, category, palette, tags, svg, artist, license, is_original, popularity)
       VALUES (?, ?, ?, ?, ?, ?, '[]', ?, ?, 'original', 1, 0)`,
      slug,
      titleFr,
      titleAr,
      titleEn,
      category,
      JSON.stringify([...new Set(palette)]),
      svg,
      str(formData, "artist", 60) || "Lamsa Studio",
    );
    run("INSERT INTO products (design_id, base_price) VALUES (?, ?)", Number(res.lastInsertRowid), Math.round(Math.max(0, price)));
  });
  audit(user, "design.add", "design", slug);
  redirect("/admin/designs?saved=1");
}

export async function archiveDesignAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const productId = Number(formData.get("productId"));
  run("UPDATE products SET is_active = 0 WHERE id = ?", productId);
  run("UPDATE designs SET is_active = 0 WHERE id = (SELECT design_id FROM products WHERE id = ?)", productId);
  audit(user, "product.archive", "product", productId);
  redirect("/admin/designs?saved=1");
}

export async function saveMaterialAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const id = Number(formData.get("id"));
  const delta = num(formData, "priceDelta") ?? 0;
  run("UPDATE materials SET price_delta = ?, is_active = ? WHERE id = ?", Math.round(delta), formData.get("active") ? 1 : 0, id);
  audit(user, "material.save", "material", id, String(delta));
  redirect("/admin/materials?saved=1");
}

export async function addMaterialAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const nameFr = str(formData, "nameFr", 60);
  const finish = str(formData, "finish", 30);
  if (!nameFr || !finish) redirect("/admin/materials?error=material");
  const slug = slugify(nameFr);
  if (get("SELECT id FROM materials WHERE slug = ?", slug)) redirect("/admin/materials?error=material");
  run(
    "INSERT INTO materials (slug, name_fr, name_ar, name_en, finish, price_delta, sort) VALUES (?, ?, ?, ?, ?, ?, (SELECT COALESCE(MAX(sort), 0) + 1 FROM materials))",
    slug,
    nameFr,
    str(formData, "nameAr", 60) || nameFr,
    str(formData, "nameEn", 60) || nameFr,
    finish,
    Math.round(num(formData, "priceDelta") ?? 0),
  );
  audit(user, "material.add", "material", slug);
  redirect("/admin/materials?saved=1");
}
