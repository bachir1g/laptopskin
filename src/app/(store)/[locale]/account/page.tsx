import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { all, get } from "@/lib/db";
import { getCustomerSession } from "@/lib/auth";
import { formatDZD, formatDate } from "@/lib/money";
import { displayPhone } from "@/lib/phone";
import { ORDER_STATUS_TONE } from "@/lib/status";
import { Badge } from "@/components/ui/badge";
import { Package, User, ArrowRight, Logout, Heart, Sparkles } from "@/components/ui/icons";
import { loginAction, logoutAction, registerAction } from "./actions";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const dict = getDictionary(isLocale(locale) ? locale : "ar");
  return { title: dict.account.title };
}

export default async function AccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string; mode?: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const { error, mode } = await searchParams;
  const session = await getCustomerSession();
  const L = (p: string) => `/${locale}${p}`;

  if (!session) {
    return (
      <div className="container-page max-w-4xl py-10 md:py-14">
        <h1 className="text-3xl font-semibold tracking-tight">{dict.account.title}</h1>
        <p className="mt-1 text-[13px] text-muted">{dict.account.guestNote}</p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <form action={loginAction.bind(null, locale)} className="rounded-2xl border border-ink/10 bg-white/60 p-5">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold"><User size={16} /> {dict.account.loginTitle}</h2>
            <div className="mt-3 space-y-3">
              <label className="block text-[12px] font-medium">
                {dict.account.phone}
                <input name="phone" type="tel" dir="ltr" required placeholder="0551 23 45 67" className="mt-1 h-11 w-full rounded-xl border border-ink/15 bg-white px-3 text-sm" />
              </label>
              <label className="block text-[12px] font-medium">
                {dict.account.password}
                <input name="password" type="password" required className="mt-1 h-11 w-full rounded-xl border border-ink/15 bg-white px-3 text-sm" />
              </label>
            </div>
            {error === "credentials" && mode !== "register" ? <p className="mt-2 text-[11.5px] font-medium text-danger">{dict.account.invalidCredentials}</p> : null}
            <button type="submit" className="mt-4 h-11 w-full rounded-full bg-ink text-sm font-semibold text-white">{dict.account.loginCta}</button>
          </form>

          <form action={registerAction.bind(null, locale)} className="rounded-2xl border border-ink/10 bg-white/60 p-5">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold"><Sparkles size={16} /> {dict.account.registerTitle}</h2>
            <div className="mt-3 space-y-3">
              <label className="block text-[12px] font-medium">
                {dict.account.name}
                <input name="name" required minLength={2} className="mt-1 h-11 w-full rounded-xl border border-ink/15 bg-white px-3 text-sm" />
              </label>
              <label className="block text-[12px] font-medium">
                {dict.account.phone}
                <input name="phone" type="tel" dir="ltr" required placeholder="0551 23 45 67" className="mt-1 h-11 w-full rounded-xl border border-ink/15 bg-white px-3 text-sm" />
              </label>
              <label className="block text-[12px] font-medium">
                {dict.account.password}
                <input name="password" type="password" required minLength={8} className="mt-1 h-11 w-full rounded-xl border border-ink/15 bg-white px-3 text-sm" />
                <span className="mt-1 block text-[10.5px] font-normal text-muted">{dict.account.passwordMin}</span>
              </label>
            </div>
            {error === "exists" && mode === "register" ? <p className="mt-2 text-[11.5px] font-medium text-danger">{dict.account.phoneExists}</p> : null}
            {error === "fields" && mode === "register" ? <p className="mt-2 text-[11.5px] font-medium text-danger">{dict.account.requiredFields}</p> : null}
            <button type="submit" className="mt-4 h-11 w-full rounded-full bg-lime text-sm font-semibold text-ink">{dict.account.registerCta}</button>
          </form>
        </div>
      </div>
    );
  }

  const account = await get<{ id: number; name: string; phone: string; email: string | null }>(
    "SELECT id, name, phone, email FROM accounts WHERE id = ?",
    session.id,
  );
  if (!account) {
    return (
      <div className="container-page py-14 text-center">
        <p className="text-sm text-muted">{dict.errors.generic}</p>
      </div>
    );
  }
  const orders = await all<{ reference: string; status: string; total: number; created_at: string; items: number }>(
    `SELECT o.reference, o.status, o.total, o.created_at,
       (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS items
     FROM orders o WHERE o.phone = ? OR o.account_id = ? ORDER BY o.id DESC`,
    account.phone,
    account.id,
  );

  return (
    <div className="container-page max-w-4xl py-10 md:py-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{dict.account.welcome.replace("{name}", account.name)}</h1>
          <p className="mt-1 text-[12.5px] text-muted" dir="ltr">{displayPhone(account.phone)}</p>
        </div>
        <form action={logoutAction.bind(null, locale)}>
          <button type="submit" className="inline-flex h-10 items-center gap-2 rounded-full border border-ink/20 px-4 text-[12.5px] font-medium hover:border-ink">
            <Logout size={15} />
            {dict.account.logout}
          </button>
        </form>
      </div>

      <h2 className="mt-8 flex items-center gap-2 text-[15px] font-semibold"><Package size={17} /> {dict.account.orders}</h2>
      {orders.length === 0 ? (
        <div className="mt-3 rounded-2xl border border-dashed border-ink/20 bg-white/50 p-6 text-center text-[12.5px] text-muted">
          {dict.account.noOrders}
          <div className="mt-2">
            <Link href={L("/shop")} className="font-semibold text-ink underline underline-offset-4">{dict.cart.emptyCta}</Link>
          </div>
        </div>
      ) : (
        <ul className="mt-3 space-y-2">
          {orders.map((o) => (
            <li key={o.reference}>
              <Link href={L(`/order/${o.reference}`)} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-ink/10 bg-white/60 p-4 transition-colors hover:border-ink/30">
                <div>
                  <p className="text-[13px] font-semibold" dir="ltr">{o.reference}</p>
                  <p className="text-[11px] text-muted">{formatDate(o.created_at, locale)} · {o.items} {dict.order.items.toLowerCase()}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={ORDER_STATUS_TONE[o.status] ?? "neutral"}>{dict.statuses[o.status as keyof typeof dict.statuses] ?? o.status}</Badge>
                  <span className="text-[13px] font-bold">{formatDZD(o.total, locale)}</span>
                  <ArrowRight size={14} className="text-muted rtl:rotate-180" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link href={L("/custom")} className="flex items-center gap-3 rounded-2xl border border-ink/10 bg-white/60 p-4 hover:border-ink/30">
          <Sparkles size={18} className="text-clay-deep" />
          <div>
            <p className="text-[13px] font-semibold">{dict.custom.myDesigns}</p>
            <p className="text-[11px] text-muted">{dict.account.savedDesignsNote}</p>
          </div>
        </Link>
        <Link href={L("/wishlist")} className="flex items-center gap-3 rounded-2xl border border-ink/10 bg-white/60 p-4 hover:border-ink/30">
          <Heart size={18} className="text-clay-deep" />
          <div>
            <p className="text-[13px] font-semibold">{dict.common.wishlist}</p>
            <p className="text-[11px] text-muted">{dict.product.addToWishlist}</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
