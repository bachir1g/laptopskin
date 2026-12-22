"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatDZD } from "@/lib/money";
import { normalizeAlgerianPhone } from "@/lib/phone";
import { COVERAGE_LABELS } from "@/lib/print";
import { useCart } from "./providers";
import { DesignArt } from "@/components/ui/design-visual";
import { Bag, CircleCheck, CreditCard, Info, MapPin, Shield, Truck, Wallet } from "@/components/ui/icons";

export type CheckoutWilaya = {
  code: number;
  name: string;
  homeFee: number | null;
  officeFee: number | null;
  etaMin: number;
  etaMax: number;
  hasHome: boolean;
  hasOffice: boolean;
};

export type CheckoutPayments = { cod: boolean; baridimob: boolean; ccp: boolean };

export function CheckoutForm({
  locale,
  dict,
  wilayas,
  communes,
  payments,
}: {
  locale: Locale;
  dict: Dictionary;
  wilayas: CheckoutWilaya[];
  communes: { wilayaCode: number; name: string }[];
  payments: CheckoutPayments;
}) {
  const router = useRouter();
  const { items, subtotal, promo, clear, ready } = useCart();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    phone2: "",
    email: "",
    wilaya: "",
    commune: "",
    address: "",
    note: "",
    delivery: "home" as "home" | "office",
    payment: payments.cod ? "cod" : payments.baridimob ? "baridimob" : payments.ccp ? "ccp" : "cod",
    confirm: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [promoPercent, setPromoPercent] = useState<number | null>(null);

  useEffect(() => {
    if (!promo) return;
    fetch(`/api/promo?code=${encodeURIComponent(promo)}`)
      .then((r) => r.json())
      .then((data: { valid: boolean; percent?: number }) => setPromoPercent(data.valid ? (data.percent ?? null) : null))
      .catch(() => setPromoPercent(null));
  }, [promo]);

  const wilaya = wilayas.find((w) => String(w.code) === form.wilaya) ?? null;
  const deliveryFee = !wilaya ? null : form.delivery === "home" ? wilaya.homeFee : wilaya.officeFee;
  const discount = promoPercent ? Math.round((subtotal * promoPercent) / 100) : 0;
  const total = subtotal - discount + (deliveryFee ?? 0);
  const communeOptions = useMemo(
    () => (wilaya ? communes.filter((c) => c.wilayaCode === wilaya.code) : []),
    [communes, wilaya],
  );

  const covLabel = (key: string) => {
    const l = COVERAGE_LABELS[key];
    return l ? l[locale] : key;
  };

  const set = (key: keyof typeof form, value: string | boolean) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = dict.checkout.requiredField;
    if (!normalizeAlgerianPhone(form.phone)) e.phone = dict.checkout.invalidPhone;
    if (form.phone2.trim() && !normalizeAlgerianPhone(form.phone2)) e.phone2 = dict.checkout.invalidPhone;
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = dict.checkout.requiredField;
    if (!form.wilaya) e.wilaya = dict.checkout.requiredField;
    if (form.commune.trim().length < 2) e.commune = dict.checkout.requiredField;
    if (form.address.trim().length < 5) e.address = dict.checkout.requiredField;
    if (!form.confirm) e.confirm = dict.checkout.requiredField;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setServerError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          phone2: form.phone2 || undefined,
          email: form.email || undefined,
          wilayaCode: Number(form.wilaya),
          commune: form.commune,
          address: form.address,
          deliveryNote: form.note || undefined,
          deliveryMethod: form.delivery,
          paymentMethod: form.payment,
          promoCode: promo || undefined,
          locale,
          confirmModel: form.confirm,
          items: items.map((i) => ({
            kind: i.kind,
            productId: i.productId,
            modelId: i.modelId,
            coverage: i.coverage,
            materialId: i.materialId,
            quantity: i.quantity,
            customText: i.customText,
            artworkPath: i.artworkPath,
          })),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; reference?: string; accessToken?: string; error?: string; field?: string };
      if (res.ok && data.ok && data.reference && data.accessToken) {
        clear();
        router.push(`/${locale}/order/${data.reference}?access=${data.accessToken}`);
        return;
      }
      const message =
        data.error === "invalid_phone"
          ? dict.checkout.invalidPhone
          : data.error === "payment_unavailable"
            ? dict.checkout.instructionsUnavailable
            : data.error === "confirm_required"
              ? dict.checkout.itemConfirm
              : dict.checkout.serverError;
      setServerError(message);
      if (data.field) setErrors((e) => ({ ...e, [data.field!]: message }));
    } catch {
      setServerError(dict.checkout.serverError);
    } finally {
      setSubmitting(false);
    }
  };

  if (ready && items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <Bag size={32} className="text-muted" />
        <p className="text-sm text-muted">{dict.cart.empty}</p>
        <Link href={`/${locale}/shop`} className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white">
          {dict.cart.emptyCta}
        </Link>
      </div>
    );
  }

  const fieldClass = "h-11 w-full rounded-xl border border-ink/15 bg-white px-3.5 text-sm outline-none transition-colors focus:border-ink";
  const errClass = "mt-1 text-[11px] font-medium text-danger";

  const paymentOptions: { key: "cod" | "baridimob" | "ccp" | "cib" | "edahabia"; enabled: boolean; hint: string }[] = [
    { key: "cod", enabled: payments.cod, hint: payments.cod ? dict.checkout.codHint : dict.checkout.codDisabled },
    { key: "baridimob", enabled: payments.baridimob, hint: payments.baridimob ? dict.paymentStatuses.awaiting_verification : dict.checkout.instructionsUnavailable },
    { key: "ccp", enabled: payments.ccp, hint: payments.ccp ? dict.paymentStatuses.awaiting_verification : dict.checkout.instructionsUnavailable },
    { key: "cib", enabled: false, hint: dict.checkout.onlineUnavailable },
    { key: "edahabia", enabled: false, hint: dict.checkout.onlineUnavailable },
  ];

  return (
    <form onSubmit={submit} noValidate>
      <div className="grid gap-8 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-ink/10 bg-white/60 p-4 md:p-5">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold"><Wallet size={16} /> {dict.checkout.contact}</h2>
            <p className="mt-1 text-[11.5px] text-muted">{dict.checkout.guestNote}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="co-name" className="text-[12px] font-medium">{dict.checkout.fullName} *</label>
                <input id="co-name" value={form.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" className={fieldClass} />
                {errors.name ? <p className={errClass}>{errors.name}</p> : null}
              </div>
              <div>
                <label htmlFor="co-phone" className="text-[12px] font-medium">{dict.checkout.phone} *</label>
                <input id="co-phone" value={form.phone} onChange={(e) => set("phone", e.target.value)} onBlur={() => form.phone && setErrors((er) => ({ ...er, phone: normalizeAlgerianPhone(form.phone) ? "" : dict.checkout.invalidPhone }))} type="tel" inputMode="tel" dir="ltr" placeholder="0551 23 45 67" autoComplete="tel" className={fieldClass} />
                {errors.phone ? <p className={errClass}>{errors.phone}</p> : <p className="mt-1 text-[10.5px] text-muted">{dict.checkout.phoneHint}</p>}
              </div>
              <div>
                <label htmlFor="co-phone2" className="text-[12px] font-medium">{dict.checkout.phone2} <span className="text-muted">({dict.common.optional})</span></label>
                <input id="co-phone2" value={form.phone2} onChange={(e) => set("phone2", e.target.value)} type="tel" inputMode="tel" dir="ltr" className={fieldClass} />
                {errors.phone2 ? <p className={errClass}>{errors.phone2}</p> : null}
              </div>
              <div>
                <label htmlFor="co-email" className="text-[12px] font-medium">{dict.checkout.email} <span className="text-muted">({dict.common.optional})</span></label>
                <input id="co-email" value={form.email} onChange={(e) => set("email", e.target.value)} type="email" dir="ltr" autoComplete="email" className={fieldClass} />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white/60 p-4 md:p-5">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold"><MapPin size={16} /> {dict.checkout.shippingAddress}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="co-wilaya" className="text-[12px] font-medium">{dict.checkout.wilaya} *</label>
                <select
                  id="co-wilaya"
                  value={form.wilaya}
                  onChange={(e) => {
                    const w = wilayas.find((x) => String(x.code) === e.target.value);
                    setForm((f) => ({ ...f, wilaya: e.target.value, commune: "", delivery: w && !w.hasHome ? "office" : "home" }));
                    setErrors((er) => ({ ...er, wilaya: "" }));
                  }}
                  className={fieldClass}
                >
                  <option value="">{dict.checkout.chooseWilaya}</option>
                  {wilayas.map((w) => (
                    <option key={w.code} value={w.code}>{String(w.code).padStart(2, "0")} - {w.name}</option>
                  ))}
                </select>
                {errors.wilaya ? <p className={errClass}>{errors.wilaya}</p> : null}
              </div>
              <div>
                <label htmlFor="co-commune" className="text-[12px] font-medium">{dict.checkout.commune} *</label>
                <input id="co-commune" value={form.commune} onChange={(e) => set("commune", e.target.value)} list="communes-list" autoComplete="address-level2" className={fieldClass} />
                <datalist id="communes-list">
                  {communeOptions.map((c) => (
                    <option key={c.name} value={c.name} />
                  ))}
                </datalist>
                {errors.commune ? <p className={errClass}>{errors.commune}</p> : null}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="co-address" className="text-[12px] font-medium">{dict.checkout.address} *</label>
                <textarea id="co-address" value={form.address} onChange={(e) => set("address", e.target.value)} rows={2} placeholder={dict.checkout.addressPlaceholder} autoComplete="street-address" className="w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-ink" />
                {errors.address ? <p className={errClass}>{errors.address}</p> : null}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="co-note" className="text-[12px] font-medium">{dict.checkout.deliveryNote} <span className="text-muted">({dict.common.optional})</span></label>
                <input id="co-note" value={form.note} onChange={(e) => set("note", e.target.value)} className={fieldClass} />
              </div>
            </div>

            {wilaya ? (
              <div className="mt-4">
                <p className="text-[12px] font-medium">{dict.checkout.deliveryMethod}</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {wilaya.hasHome ? (
                    <DeliveryOption
                      active={form.delivery === "home"}
                      onClick={() => set("delivery", "home")}
                      title={dict.checkout.home}
                      fee={wilaya.homeFee}
                      eta={`${wilaya.etaMin}-${wilaya.etaMax}`}
                      locale={locale}
                      dict={dict}
                    />
                  ) : null}
                  {wilaya.hasOffice ? (
                    <DeliveryOption
                      active={form.delivery === "office"}
                      onClick={() => set("delivery", "office")}
                      title={dict.checkout.office}
                      fee={wilaya.officeFee}
                      eta={`${wilaya.etaMin}-${wilaya.etaMax}`}
                      locale={locale}
                      dict={dict}
                    />
                  ) : null}
                </div>
              </div>
            ) : (
              <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-muted"><Info size={13} /> {dict.checkout.chooseDelivery}</p>
            )}
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white/60 p-4 md:p-5">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold"><CreditCard size={16} /> {dict.checkout.payment}</h2>
            <div className="mt-3 space-y-2">
              {paymentOptions.map((p) => (
                <label
                  key={p.key}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${
                    !p.enabled
                      ? "cursor-not-allowed border-ink/8 opacity-55"
                      : form.payment === p.key
                        ? "border-ink bg-ink/[0.03]"
                        : "border-ink/15 bg-white hover:border-ink/40"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value={p.key}
                    checked={form.payment === p.key}
                    disabled={!p.enabled}
                    onChange={() => set("payment", p.key)}
                    className="mt-0.5 accent-[#101418]"
                  />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 text-[13px] font-semibold">
                      {dict.paymentMethods[p.key]}
                      {!p.enabled ? <span className="rounded-full bg-ink/8 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-muted">{dict.common.comingSoon}</span> : null}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">{p.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-3 lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-2xl border border-ink/10 bg-white/60 p-4">
            <h2 className="text-[13.5px] font-semibold">{dict.checkout.orderSummary}</h2>
            <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto">
              {items.map((item) => (
                <li key={item.key} className="flex items-center gap-2.5">
                  <div className="w-12 shrink-0 overflow-hidden rounded-lg border border-ink/10">
                    {item.svg ? <DesignArt svg={item.svg} alt="" className="aspect-[4/3]" /> : <div className="grid aspect-[4/3] place-items-center bg-paper-2 text-[8px] text-muted">IMG</div>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-semibold">{item.title} × {item.quantity}</p>
                    <p className="truncate text-[10.5px] text-muted">{item.modelLabel} · {covLabel(item.coverage)}</p>
                  </div>
                  <p className="text-[12px] font-semibold">{formatDZD(item.unitPrice * item.quantity, locale)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1.5 border-t border-ink/10 pt-3 text-[12.5px]">
              <div className="flex justify-between"><dt className="text-muted">{dict.common.subtotal}</dt><dd className="font-medium">{formatDZD(subtotal, locale)}</dd></div>
              {discount > 0 ? <div className="flex justify-between text-success"><dt>{dict.common.discount} ({promo})</dt><dd className="font-medium">-{formatDZD(discount, locale)}</dd></div> : null}
              <div className="flex justify-between">
                <dt className="text-muted">{dict.checkout.deliveryFee}</dt>
                <dd className="font-medium">{deliveryFee == null ? "—" : deliveryFee === 0 ? dict.common.free : formatDZD(deliveryFee, locale)}</dd>
              </div>
              <div className="flex justify-between border-t border-ink/10 pt-2 text-[15px] font-bold"><dt>{dict.common.total}</dt><dd>{formatDZD(total, locale)}</dd></div>
            </dl>
            {wilaya ? <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted"><Truck size={13} /> {dict.checkout.eta.replace("{min}", String(wilaya.etaMin)).replace("{max}", String(wilaya.etaMax))}</p> : null}
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-ink/10 bg-white/60 p-3.5 text-[12px] leading-relaxed">
            <input type="checkbox" checked={form.confirm} onChange={(e) => set("confirm", e.target.checked)} className="mt-0.5 accent-[#101418]" />
            <span>
              {dict.checkout.itemConfirm}
              {errors.confirm ? <span className="mt-1 block text-[11px] font-medium text-danger">{errors.confirm}</span> : null}
            </span>
          </label>

          {serverError ? <p className="rounded-xl bg-danger/8 px-3 py-2 text-[12px] font-medium text-danger">{serverError}</p> : null}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-semibold text-white transition-colors hover:bg-ink-2 disabled:opacity-50"
          >
            <CircleCheck size={17} />
            {submitting ? dict.checkout.placing : dict.checkout.placeOrder}
          </button>
          <p className="flex items-center justify-center gap-1.5 text-[10.5px] text-muted"><Shield size={12} /> {dict.checkout.secureNote}</p>
          <p className="text-center text-[10px] leading-relaxed text-muted">{dict.checkout.termsNote}</p>
        </aside>
      </div>
    </form>
  );
}

function DeliveryOption({
  active,
  onClick,
  title,
  fee,
  eta,
  locale,
  dict,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  fee: number | null;
  eta: string;
  locale: Locale;
  dict: Dictionary;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-xl border p-3 text-start transition-colors ${active ? "border-ink bg-ink text-white" : "border-ink/15 bg-white hover:border-ink/40"}`}
    >
      <span className="flex items-center justify-between gap-2 text-[12.5px] font-semibold">
        {title}
        <span className={active ? "text-lime" : ""}>{fee == null ? "—" : fee === 0 ? dict.common.free : formatDZD(fee, locale)}</span>
      </span>
      <span className={`mt-0.5 block text-[10.5px] ${active ? "text-white/60" : "text-muted"}`}>
        {dict.checkout.eta.replace("{min}", eta.split("-")[0]).replace("{max}", eta.split("-")[1])}
      </span>
    </button>
  );
}
