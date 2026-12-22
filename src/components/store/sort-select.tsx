"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function SortSelect({
  value,
  label,
  options,
}: {
  value: string;
  label: string;
  options: { value: string; label: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <label className="flex items-center gap-2 text-[12px] font-medium text-muted">
      <span className="hidden sm:inline">{label}</span>
      <select
        value={value}
        onChange={(e) => {
          const params = new URLSearchParams(searchParams.toString());
          if (e.target.value) params.set("sort", e.target.value);
          else params.delete("sort");
          router.push(`${pathname}?${params.toString()}`);
        }}
        className="h-9 rounded-full border border-ink/15 bg-white px-3 text-[12.5px] font-medium text-ink outline-none focus:border-ink"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
