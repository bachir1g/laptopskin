import Link from "next/link";

export default function LocaleNotFound() {
  return (
    <div className="container-page flex min-h-[55vh] flex-col items-center justify-center gap-3 py-16 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-clay-deep">404</p>
      <h1 className="text-2xl font-semibold tracking-tight">Page introuvable · الصفحة غير موجودة</h1>
      <p className="max-w-md text-sm text-muted">
        La page que vous cherchez n&apos;existe pas ou a été déplacée. · الصفحة التي تبحث عنها غير موجودة أو نُقلت.
      </p>
      <div className="mt-2 flex gap-2">
        <Link href="/" className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white">Accueil</Link>
        <Link href="/ar/shop" className="rounded-full border border-ink/20 px-5 py-2.5 text-sm font-medium">Boutique</Link>
      </div>
    </div>
  );
}
