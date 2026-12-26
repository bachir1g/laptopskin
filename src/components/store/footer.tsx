import Link from "next/link";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { Logo } from "./logo";
import { NewsletterForm } from "./newsletter-form";
import { INSTALL_GUIDE, SIZING_GUIDE } from "@/lib/guides";
import { Facebook, Instagram, Mail, MapPin, Phone, Truck, ArrowRight } from "@/components/ui/icons";

export type FooterSettings = {
  whatsapp_number: string;
  support_phone: string;
  support_email: string;
  instagram_url: string;
  facebook_url: string;
  payment_baridimob: string;
  payment_ccp: string;
  cod_enabled: string;
  company_city: string;
  company_country: string;
};

export function Footer({
  locale,
  dict,
  settings,
  brands,
  categories = [],
}: {
  locale: Locale;
  dict: Dictionary;
  settings: FooterSettings;
  brands: { slug: string; name: string }[];
  categories?: { key: string; label: string; color: string }[];
}) {
  const L = (p: string) => `/${locale}${p}`;
  const year = new Date().getFullYear();
  const payments: string[] = [];
  if (settings.cod_enabled === "1") payments.push(dict.paymentMethods.cod);
  if (settings.payment_baridimob) payments.push(dict.paymentMethods.baridimob);
  if (settings.payment_ccp) payments.push(dict.paymentMethods.ccp);

  return (
    <footer className="mt-20">
      <div className="border-y-[1.5px] border-ink bg-lime bg-stripes">
        <div className="container-page flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between md:py-12">
          <div>
            <p className="eyebrow text-lime-ink">{dict.footer.newsletter}</p>
            <h2 className="display-title mt-2 text-[clamp(1.8rem,3vw,2.6rem)] text-ink">{dict.home.newsletterTitle}</h2>
            <p className="mt-2 max-w-md text-sm text-ink/70">{dict.home.newsletterText}</p>
          </div>
          <NewsletterForm
            locale={locale}
            placeholder={dict.home.newsletterPlaceholder}
            cta={dict.home.newsletterCta}
            consent={dict.home.newsletterConsent}
            done={dict.home.newsletterDone}
          />
        </div>
      </div>

      <div className="bg-noise relative overflow-hidden bg-ink text-white/65">
        <div aria-hidden="true" className="bg-grid-light pointer-events-none absolute inset-0 opacity-70" />
        <div aria-hidden="true" className="pointer-events-none absolute -end-24 top-10 size-80 rounded-full bg-vermilion/20 blur-[110px]" />
        <div aria-hidden="true" className="pointer-events-none absolute -start-20 bottom-0 size-72 rounded-full bg-cobalt/25 blur-[110px]" />

        <div className="container-page relative grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1.15fr] lg:gap-8">
          <div className="space-y-4">
            <Logo locale={locale} dark />
            <p className="max-w-xs text-[13px] leading-relaxed">{dict.meta.description}</p>
            <div className="flex items-center gap-2">
              {settings.instagram_url ? (
                <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="grid size-10 place-items-center rounded-full border-[1.5px] border-white/20 transition-colors hover:border-lime hover:bg-lime hover:text-ink">
                  <Instagram size={16} />
                </a>
              ) : null}
              {settings.facebook_url ? (
                <a href={settings.facebook_url} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="grid size-10 place-items-center rounded-full border-[1.5px] border-white/20 transition-colors hover:border-lime hover:bg-lime hover:text-ink">
                  <Facebook size={16} />
                </a>
              ) : null}
              {!settings.instagram_url && !settings.facebook_url ? (
                <span className="text-[11px] text-white/35">{dict.footer.noSocial}</span>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-1.5 pt-2">
              {brands.slice(0, 6).map((b) => (
                <Link
                  key={b.slug}
                  href={L(`/brands/${b.slug}`)}
                  className="rounded-full border border-white/15 px-2.5 py-1 text-[10.5px] font-medium text-white/60 transition-colors hover:border-lime hover:text-lime"
                >
                  {b.name}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h3 className="eyebrow mb-4 text-lime">{dict.footer.collections}</h3>
            <ul className="space-y-2.5 text-[13px]">
              {categories.map((c) => (
                <li key={c.key}>
                  <Link className="group flex items-center gap-2 transition-colors hover:text-lime" href={L(`/shop?category=${c.key}`)}>
                    <span className="size-2 rounded-sm border border-white/20" style={{ backgroundColor: c.color }} />
                    {c.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link className="flex items-center gap-2 font-semibold text-white transition-colors hover:text-lime" href={L("/shop")}>
                  {dict.catalog.allDesigns}
                  <ArrowRight size={13} className="rtl:rotate-180" />
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="eyebrow mb-4 text-lime">{dict.footer.ordering}</h3>
            <ol className="space-y-3 text-[12.5px] leading-snug">
              {dict.footer.orderSteps.map((step, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-lime font-mono text-[10px] font-bold text-ink">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <Link
              href={L("/finder")}
              className="mt-5 inline-flex h-9 items-center gap-2 rounded-full border-[1.5px] border-lime px-4 text-[12px] font-semibold text-lime transition-colors hover:bg-lime hover:text-ink"
            >
              {dict.nav.finder}
              <ArrowRight size={14} className="rtl:rotate-180" />
            </Link>
          </div>

          <div>
            <h3 className="eyebrow mb-4 text-lime">{dict.footer.help}</h3>
            <ul className="space-y-2.5 text-[13px]">
              <li><Link className="hover:text-lime" href={L("/track")}>{dict.footer.track}</Link></li>
              <li><Link className="hover:text-lime" href={L("/faq")}>{dict.footer.faq}</Link></li>
              <li><Link className="hover:text-lime" href={L("/sizing")}>{SIZING_GUIDE[locale].title}</Link></li>
              <li><Link className="hover:text-lime" href={L("/installation")}>{INSTALL_GUIDE[locale].title}</Link></li>
              <li><Link className="hover:text-lime" href={L("/shipping")}>{dict.footer.shipping}</Link></li>
              <li><Link className="hover:text-lime" href={L("/returns")}>{dict.footer.returns}</Link></li>
              <li><Link className="hover:text-lime" href={L("/custom")}>{dict.nav.custom}</Link></li>
              <li><Link className="hover:text-lime" href={L("/support")}>{dict.footer.contact}</Link></li>
              <li><Link className="hover:text-lime" href={L("/account")}>{dict.footer.account}</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="eyebrow mb-4 text-lime">{dict.support.contactChannels}</h3>
            {settings.support_phone ? (
              <a href={`tel:${settings.support_phone}`} className="flex items-center gap-2 text-[13px] hover:text-lime" dir="ltr">
                <Phone size={15} className="text-lime" /> {settings.support_phone}
              </a>
            ) : null}
            {settings.support_email ? (
              <a href={`mailto:${settings.support_email}`} className="flex items-center gap-2 text-[13px] hover:text-lime">
                <Mail size={15} className="text-lime" /> {settings.support_email}
              </a>
            ) : null}
            <p className="flex items-center gap-2 text-[13px]">
              <MapPin size={15} className="text-lime" />
              {settings.company_city ? `${settings.company_city}, ` : ""}{settings.company_country || "Algérie"}
            </p>
            <p className="flex items-center gap-2 text-[13px]">
              <Truck size={15} className="text-lime" />
              {dict.footer.deliveryNote}
            </p>
            {payments.length > 0 ? (
              <div className="pt-2">
                <p className="eyebrow mb-2 text-[9.5px] text-white/35">{dict.footer.payments}</p>
                <div className="flex flex-wrap gap-1.5">
                  {payments.map((p) => (
                    <span key={p} className="rounded-md border border-white/15 px-2 py-1 text-[10.5px] font-medium text-white/70">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-3 text-[12px]">
              <Link className="hover:text-lime" href={L("/about")}>{dict.footer.about}</Link>
              <Link className="hover:text-lime" href={L("/terms")}>{dict.footer.terms}</Link>
              <Link className="hover:text-lime" href={L("/privacy")}>{dict.footer.privacy}</Link>
            </div>
          </div>
        </div>

        <div aria-hidden="true" className="pointer-events-none relative -mb-4 select-none overflow-hidden md:-mb-8">
          <p className="display-title whitespace-nowrap text-center text-[clamp(5rem,17vw,15rem)] leading-[0.8] text-outline-light opacity-30">
            LAMSA · DZ
          </p>
        </div>

        <div className="relative border-t border-white/10">
          <div className="container-page flex flex-col items-center justify-between gap-2 pb-20 pt-5 text-[11.5px] text-white/40 sm:flex-row md:py-5">
            <p>{dict.footer.rights.replace("{year}", String(year))}</p>
            <p className="flex items-center gap-2">
              <span className="size-1.5 rotate-45 bg-lime" aria-hidden="true" />
              {dict.footer.madeIn}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
