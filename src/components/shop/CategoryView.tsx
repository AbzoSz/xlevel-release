import { ArrowRight, Boxes, MessageCircle, Scale } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCatalogText } from "@/i18n/catalog-text";
import { Cabinet } from "@/components/ui/hairline-lazy";
import type { Category } from "@/data/types";
import { contact } from "@/data/contact";
import { categoryHref, productsIn, subcategoriesOf } from "@/lib/catalog";
import { compareBySlug, compareHref } from "@/lib/compare";
import { Listing } from "./Listing";
import { AccessoryGroups } from "./AccessoryGroups";
import { Breadcrumbs } from "./PageShell";
import { CATEGORY_ICONS, CATEGORY_TINTS } from "@/components/store/category-icons";
import { cn } from "cn";

export function CategoryView({ category, sub }: { category: Category; sub?: string }) {
  const t = useTranslations("shop");
  const tl = useTranslations("store.category");
  const tc = useTranslations("compare.cats");
  const tCommon = useTranslations("common");
  const c = useCatalogText();
  const subMeta = sub ? category.subcategories?.find((s) => s.slug === sub) : undefined;
  const items = productsIn(category.slug, sub);
  const subs = subcategoriesOf(category.slug);
  const total = productsIn(category.slug).length;
  const cmp = compareBySlug(category.slug);
  const catName = c.catName(category.slug, category.name);
  const tagline = c.catTagline(category.slug, category.tagline);
  const subName = subMeta ? c.subName(subMeta.slug, subMeta.name) : undefined;
  const title = subName ?? catName;
  const Icon = CATEGORY_ICONS[category.slug] ?? Boxes;

  const crumbs = [
    { name: tCommon("home"), href: "/" },
    { name: tl("categories"), href: categoryHref("pc-components") },
    ...(subName ? [{ name: catName, href: categoryHref(category.slug) }, { name: subName }] : [{ name: catName }]),
  ];

  // the department's sections as the sidebar's first panel; a department that gathers others (PC Components) lists those
  const included = (category.includes ?? []).map((slug) => ({ slug, count: productsIn(slug).length })).filter((d) => d.count > 0);
  const sections = included.length ? (
    <nav aria-label={t("sections", { name: catName })} className="card-surface rounded-2xl p-5">
      <h2 className="font-heading text-sm font-bold tracking-[0.08em] text-ink uppercase">{tl("subcategories")}</h2>
      <ul className="mt-4 grid gap-1">
        <li>
          <SectionLink href={categoryHref(category.slug)} active label={tl("all", { name: catName })} count={total} />
        </li>
        {included.map((d) => (
          <li key={d.slug}>
            <SectionLink href={categoryHref(d.slug)} active={false} label={c.catName(d.slug, d.slug)} count={d.count} />
          </li>
        ))}
      </ul>
    </nav>
  ) : subs.length ? (
    <nav aria-label={t("sections", { name: catName })} className="card-surface rounded-2xl p-5">
      <h2 className="font-heading text-sm font-bold tracking-[0.08em] text-ink uppercase">{tl("subcategories")}</h2>
      <ul className="mt-4 grid gap-1">
        <li>
          <SectionLink href={categoryHref(category.slug)} active={!sub} label={tl("all", { name: catName })} count={total} />
        </li>
        {subs.map((s) => (
          <li key={s.slug}>
            <SectionLink href={categoryHref(category.slug, s.slug)} active={sub === s.slug} label={c.subName(s.slug, s.name)} count={s.count} />
          </li>
        ))}
      </ul>
    </nav>
  ) : null;

  return (
    <main id="main" className="flex-1">
      <header className="relative isolate overflow-hidden border-b border-surface-3">
        <div aria-hidden="true" className="bg-grid absolute inset-0 -z-10" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(60%_120%_at_0%_100%,rgb(var(--rgb-heat)/0.22),transparent_60%),radial-gradient(40%_90%_at_100%_80%,rgb(var(--rgb-heat)/0.12),transparent_70%)]"
        />
        <div className="mx-auto max-w-7xl px-5 pt-6 pb-10 sm:px-6 sm:pt-8 sm:pb-12">
          <Breadcrumbs items={crumbs} />
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-4">
            <span
              className={cn(
                "grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-[0_14px_30px_-12px_rgb(0_0_0/0.8)] sm:size-16",
                CATEGORY_TINTS[category.slug] ?? "from-brand to-brand-2"
              )}
            >
              <Icon className="size-7" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="font-display text-[clamp(1.8rem,5vw,3rem)] leading-[1.05] font-black text-ink uppercase">{title}</h1>
              <p className="mt-2 flex flex-wrap items-center gap-2.5 text-base text-soft sm:text-lg">
                {subName ? t("subTagline", { category: catName, tagline }) : tagline}
                <span className="rounded-full border border-surface-3 bg-surface-2 px-2.5 py-0.5 text-xs font-bold text-ink tabular-nums">{tl("productsChip", { count: items.length })}</span>
              </p>
            </div>
            {cmp && items.length > 1 ? (
              <Link href={compareHref(cmp.key, [])} prefetch={false} className="btn-ghost ms-auto !min-h-10 !px-5 !py-2.5">
                <Scale className="size-4 text-brand" aria-hidden="true" />
                {t("compareSideBySide", { cats: tc(`${cmp.key}.plural`) })}
              </Link>
            ) : null}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 sm:px-6">
        {category.slug === "accessories" && !sub && subs.length ? (
          <AccessoryGroups items={items} name={title} groups={subs.map((s) => ({ slug: s.slug, name: c.subName(s.slug, s.name), count: s.count }))} />
        ) : items.length ? (
          <Listing key={sub ?? "all"} items={items} name={title} aside={sections} monitorMode={category.slug === "monitors"} brandOverview={category.slug === "monitors" && !sub} />
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:items-start">
            {sections ?? <span className="hidden lg:block" />}
            <EmptyShelf category={category} name={title} />
          </div>
        )}
      </div>
    </main>
  );
}

function SectionLink({ href, active, label, count }: { href: string; active: boolean; label: string; count: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-10 items-center justify-between gap-3 rounded-lg px-3 text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-brand",
        active ? "bg-brand/15 font-bold text-brand" : "text-soft hover:bg-surface-2 hover:text-ink"
      )}
    >
      {label}
      <span className="text-xs tabular-nums">{count}</span>
    </Link>
  );
}

/** Departments and sections with nothing listed: say so, and offer the two real ways forward. */
function EmptyShelf({ category, name }: { category: Category; name: string }) {
  const t = useTranslations("shop");
  const text = encodeURIComponent(t("askMessage", { name }));
  const builds = category.slug === "gaming-pcs" || category.slug === "business-pcs";
  return (
    <section aria-labelledby="empty-title" className="card-surface grid items-center gap-8 rounded-2xl p-6 sm:p-10 md:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
      <div>
        <h2 id="empty-title" className="font-heading text-2xl font-bold text-ink">
          {builds ? t("buildToOrderTitle", { name }) : t("noneListedTitle", { name })}
        </h2>
        <p className="mt-3 max-w-[52ch] text-body text-soft">{builds ? t("buildToOrderBody") : t("noneListedBody")}</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <a href={`${contact.whatsapp.href}?text=${text}`} target="_blank" rel="noopener" className="btn-primary">
            <MessageCircle className="size-4" aria-hidden="true" />
            {builds ? t("buildQuote") : t("askWhatsapp")}
          </a>
          <Link href={categoryHref("pc-components")} className="btn-ghost">
            {t("browseComponents")}
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </div>
      <div className="mx-auto aspect-5/4 w-full max-w-[360px]">
        <Cabinet label={t("emptyCabinet", { name })} className="size-full" />
      </div>
    </section>
  );
}
