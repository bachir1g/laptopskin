import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getSettings } from "@/lib/db";
import { getOrderByReference, getOrderItems, getOrderEvents, getOrderPayment } from "@/lib/orders";
import { getAdminSession, getCustomerSession } from "@/lib/auth";
import { formatDZD, formatDate } from "@/lib/money";
import { displayPhone } from "@/lib/phone";
import { COVERAGE_LABELS } from "@/lib/print";
import { ORDER_STEPS, ORDER_STATUS_TONE } from "@/lib/status";
import { Badge } from "@/components/ui/badge";
import { DesignArt } from "@/components/ui/design-visual";
import { PaymentReceiptForm } from "@/components/store/payment-receipt-form";
import { CircleCheck, Clock, Copy, MapPin, Package, Shield, Truck, Wallet, Check } from "@/components/ui/icons";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; reference: string }>;
  searchParams: Promise<{ access?: string }>;
}) {
  const { locale: raw, reference } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const { access } = await searchParams;
  const dict = getDictionary(locale);
  const L = (p: string) => `/${locale}${p}`;

  const order = await getOrderByReference(reference);
  if (!order) notFound();

  const admin = await getAdminSession();
  const customer = await getCustomerSession();
  const allowed =
    !!admin ||
    access === order.access_token ||
    !!(customer && (order.account_id === customer.id || (customer.phone && order.phone === customer.phone)));

  if (!allowed) {
    return (
      <div className="container-page flex flex-col items-center gap-3 py-20 text-center">
        <Shield size={30} className="text-muted" />
        <h1 className="text-xl font-semibold">{dict.order.notFound}</h1>
        <p className="max-w-md text-[13px] text-muted">{dict.order.accessNote}</p>
        <Link href={L("/track")} className="mt-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white">
          {dict.track.title}
        </Link>
      </div>
    );
  }

  const [items, events, payment, settings] = await Promise.all([
    getOrderItems(order.id),
    getOrderEvents(order.id),
    getOrderPayment(order.id),
    getSettings(),
  ]);
  const instructions =
    order.payment_method === "baridimob"
      ? settings.payment_baridimob
      : order.payment_method === "ccp"
        ? settings.payment_ccp
        : "";
  const stepIndex = ORDER_STEPS.indexOf(order.status as (typeof ORDER_STEPS)[number]);
  const covLabel = (key: string) => {
    const l = COVERAGE_LABELS[key];
    return l ? l[locale] : key;
  };

  return (
    <div className="container-page max-w-3xl py-8 md:py-12">
      <div className="flex flex-col items-center text-center">
        <span className="grid size-14 place-items-center rounded-full bg-lime/30 text-lime-ink">
          <CircleCheck size={28} />
        </span>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight md:text-3xl">{dict.order.confirmationTitle}</h1>
        <p className="mt-1.5 max-w-lg text-[13px] text-muted">
          {dict.order.thankYou.replace("{name}", order.customer_name.split(" ")[0] ?? order.customer_name).replace("{ref}", order.reference)}
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <Badge tone={ORDER_STATUS_TONE[order.status] ?? "neutral"}>{dict.statuses[order.status as keyof typeof dict.statuses] ?? order.status}</Badge>
          <span className="text-[11px] text-muted">{formatDate(order.created_at, locale)}</span>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-ink/10 bg-white/60 p-4">
        <p className="flex items-start gap-2 text-[12.5px] leading-relaxed text-muted">
          <Clock size={15} className="mt-0.5 shrink-0 text-clay-deep" />
          {dict.order.pendingNote}
        </p>
        {order.payment_status !== "paid" ? (
          <p className="mt-2 flex items-start gap-2 text-[12.5px] leading-relaxed text-muted">
            <Wallet size={15} className="mt-0.5 shrink-0 text-clay-deep" />
            {dict.order.notPaidNote}
          </p>
        ) : null}
      </div>

      {order.status === "cancelled" ? (
        <div className="mt-4 rounded-2xl border border-danger/25 bg-danger/5 p-4 text-[13px] font-medium text-danger">
          {dict.statuses.cancelled}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-ink/10 bg-white/60 p-4">
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-semibold">{dict.track.timeline}</p>
            <p className="text-[11px] text-muted">
              {dict.common.step} {Math.max(stepIndex + 1, 1)}/{ORDER_STEPS.length}
            </p>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/8">
            <div className="h-full rounded-full bg-ink transition-all" style={{ width: `${Math.max(((stepIndex + 1) / ORDER_STEPS.length) * 100, 5)}%` }} />
          </div>
          <ol className="mt-3 grid grid-cols-2 gap-1 text-[11px] sm:grid-cols-3">
            {ORDER_STEPS.map((s, i) => (
              <li key={s} className={`flex items-center gap-1.5 ${i <= stepIndex ? "font-medium text-ink" : "text-muted"}`}>
                {i <= stepIndex ? <Check size={12} className="text-success" /> : <span className="size-1.5 rounded-full bg-ink/20" />}
                {dict.statuses[s as keyof typeof dict.statuses]}
              </li>
            ))}
          </ol>
        </div>
      )}

      <section className="mt-6 rounded-2xl border border-ink/10 bg-white/60 p-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-[13.5px] font-semibold"><Package size={15} /> {dict.order.items}</h2>
          <span className="text-[11px] text-muted">{order.reference}</span>
        </div>
        <ul className="mt-3 divide-y divide-ink/8">
          {items.map((item) => (
            <li key={item.id} className="flex gap-3 py-3">
              <div className="w-16 shrink-0 overflow-hidden rounded-lg border border-ink/10 bg-paper-2">
                {item.design_svg ? (
                  <DesignArt svg={item.design_svg} alt={item.design_title} className="aspect-[4/3]" />
                ) : (
                  <div className="grid aspect-[4/3] place-items-center text-[9px] text-muted">IMG</div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold">{item.design_title} × {item.quantity}</p>
                <p className="truncate text-[11px] text-muted">{item.model_label}</p>
                <p className="text-[11px] text-muted">{covLabel(item.coverage)} · {item.material_name}{item.custom_text ? ` · “${item.custom_text}”` : ""}</p>
              </div>
              <p className="shrink-0 text-[12.5px] font-semibold">{formatDZD(item.line_total, locale)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-2 space-y-1 border-t border-ink/10 pt-3 text-[12px]">
          <div className="flex justify-between"><dt className="text-muted">{dict.common.subtotal}</dt><dd>{formatDZD(order.subtotal, locale)}</dd></div>
          {order.discount > 0 ? <div className="flex justify-between text-success"><dt>{dict.common.discount}</dt><dd>-{formatDZD(order.discount, locale)}</dd></div> : null}
          <div className="flex justify-between"><dt className="text-muted">{dict.checkout.deliveryFee}</dt><dd>{order.delivery_fee === 0 ? dict.common.free : formatDZD(order.delivery_fee, locale)}</dd></div>
          <div className="flex justify-between pt-1 text-[14px] font-bold"><dt>{dict.common.total}</dt><dd>{formatDZD(order.total, locale)}</dd></div>
        </dl>
      </section>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-ink/10 bg-white/60 p-4">
          <h2 className="flex items-center gap-2 text-[13px] font-semibold"><MapPin size={15} /> {dict.order.deliveryAddress}</h2>
          <p className="mt-2 text-[12.5px] font-medium">{order.customer_name}</p>
          <p className="text-[12px] text-muted" dir="ltr">{displayPhone(order.phone)}</p>
          <p className="mt-1 text-[12px] leading-relaxed text-muted">
            {order.address}, {order.commune}, {order.wilaya_name} ({String(order.wilaya_code).padStart(2, "0")})
          </p>
          <p className="mt-1 flex items-center gap-1 text-[11.5px] text-muted">
            <Truck size={13} /> {order.delivery_method === "home" ? dict.checkout.home : dict.checkout.office}
          </p>
          {order.tracking_number ? (
            <p className="mt-1 flex items-center gap-1 text-[11.5px] text-muted">
              <Copy size={12} /> {dict.order.trackingNumber}: <b dir="ltr">{order.tracking_number}</b>
            </p>
          ) : null}
        </section>

        <section className="rounded-2xl border border-ink/10 bg-white/60 p-4">
          <h2 className="flex items-center gap-2 text-[13px] font-semibold"><Wallet size={15} /> {dict.order.paymentMethod}</h2>
          <p className="mt-2 text-[12.5px] font-medium">{dict.paymentMethods[order.payment_method as keyof typeof dict.paymentMethods]}</p>
          <p className="mt-0.5 text-[11.5px] text-muted">
            {dict.order.paymentStatus}: <b className="text-ink">{dict.paymentStatuses[order.payment_status as keyof typeof dict.paymentStatuses] ?? order.payment_status}</b>
          </p>
          {order.promo_code ? <p className="mt-1 text-[11.5px] text-muted">{dict.common.discount}: {order.promo_code}</p> : null}
          {payment?.reference ? <p className="mt-1 text-[11.5px] text-muted">Tx: <span dir="ltr">{payment.reference}</span></p> : null}
        </section>
      </div>

      {(order.payment_method === "baridimob" || order.payment_method === "ccp") && order.payment_status !== "paid" ? (
        <section className="mt-4 rounded-2xl border border-ink/10 bg-white/60 p-4">
          <h2 className="text-[13px] font-semibold">{dict.paymentMethods[order.payment_method as "baridimob" | "ccp"]}</h2>
          {instructions ? (
            <p className="mt-2 whitespace-pre-line rounded-xl bg-paper-2 p-3 text-[12px] leading-relaxed" dir="auto">{instructions}</p>
          ) : (
            <p className="mt-2 text-[12px] text-muted">{dict.checkout.instructionsUnavailable}</p>
          )}
          <p className="mt-2 text-[11px] text-muted">{dict.order.reference}: <b className="text-ink">{order.reference}</b></p>
          {order.payment_status === "awaiting_verification" ? (
            <p className="mt-3 flex items-center gap-2 rounded-xl bg-warning/10 px-3 py-2.5 text-[12px] font-medium text-warning">
              <Clock size={15} /> {dict.paymentStatuses.awaiting_verification}
            </p>
          ) : instructions ? (
            <PaymentReceiptForm reference={order.reference} access={access ?? order.access_token} dict={dict} />
          ) : null}
        </section>
      ) : null}

      {order.admin_note ? (
        <div className="mt-4 rounded-2xl border border-clay/30 bg-clay/8 p-4 text-[12.5px]">
          <p className="font-semibold">{dict.order.adminNote}</p>
          <p className="mt-1 text-muted">{order.admin_note}</p>
        </div>
      ) : null}

      {events.length > 0 ? (
        <section className="mt-4 rounded-2xl border border-ink/10 bg-white/60 p-4">
          <h2 className="text-[13px] font-semibold">{dict.admin.timeline}</h2>
          <ul className="mt-2 space-y-2">
            {events.map((e) => (
              <li key={e.id} className="flex items-start gap-2 text-[11.5px]">
                <span className="mt-1 size-1.5 shrink-0 rounded-full bg-ink/40" />
                <span className="min-w-0">
                  <span className="font-medium">{dict.statuses[e.status as keyof typeof dict.statuses] ?? e.status}</span>
                  {e.note ? <span className="text-muted"> · {e.note}</span> : null}
                  <span className="block text-[10px] text-muted">{formatDate(e.created_at, locale)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Link href={L(`/track?ref=${encodeURIComponent(order.reference)}`)} className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white">
          {dict.order.trackCta}
        </Link>
        <Link href={L("/shop")} className="inline-flex h-11 items-center rounded-full border border-ink/20 px-5 text-sm font-medium">
          {dict.cart.continueShopping}
        </Link>
      </div>
      <p className="mt-4 text-center text-[10.5px] text-muted">{dict.order.accessNote}</p>
    </div>
  );
}
