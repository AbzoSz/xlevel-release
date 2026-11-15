"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { useCatalogText } from "@/i18n/catalog-text";
import { useMemo } from "react";
import { Search } from "lucide-react";
import { categoryHref, searchProducts } from "@/lib/catalog";
import { getMenu } from "@/lib/navigation";
import { ProductTile } from "@/components/site/ProductTile";

export function SearchResults() {
  const t = useTranslations("search");
  const ts = useTranslations("store.search");
  const c = useCatalogText();
  const q = (useSearchParams().get("q") ?? "").trim();
  const router = useRouter();
  const results = useMemo(() => searchProducts(q), [q]);

  return (
    <>
      <header className="mt-6">
        {q ? (
          <>
            <p className="font-heading text-xs font-bold tracking-[0.3em] text-brand uppercase">{ts("eyebrow")}</p>
            <h1 className="mt-2 font-display text-[clamp(1.8rem,4.5vw,2.8rem)] leading-[1.1] font-black break-words text-ink uppercase">“{q}”</h1>
            <p className="mt-2 text-soft tabular-nums">{ts("count", { count: results.length })}</p>
          </>
        ) : (
          <h1 className="font-display text-[clamp(1.8rem,4.5vw,2.8rem)] font-black text-ink uppercase">{t("title")}</h1>
        )}
      </header>
      <form
        role="search"
        className="relative mt-6 max-w-xl"
        onSubmit={(e) => {
          e.preventDefault();
          const v = new FormData(e.currentTarget).get("q")?.toString().trim() ?? "";
          router.push(v ? `/search?q=${encodeURIComponent(v)}` : "/search");
        }}
      >
        <label htmlFor="search-page" className="sr-only">
          {t("label")}
        </label>
        <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-soft" aria-hidden="true" />
        <input
          id="search-page"
          key={q}
          name="q"
          type="search"
          defaultValue={q}
          placeholder={t("placeholder")}
          spellCheck={false}
          autoComplete="off"
          className="h-12 w-full rounded-full border border-surface-3 bg-surface-1 ps-11 pe-28 text-sm text-ink placeholder:text-soft focus-visible:border-brand/60 focus-visible:outline-none"
        />
        <button type="submit" className="btn-primary absolute end-1 top-1 !min-h-10 !px-5 !py-2">
          {t("submit")}
        </button>
      </form>

      {q && results.length ? (
        <ul className="mt-8 grid grid-cols-1 gap-5 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {results.map((p, i) => (
            <li key={p.slug} className="min-w-0">
              <ProductTile p={p} priority={i < 4} headingLevel="h2" />
            </li>
          ))}
        </ul>
      ) : (
        <div className="card-surface mt-10 rounded-3xl p-6 sm:p-10">
          <h2 className="font-heading text-2xl font-bold text-ink">{q ? t("noMatch", { q }) : t("prompt")}</h2>
          <p className="mt-2 text-soft">{q ? t("noMatchBody") : t("promptBody")}</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {getMenu()
              .flatMap((g) => g.entries)
              .filter((e) => e.count > 0)
              .map((e) => (
                <li key={e.slug}>
                  <Link href={categoryHref(e.slug)} className="inline-flex min-h-10 items-center rounded-full border border-surface-3 bg-surface-2 px-4 text-sm font-semibold text-ink transition-colors hover:border-brand/60 hover:text-brand">
                    {c.catName(e.slug, e.name)}
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      )}
    </>
  );
}
