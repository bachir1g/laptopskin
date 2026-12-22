import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-clay-deep">404</p>
      <h1 className="text-2xl font-semibold tracking-tight">Page introuvable · الصفحة غير موجودة</h1>
      <p className="max-w-md text-sm text-muted">La page que vous cherchez n&apos;existe pas ou a été déplacée.</p>
      <Link href="/" className="mt-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white">
        Lamsa
      </Link>
    </div>
  );
}
