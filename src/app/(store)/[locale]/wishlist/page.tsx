import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { WishlistView } from "@/components/store/wishlist-view";

export default async function WishlistPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  return (
    <div className="container-page py-8 md:py-12">
      <h1 className="mb-6 text-3xl font-semibold tracking-tight">{dict.common.wishlist}</h1>
      <WishlistView locale={locale} dict={dict} />
    </div>
  );
}
