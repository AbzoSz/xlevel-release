"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { useCatalogText } from "@/i18n/catalog-text";
import { categoryList } from "@/data/categories";
import { categoryHref } from "@/lib/product-utils";
import { CATEGORY_ICONS, NAV_CATEGORIES } from "./category-icons";
import { cn } from "cn";

/** Each department's accent for its menu card (the glow, the outline and the initials). */
const ACCENTS: Record<string, string> = {
  "gaming-pcs": "#a855f7",
  laptops: "#d946ef",
  "pc-components": "#ff8a2a",
  "graphics-cards": "#14b88a",
  processors: "#ff6a3d",
  motherboards: "#5b6bff",
  ram: "#e8457a",
  storage: "#00a6d6",
};

/** The big letters on each department's card. */
const INITIALS: Record<string, string> = {
  "gaming-pcs": "GP",
  laptops: "L",
  "pc-components": "PC",
  "graphics-cards": "GC",
  processors: "P",
  motherboards: "M",
  ram: "RAM",
  storage: "S",
};

/** A department's links: its sections, or for PC Components the departments it gathers. */
function linksOf(slug: string) {
  const cat = categoryList.find((c) => c.slug === slug)!;
  if (cat.includes) return cat.includes.map((s) => ({ key: s, kind: "cat" as const, href: categoryHref(s) }));
  return (cat.subcategories ?? []).map((s) => ({ key: s.slug, kind: "sub" as const, href: categoryHref(slug, s.slug), name: s.name }));
}

/**
 * The department bar with its mega menus: hovering (or focusing) a department opens a full-width panel under the bar
 * with a card for the department and its sections in three columns. Escape or leaving the bar closes it.
 */
export function MegaMenu({ label }: { label: string }) {
  const t = useTranslations("store.menu");
  const c = useCatalogText();
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const closeTimer = useRef<number>(undefined);
  const nav = useRef<HTMLElement>(null);

  // a navigation closes it
  // eslint-disable-next-line react-hooks/set-state-in-effect -- reacting to the route changing
  useEffect(() => setOpen(null), [pathname]);
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const show = (slug: string) => {
    window.clearTimeout(closeTimer.current);
    setOpen(slug);
  };
  const hideSoon = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(null), 120);
  };
  const active = (slug: string) => pathname === `/category/${slug}` || pathname.startsWith(`/category/${slug}/`);

  return (
    <nav
      ref={nav}
      aria-label={label}
      className="hidden border-t border-surface-3 lg:block"
      onMouseLeave={hideSoon}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        const trigger = nav.current?.querySelector<HTMLElement>(`[data-dept="${open}"]`);
        setOpen(null);
        trigger?.focus();
      }}
      onBlur={(e) => {
        if (!nav.current?.contains(e.relatedTarget as Node)) setOpen(null);
      }}
    >
      <div className="mx-auto flex h-[50px] max-w-[1440px] items-center gap-1 px-5 sm:px-6 lg:px-10">
        <ul className="flex min-w-0 flex-1 items-stretch gap-1">
          {NAV_CATEGORIES.map((slug) => {
            const Icon = CATEGORY_ICONS[slug];
            const on = active(slug) || open === slug;
            const cat = categoryList.find((x) => x.slug === slug)!;
            const name = c.catName(slug, cat.name);
            const links = linksOf(slug);
            const accent = ACCENTS[slug] ?? "#ff8a2a";
            return (
              <li key={slug} className="shrink-0" onMouseEnter={() => show(slug)} onFocus={() => show(slug)}>
                <Link
                  href={categoryHref(slug)}
                  data-dept={slug}
                  aria-current={active(slug) ? "page" : undefined}
                  aria-expanded={links.length ? open === slug : undefined}
                  className={cn(
                    "relative flex h-[50px] items-center gap-2 px-2.5 font-heading text-[15px] font-bold tracking-[0.02em] uppercase transition-colors after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand after:transition-transform after:duration-300 xl:px-3.5",
                    on ? "text-brand after:scale-x-100" : "text-ink/85 after:scale-x-0 hover:text-brand"
                  )}
                >
                  <Icon className="size-4 text-brand/80" aria-hidden="true" />
                  {name}
                </Link>

                {links.length ? (
                  <div
                    className={cn(
                      "absolute inset-x-0 top-full z-40 border-b border-surface-3 bg-ground/95 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.9)] backdrop-blur-xl transition-[opacity,translate] duration-200 motion-reduce:transition-none",
                      open === slug ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0"
                    )}
                    onMouseEnter={() => show(slug)}
                  >
                    <div className="mx-auto grid max-w-[1440px] grid-cols-[minmax(0,560px)_minmax(0,1fr)] gap-8 px-5 py-8 sm:px-6 lg:px-10">
                      {/* the department's card */}
                      <Link
                        href={categoryHref(slug)}
                        tabIndex={open === slug ? undefined : -1}
                        className="group relative isolate flex min-h-[180px] flex-col justify-end overflow-hidden rounded-2xl border border-white/8 p-5"
                        style={{ background: `radial-gradient(120% 140% at 30% 0%, ${accent}38, transparent 60%), linear-gradient(135deg, ${accent}22, #0c0d12 70%)` }}
                      >
                        <span aria-hidden="true" className="absolute top-1/2 left-[52%] -z-10 size-40 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[28px] border" style={{ borderColor: `${accent}88` }} />
                        <span
                          aria-hidden="true"
                          className="absolute top-1/2 left-[52%] -z-10 grid size-28 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-3xl font-display text-5xl font-black transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                          style={{ background: `${accent}2e`, color: accent }}
                        >
                          {INITIALS[slug]}
                        </span>
                        <span aria-hidden="true" className="absolute top-6 left-[38%] -z-10 size-16 rounded-full bg-white/5" />
                        <Icon className="size-6 text-brand" aria-hidden="true" />
                        <span className="mt-3 font-display text-xl font-extrabold text-white">{name}</span>
                        <span className="mt-1 text-sm text-white/70">{c.catTagline(slug, cat.tagline)}</span>
                        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-brand">
                          {t("shopAll", { name })}
                          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" aria-hidden="true" />
                        </span>
                      </Link>
                      <ul className="grid content-start gap-x-8 gap-y-4 pt-1 sm:grid-cols-3">
                        {links.map((l) => (
                          <li key={l.key}>
                            <Link
                              href={l.href}
                              tabIndex={open === slug ? undefined : -1}
                              className="group/sub flex items-center gap-2.5 text-[15px] font-semibold text-ink/85 transition-colors hover:text-brand"
                            >
                              <span aria-hidden="true" className="size-1.5 rounded-full bg-brand/70 transition-transform group-hover/sub:scale-125" />
                              {l.kind === "cat" ? c.catName(l.key, l.key) : c.subName(l.key, l.name)}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
        <Link
          href={categoryHref("business-pcs")}
          aria-current={active("business-pcs") ? "page" : undefined}
          className="ms-3 inline-flex h-8 shrink-0 items-center rounded-full border border-brand/30 bg-brand/10 px-4 font-heading text-[15px] font-bold tracking-[0.02em] text-brand uppercase transition-colors hover:bg-brand/20"
        >
          {c.catName("business-pcs", "Business PCs")}
        </Link>
      </div>
    </nav>
  );
}
