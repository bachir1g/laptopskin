import path from "node:path";
import { all, get, getSettings, run, tx } from "./db";
import { normalizeAlgerianPhone } from "./phone";
import { buildPrintSpec, type TemplateCoverage } from "./print";
import { randomToken } from "./auth";
import { CUSTOM_BASE_PRICE } from "./pricing";
import { mediaExists } from "./media-storage";

export { CUSTOM_BASE_PRICE };

export type OrderItemInput = {
  kind: "product" | "custom";
  productId?: number;
  modelId: number;
  coverage: string;
  materialId: number;
  quantity: number;
  customText?: string;
  artworkPath?: string;
};

export type CreateOrderInput = {
  name: string;
  phone: string;
  phone2?: string;
  email?: string;
  wilayaCode: number;
  commune: string;
  address: string;
  deliveryNote?: string;
  deliveryMethod: "home" | "office";
  paymentMethod: "cod" | "baridimob" | "ccp" | "cib" | "edahabia";
  items: OrderItemInput[];
  promoCode?: string;
  locale: string;
  confirmModel: boolean;
  accountId?: number;
};

export type OrderResult =
  | { ok: true; reference: string; accessToken: string; total: number }
  | { ok: false; error: string; field?: string };

const UPLOAD_PATH_RE = /^uploads\/[A-Za-z0-9._-]+$/;

export function uploadsDir(): string {
  return path.join(process.env.DATA_DIR || path.join(process.cwd(), "storage"), "uploads");
}

export function privateDir(): string {
  return path.join(process.env.DATA_DIR || path.join(process.cwd(), "storage"), "private");
}

export async function createOrder(input: CreateOrderInput): Promise<OrderResult> {
  const settings = await getSettings();

  const name = (input.name ?? "").trim();
  if (name.length < 2 || name.length > 80) return { ok: false, error: "invalid_name", field: "name" };

  const phone = normalizeAlgerianPhone(input.phone ?? "");
  if (!phone) return { ok: false, error: "invalid_phone", field: "phone" };
  const phone2 = input.phone2?.trim() ? normalizeAlgerianPhone(input.phone2) : null;
  if (input.phone2?.trim() && !phone2) return { ok: false, error: "invalid_phone", field: "phone2" };

  const email = (input.email ?? "").trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "invalid_email", field: "email" };

  const wilaya = await get<{
    code: number;
    name_fr: string;
    name_ar: string;
    home_fee: number | null;
    office_fee: number | null;
    has_home: number;
    has_office: number;
    is_active: number;
  }>("SELECT * FROM wilayas WHERE code = ?", input.wilayaCode);
  if (!wilaya || wilaya.is_active !== 1) return { ok: false, error: "invalid_wilaya", field: "wilayaCode" };

  if (input.deliveryMethod === "home" && wilaya.has_home !== 1) return { ok: false, error: "invalid_delivery_method", field: "deliveryMethod" };
  if (input.deliveryMethod === "office" && wilaya.has_office !== 1) return { ok: false, error: "invalid_delivery_method", field: "deliveryMethod" };

  const commune = (input.commune ?? "").trim();
  if (commune.length < 2 || commune.length > 80) return { ok: false, error: "invalid_commune", field: "commune" };

  const address = (input.address ?? "").trim();
  if (address.length < 5 || address.length > 220) return { ok: false, error: "invalid_address", field: "address" };

  const deliveryNote = (input.deliveryNote ?? "").trim().slice(0, 300);

  const paymentAvailable =
    input.paymentMethod === "cod"
      ? settings.cod_enabled === "1"
      : input.paymentMethod === "baridimob"
        ? !!settings.payment_baridimob
        : input.paymentMethod === "ccp"
          ? !!settings.payment_ccp
          : false;
  if (!paymentAvailable) return { ok: false, error: "payment_unavailable", field: "paymentMethod" };

  if (!input.confirmModel) return { ok: false, error: "confirm_required", field: "confirmModel" };

  if (!Array.isArray(input.items) || input.items.length === 0) return { ok: false, error: "empty_cart" };
  if (input.items.length > 15) return { ok: false, error: "too_many_items" };

  const coveragePrices = new Map(
    (await all<{ coverage: string; price_delta: number }>("SELECT coverage, price_delta FROM coverage_prices")).map((c) => [c.coverage, c.price_delta]),
  );

  type PreparedItem = {
    productId: number | null;
    designId: number | null;
    designTitle: string;
    designSvg: string | null;
    modelId: number;
    modelLabel: string;
    templateId: number;
    coverage: string;
    materialId: number;
    materialName: string;
    unitPrice: number;
    quantity: number;
    customText: string | null;
    artworkPath: string | null;
    printSpec: string;
    lineTotal: number;
  };

  const prepared: PreparedItem[] = [];

  for (const item of input.items) {
    const qty = Number(item.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) return { ok: false, error: "invalid_quantity" };

    const model = await get<{ id: number; name: string; brand: string }>(
      `SELECT m.id, m.name, b.name AS brand FROM laptop_models m JOIN brands b ON b.id = m.brand_id WHERE m.id = ? AND m.is_active = 1`,
      item.modelId,
    );
    if (!model) return { ok: false, error: "invalid_model" };

    const template = await get<{ id: number; version: string; status: string; source: string | null }>(
      "SELECT id, version, verification_status AS status, verification_source AS source FROM device_templates WHERE model_id = ? ORDER BY id DESC LIMIT 1",
      model.id,
    );
    if (!template) return { ok: false, error: "model_not_compatible" };

    const coverage = await get<TemplateCoverage>(
      `SELECT coverage, is_available, artwork_width_mm, artwork_height_mm, bleed_mm, safe_margin_mm, tolerance_mm
       FROM template_coverages WHERE template_id = ? AND coverage = ?`,
      template.id,
      item.coverage,
    );
    if (!coverage || coverage.is_available !== 1 || coverage.artwork_width_mm == null || coverage.artwork_height_mm == null) {
      return { ok: false, error: "coverage_unavailable" };
    }

    const material = await get<{ id: number; name_fr: string; finish: string; price_delta: number }>(
      "SELECT id, name_fr, finish, price_delta FROM materials WHERE id = ? AND is_active = 1",
      item.materialId,
    );
    if (!material) return { ok: false, error: "invalid_material" };

    let basePrice = CUSTOM_BASE_PRICE;
    let designId: number | null = null;
    let designTitle = "Design personnalisé";
    let designSvg: string | null = null;
    let productId: number | null = null;
    let artworkPath: string | null = null;
    const customText = (item.customText ?? "").trim().slice(0, 40) || null;

    if (item.kind === "product") {
      const product = await get<{ id: number; design_id: number; base_price: number; title: string; svg: string }>(
        `SELECT p.id, p.design_id, p.base_price, d.title_fr AS title, d.svg
         FROM products p JOIN designs d ON d.id = p.design_id
         WHERE p.id = ? AND p.is_active = 1 AND d.is_active = 1`,
        item.productId ?? -1,
      );
      if (!product) return { ok: false, error: "invalid_product" };
      basePrice = product.base_price;
      designId = product.design_id;
      designTitle = product.title;
      designSvg = product.svg;
      productId = product.id;
    } else {
      const raw = item.artworkPath ?? "";
      if (!UPLOAD_PATH_RE.test(raw)) return { ok: false, error: "artwork_missing" };
      if (!(await mediaExists(raw))) return { ok: false, error: "artwork_missing" };
      artworkPath = raw;
    }

    const spec = buildPrintSpec({
      templateId: template.id,
      templateVersion: template.version,
      templateStatus: template.status,
      templateSource: template.source,
      coverage,
      materialName: material.name_fr,
      finish: material.finish,
    });
    if (!spec) return { ok: false, error: "print_spec_missing" };

    const unitPrice = basePrice + (coveragePrices.get(item.coverage) ?? 0) + material.price_delta;
    prepared.push({
      productId,
      designId,
      designTitle,
      designSvg,
      modelId: model.id,
      modelLabel: `${model.brand} · ${model.name}`,
      templateId: template.id,
      coverage: item.coverage,
      materialId: material.id,
      materialName: material.name_fr,
      unitPrice,
      quantity: qty,
      customText,
      artworkPath,
      printSpec: JSON.stringify(spec),
      lineTotal: unitPrice * qty,
    });
  }

  const subtotal = prepared.reduce((n, i) => n + i.lineTotal, 0);

  let discount = 0;
  let promoCode: string | null = null;
  if (input.promoCode?.trim()) {
    const promo = await get<{ percent: number }>(
      "SELECT percent FROM promo_codes WHERE code = ? AND is_active = 1 AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)",
      input.promoCode.trim().toUpperCase(),
    );
    if (promo) {
      promoCode = input.promoCode.trim().toUpperCase();
      discount = Math.round((subtotal * promo.percent) / 100);
    } else {
      return { ok: false, error: "invalid_promo", field: "promoCode" };
    }
  }

  const threshold = Number(settings.free_shipping_threshold || 0);
  let deliveryFee = input.deliveryMethod === "home" ? wilaya.home_fee : wilaya.office_fee;
  if (deliveryFee == null) return { ok: false, error: "delivery_unavailable", field: "deliveryMethod" };
  if (threshold > 0 && subtotal >= threshold) deliveryFee = 0;

  const total = subtotal - discount + deliveryFee;
  const accessToken = randomToken(20);
  const reference = await nextReference();

  await tx(async (tx) => {
    const orderRow = await tx.get<{ id: number }>(
      `INSERT INTO orders (reference, access_token, status, payment_method, payment_status, customer_name, phone, phone2, email,
        wilaya_code, commune, address, delivery_method, delivery_note, subtotal, discount, delivery_fee, total, locale, promo_code, account_id)
       VALUES (?, ?, 'received', ?, 'unpaid', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       RETURNING id`,
      reference,
      accessToken,
      input.paymentMethod,
      name,
      phone,
      phone2,
      email || null,
      wilaya.code,
      commune,
      address,
      input.deliveryMethod,
      deliveryNote || null,
      subtotal,
      discount,
      deliveryFee,
      total,
      input.locale.slice(0, 5),
      promoCode,
      input.accountId ?? null,
    );
    const orderId = Number(orderRow?.id ?? 0);

    for (const item of prepared) {
      const itemRow = await tx.get<{ id: number }>(
        `INSERT INTO order_items (order_id, product_id, design_id, design_title, design_svg, model_id, model_label, template_id,
          coverage, material_id, material_name, unit_price, quantity, custom_text, artwork_path, print_spec, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         RETURNING id`,
        orderId,
        item.productId,
        item.designId,
        item.designTitle,
        item.designSvg,
        item.modelId,
        item.modelLabel,
        item.templateId,
        item.coverage,
        item.materialId,
        item.materialName,
        item.unitPrice,
        item.quantity,
        item.customText,
        item.artworkPath,
        item.printSpec,
        item.lineTotal,
      );
      await tx.run(
        "INSERT INTO print_jobs (order_item_id, template_id, coverage, artwork_path, print_spec) VALUES (?, ?, ?, ?, ?)",
        Number(itemRow?.id ?? 0),
        item.templateId,
        item.coverage,
        item.artworkPath,
        item.printSpec,
      );
    }

    await tx.run(
      "INSERT INTO payments (order_id, method, amount, status) VALUES (?, ?, ?, ?)",
      orderId,
      input.paymentMethod,
      total,
      input.paymentMethod === "cod" ? "unpaid" : "unpaid",
    );
    await tx.run(
      "INSERT INTO order_events (order_id, status, note, actor) VALUES (?, 'received', ?, 'store')",
      orderId,
      input.paymentMethod === "cod" ? "Cash on delivery" : "Manual payment selected",
    );
  });

  return { ok: true, reference, accessToken, total };
}

async function nextReference(): Promise<string> {
  const d = new Date();
  const date = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  for (let i = 0; i < 12; i++) {
    const ref = `LM-${date}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    if (!(await get("SELECT id FROM orders WHERE reference = ?", ref))) return ref;
  }
  throw new Error("Unable to generate order reference");
}

export type OrderRow = {
  id: number;
  reference: string;
  access_token: string;
  status: string;
  payment_method: string;
  payment_status: string;
  customer_name: string;
  phone: string;
  phone2: string | null;
  email: string | null;
  wilaya_code: number;
  wilaya_name: string | null;
  commune: string;
  address: string;
  delivery_method: string;
  delivery_note: string | null;
  subtotal: number;
  discount: number;
  delivery_fee: number;
  total: number;
  locale: string;
  promo_code: string | null;
  tracking_number: string | null;
  shipping_provider: string | null;
  admin_note: string | null;
  account_id: number | null;
  created_at: string;
  updated_at: string;
};

export async function getOrderByReference(reference: string): Promise<OrderRow | undefined> {
  return get<OrderRow>(
    `SELECT o.*, w.name_fr AS wilaya_name FROM orders o LEFT JOIN wilayas w ON w.code = o.wilaya_code WHERE o.reference = ?`,
    reference,
  );
}

export async function getOrderItems(orderId: number): Promise<{
  id: number;
  design_title: string;
  design_svg: string | null;
  model_label: string;
  coverage: string;
  material_name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  custom_text: string | null;
  artwork_path: string | null;
  print_spec: string | null;
  product_id: number | null;
}[]> {
  return all(
    `SELECT id, design_title, design_svg, model_label, coverage, material_name, unit_price, quantity, line_total, custom_text, artwork_path, print_spec, product_id
     FROM order_items WHERE order_id = ? ORDER BY id`,
    orderId,
  );
}

export async function getOrderEvents(orderId: number): Promise<{ id: number; status: string; note: string | null; actor: string | null; created_at: string }[]> {
  return all("SELECT id, status, note, actor, created_at FROM order_events WHERE order_id = ? ORDER BY id", orderId);
}

export async function getOrderPayment(orderId: number): Promise<{
  id: number;
  method: string;
  amount: number;
  status: string;
  reference: string | null;
  receipt_path: string | null;
  note: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
} | undefined> {
  return get("SELECT * FROM payments WHERE order_id = ? ORDER BY id DESC LIMIT 1", orderId);
}

export function canAccessOrder(order: OrderRow, access: string | undefined, admin: boolean, customerPhone?: string): boolean {
  if (admin) return true;
  if (access && access === order.access_token) return true;
  if (customerPhone && customerPhone === order.phone) return true;
  return false;
}
