"use client";

import { Heart } from "@/components/ui/icons";
import { useToast, useWishlist } from "./providers";

export function WishlistButton({ slug, labelAdd, labelIn, title }: { slug: string; labelAdd: string; labelIn: string; title: string }) {
  const { has, toggle } = useWishlist();
  const { toast } = useToast();
  const wished = has(slug);
  return (
    <button
      type="button"
      aria-pressed={wished}
      onClick={() => {
        const now = toggle(slug);
        toast(`${title} · ${now ? labelAdd : labelIn}`, "success");
      }}
      className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[12.5px] font-medium transition-colors ${
        wished ? "border-ink bg-ink text-lime" : "border-ink/20 hover:border-ink"
      }`}
    >
      <Heart size={15} fill={wished ? "currentColor" : "none"} />
      {wished ? labelIn : labelAdd}
    </button>
  );
}
