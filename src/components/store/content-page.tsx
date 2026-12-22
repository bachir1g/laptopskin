import Link from "next/link";
import type { Locale } from "@/lib/i18n/config";

export function ContentPage({
  locale,
  title,
  lead,
  children,
}: {
  locale: Locale;
  title: string;
  lead?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="container-page max-w-3xl py-10 md:py-14">
      <nav className="mb-4 text-[11.5px] text-muted">
        <Link href={`/${locale}`} className="hover:text-ink">Lamsa</Link>
        <span className="mx-1.5">/</span>
        <span className="text-ink">{title}</span>
      </nav>
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{title}</h1>
      {lead ? <p className="mt-2 text-[14px] leading-relaxed text-muted">{lead}</p> : null}
      <div className="prose-store mt-6">{children}</div>
    </div>
  );
}
