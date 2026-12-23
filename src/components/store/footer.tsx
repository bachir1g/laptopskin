import Link from "next/link";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { Logo } from "./logo";
import { NewsletterForm } from "./newsletter-form";
import { INSTALL_GUIDE, SIZING_GUIDE } from "@/lib/guides";
import { Facebook, Instagram, Mail, MapPin, Phone, Truck } from "@/components/ui/icons";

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
}: {
  locale: Locale;
  dict: Dictionary;
  settings: FooterSettings;
  brands: { slug: string; name: string }[];
}) {
  const L = (p: string) => `/${locale}${p}`;
  const year = new Date().getFullYear();
  const payments: string[] = [];
  if (settings.cod_enabled === "1") payments.push(dict.paymentMethods.cod);
  if (settings.payment_baridimob) payments.push(dict.paymentMethods.baridimob);
  if (settings.payment_ccp) payments.push(dict.paymentMethods.ccp);

  return (
    <footer className="mt-20">
      <div className="bg-lime">
        <div className="container-page flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-lime-ink">{dict.footer.newsletter}</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink md:text-3xl">{dict.home.newsletterTitle}</h2>
            <p className="mt-1 max-w-md text-sm text-ink/70">{dict.home.newsletterText}</p>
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

      <div className="bg-ink text-white/60">
        <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.2fr]">
          <div className="space-y-4">
            <Logo locale={locale} dark />
            <p className="max-w-xs text-[13px] leading-relaxed">{dict.meta.description}</p>
            <div className="flex items-center gap-2">
              {settings.instagram_url ? (
                <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="grid size-9 place-items-center rounded-full border border-white/15 hover:border-lime hover:text-lime">
                  <Instagram size={16} />
                </a>
              ) : null}
              {settings.facebook_url ? (
                <a href={settings.facebook_url} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="grid size-9 place-items-center rounded-full border border-white/15 hover:border-lime hover:text-lime">
                  <Facebook size={16} />
                </a>
              ) : null}
              {!settings.instagram_url && !settings.facebook_url ? (
                <span className="text-[11px] text-white/35">{dict.footer.noSocial}</span>
              ) : null}
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">{dict.footer.shop}</h3>
            <ul className="space-y-2 text-[13px]">
              <li><Link className="hover:text-lime" href={L("/shop")}>{dict.catalog.allDesigns}</Link></li>
              {brands.slice(0, 5).map((b) => (
                <li key={b.slug}><Link className="hover:text-lime" href={L(`/brands/${b.slug}`)}>{b.name}</Link></li>
              ))}
              <li><Link className="hover:text-lime" href={L("/custom")}>{dict.nav.custom}</Link></li>
              <li><Link className="hover:text-lime" href={L("/finder")}>{dict.nav.finder}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">{dict.footer.help}</h3>
            <ul className="space-y-2 text-[13px]">
              <li><Link className="hover:text-lime" href={L("/track")}>{dict.footer.track}</Link></li>
              <li><Link className="hover:text-lime" href={L("/faq")}>{dict.footer.faq}</Link></li>
              <li><Link className="hover:text-lime" href={L("/sizing")}>{SIZING_GUIDE[locale].title}</Link></li>
              <li><Link className="hover:text-lime" href={L("/installation")}>{INSTALL_GUIDE[locale].title}</Link></li>
              <li><Link className="hover:text-lime" href={L("/shipping")}>{dict.footer.shipping}</Link></li>
              <li><Link className="hover:text-lime" href={L("/returns")}>{dict.footer.returns}</Link></li>
              <li><Link className="hover:text-lime" href={L("/support")}>{dict.footer.contact}</Link></li>
              <li><Link className="hover:text-lime" href={L("/account")}>{dict.footer.account}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">{dict.footer.company}</h3>
            <ul className="space-y-2 text-[13px]">
              <li><Link className="hover:text-lime" href={L("/about")}>{dict.footer.about}</Link></li>
              <li><Link className="hover:text-lime" href={L("/terms")}>{dict.footer.terms}</Link></li>
              <li><Link className="hover:text-lime" href={L("/privacy")}>{dict.footer.privacy}</Link></li>
              <li><Link className="hover:text-lime" href={L("/faq")}>{dict.nav.faq}</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">{dict.support.contactChannels}</h3>
            {settings.support_phone ? (
              <a href={`tel:${settings.support_phone}`} className="flex items-center gap-2 text-[13px] hover:text-lime" dir="ltr">
                <Phone size={15} /> {settings.support_phone}
              </a>
            ) : null}
            {settings.support_email ? (
              <a href={`mailto:${settings.support_email}`} className="flex items-center gap-2 text-[13px] hover:text-lime">
                <Mail size={15} /> {settings.support_email}
              </a>
            ) : null}
            <p className="flex items-center gap-2 text-[13px]">
              <MapPin size={15} />
              {settings.company_city ? `${settings.company_city}, ` : ""}{settings.company_country || "Algérie"}
            </p>
            <p className="flex items-center gap-2 text-[13px]">
              <Truck size={15} />
              {dict.footer.deliveryNote}
            </p>
            {payments.length > 0 ? (
              <div className="pt-2">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/35">{dict.footer.payments}</p>
                <div className="flex flex-wrap gap-1.5">
                  {payments.map((p) => (
                    <span key={p} className="rounded-md border border-white/15 px-2 py-1 text-[10.5px] font-medium text-white/70">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="container-page flex flex-col items-center justify-between gap-2 pb-20 pt-5 text-[11.5px] text-white/35 sm:flex-row md:py-5">
            <p>{dict.footer.rights.replace("{year}", String(year))}</p>
            <p>{dict.footer.madeIn}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
