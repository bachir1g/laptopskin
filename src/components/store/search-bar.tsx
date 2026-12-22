"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "@/components/ui/icons";

export type SearchItem = { title: string; subtitle?: string; href: string };
export type SearchGroup = { type: string; label: string; items: SearchItem[] };

export function SearchBar({
  locale,
  placeholder,
  autoFocus = false,
  onNavigate,
  className = "",
}: {
  locale: string;
  placeholder: string;
  autoFocus?: boolean;
  onNavigate?: () => void;
  className?: string;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [groups, setGroups] = useState<SearchGroup[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const flat = groups.flatMap((g) => g.items);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    if (q.trim().length < 2) {
      setGroups([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&locale=${locale}`);
        const data = (await res.json()) as { groups?: SearchGroup[] };
        if (!cancelled) setGroups(data.groups ?? []);
      } catch {
        if (!cancelled) setGroups([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q, locale]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const go = useCallback(
    (href: string) => {
      setOpen(false);
      setQ("");
      onNavigate?.();
      router.push(href);
    },
    [router, onNavigate],
  );

  const submit = () => {
    if (active >= 0 && flat[active]) {
      go(flat[active].href);
      return;
    }
    if (q.trim()) {
      go(`/${locale}/shop?q=${encodeURIComponent(q.trim())}`);
    }
  };

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="flex h-11 items-center gap-2 rounded-full border border-ink/15 bg-white/80 px-4 transition-colors focus-within:border-ink focus-within:bg-white">
          <Search size={18} className="shrink-0 text-muted" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setOpen(true);
              setActive(-1);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, flat.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, -1));
              } else if (e.key === "Escape") {
                setOpen(false);
              } else if (e.key === "Enter" && active >= 0 && flat[active]) {
                e.preventDefault();
                go(flat[active].href);
              }
            }}
            placeholder={placeholder}
            aria-label={placeholder}
            aria-expanded={open}
            aria-controls="search-results"
            role="combobox"
            aria-autocomplete="list"
            className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted/80"
          />
          {q ? (
            <button type="button" onClick={() => setQ("")} aria-label="clear" className="text-muted hover:text-ink">
              <X size={16} />
            </button>
          ) : null}
        </div>
      </form>

      {open && q.trim().length >= 2 ? (
        <div
          id="search-results"
          role="listbox"
          className="absolute inset-x-0 top-[calc(100%+8px)] z-50 max-h-[70vh] overflow-y-auto rounded-2xl border border-line bg-white p-2 shadow-2xl"
        >
          {loading ? (
            <div className="space-y-2 p-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="skeleton h-9 rounded-lg" />
              ))}
            </div>
          ) : flat.length === 0 ? (
            <div className="p-4 text-sm text-muted">
              <p>{locale === "ar" ? "لا توجد نتائج." : locale === "fr" ? "Aucun résultat." : "No results."}</p>
              <a href={`/${locale}/finder`} className="mt-1 inline-block font-medium text-ink underline underline-offset-4">
                {locale === "ar" ? "جرّب أداة البحث عن الموديل" : locale === "fr" ? "Essayez le sélecteur de modèle" : "Try the model finder"}
              </a>
            </div>
          ) : (
            groups.map((g) => (
              <div key={g.type} className="mb-1">
                <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">{g.label}</p>
                {g.items.map((item) => {
                  const idx = flat.indexOf(item);
                  return (
                    <button
                      key={`${g.type}-${item.href}`}
                      role="option"
                      aria-selected={active === idx}
                      onMouseEnter={() => setActive(idx)}
                      onClick={() => go(item.href)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-start text-sm transition-colors ${
                        active === idx ? "bg-paper-2" : "hover:bg-paper-2"
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-ink">{item.title}</span>
                        {item.subtitle ? <span className="block truncate text-xs text-muted">{item.subtitle}</span> : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
