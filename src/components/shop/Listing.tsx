"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { ArrowRight, Search, SlidersHorizontal } from "lucide-react";
import { MonitorBrandLogo } from "@/components/shop/MonitorBrandLogo";
import type { Product } from "@/data/types";
import { ProductTile } from "@/components/site/ProductTile";
import { useCatalogText } from "@/i18n/catalog-text";
import { useFormat } from "@/lib/format";
import { cn } from "cn";
import { emptyMonitorSelection, matchesMonitor, monitorKeys, monitorOptions, monitorValues, type MonitorKey, type MonitorSelection } from "@/lib/monitor-filters";

/** Labels are shop.sort.<key>. Names stay in Latin script, so they sort A to Z in both languages. */
const SORTS = {
  featured: { fn: () => 0 },
  "price-asc": { fn: (a: Product, b: Product) => a.price - b.price },
  "price-desc": { fn: (a: Product, b: Product) => b.price - a.price },
  name: { fn: (a: Product, b: Product) => a.name.localeCompare(b.name, "en") },
} as const;

type SortKey = keyof typeof SORTS;

const PAGE = 24;

const panel = "card-surface rounded-2xl p-5";
const panelTitle = "font-heading text-sm font-bold tracking-[0.08em] text-ink uppercase";

/**
 * A department's products: the sidebar (the page's own sections on top, then max price, in stock only and brand)
 * beside a searchable, sortable grid. The choices live in the URL (?q=…&max=…&stock=1&brand=…&sort=…) so they can be
 * shared and survive back/forward; the page itself stays static, so the query is read once after mount.
 */
export function Listing({ items, name, aside, monitorMode = false, brandOverview = false }: { items: Product[]; name: string; aside?: React.ReactNode; monitorMode?: boolean; brandOverview?: boolean }) {
  const t = useTranslations("shop");
  const tl = useTranslations("store.category");
  const c = useCatalogText();
  const tm = useTranslations("monitorFilters");
  const { egp } = useFormat();
  const brandOf = c.brand;
  const ceiling = useMemo(() => Math.max(0, ...items.map((p) => p.price)), [items]);
  const [sort, setSort] = useState<SortKey>("featured");
  const [brands, setBrands] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [max, setMax] = useState(ceiling);
  const [inStock, setInStock] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [ready, setReady] = useState(false);
  const [monitorSelection, setMonitorSelection] = useState<MonitorSelection>(emptyMonitorSelection);
  const [showProducts, setShowProducts] = useState(!brandOverview);

  useEffect(() => {
    const read = () => {
    const q = new URLSearchParams(window.location.search);
    const s = q.get("sort");
    const b = q.get("brand");
    const m = Number(q.get("max"));
    /* eslint-disable react-hooks/set-state-in-effect -- one-time read of the URL after a static render */
    setSort(s && s in SORTS ? s as SortKey : "featured");
    setBrands(b ? b.split(",").filter(Boolean) : []);
    setQuery(q.get("q") ?? "");
    setMax(m > 0 && m < ceiling ? m : ceiling);
    setInStock(q.get("stock") === "1");
    if (monitorMode) {
      const selection = emptyMonitorSelection();
      for (const key of monitorKeys) selection[key] = (q.get(key) ?? "").split(",").filter(Boolean);
      setMonitorSelection(selection);
      setShowProducts(!brandOverview || q.get("view") === "products");
    }
    setShown(PAGE);
    /* eslint-enable react-hooks/set-state-in-effect */
    setReady(true);
    };
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, [ceiling, monitorMode, brandOverview]);

  useEffect(() => {
    if (!ready) return;
    const q = new URLSearchParams(window.location.search);
    const put = (k: string, v: string | null) => (v ? q.set(k, v) : q.delete(k));
    put("sort", sort === "featured" ? null : sort);
    put("brand", brands.length ? brands.join(",") : null);
    put("q", query.trim() || null);
    put("max", max < ceiling ? String(max) : null);
    put("stock", inStock ? "1" : null);
    if (monitorMode) {
      for (const key of monitorKeys) put(key, monitorSelection[key].join(",") || null);
      put("view", showProducts && brandOverview ? "products" : null);
    }
    const next = `${window.location.pathname}${q.size ? `?${q}` : ""}`;
    if (next !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, "", next);
  }, [sort, brands, query, max, inStock, ceiling, ready, monitorMode, monitorSelection, showProducts, brandOverview]);

  const brandCounts = useMemo(() => {
    const m = new Map<string, number>();
    items.forEach((p) => m.set(brandOf(p), (m.get(brandOf(p)) ?? 0) + 1));
    return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    // brandOf changes only with the language
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  const list = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const out = items.filter(
      (p) =>
        (!brands.length || brands.includes(brandOf(p))) &&
        p.price <= max &&
        (!inStock || p.stock !== "out-of-stock") &&
        (!monitorMode || matchesMonitor(p, monitorSelection)) &&
        words.every((w) => `${p.name} ${p.nameAr ?? ""} ${p.brand}`.toLowerCase().includes(w))
    );
    return [...out].sort(SORTS[sort].fn);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, brands, sort, query, max, inStock, monitorMode, monitorSelection]);

  const filtered = brands.length > 0 || query.trim() !== "" || max < ceiling || inStock || (monitorMode && monitorKeys.some((key) => monitorSelection[key].length > 0));
  const browsingBrands = brandOverview && !showProducts && !filtered;
  const facetLabel = (key: MonitorKey, value: string) => key === "size" ? value : tm(`${key}Values.${value}`);
  const clear = () => {
    setBrands([]);
    setQuery("");
    setMax(ceiling);
    setInStock(false);
    setShown(PAGE);
    setMonitorSelection(emptyMonitorSelection());
    setShowProducts(!brandOverview);
  };
  const toggle = (b: string) => {
    setBrands((cur) => (cur.includes(b) ? cur.filter((x) => x !== b) : [...cur, b]));
    setShown(PAGE);
  };

  const filters = (
    <>
      {monitorMode ? monitorKeys.map((key) => (
        <fieldset key={key}>
          <legend className={panelTitle}>{tm(key)}</legend>
          {key === "size" ? <p className="mt-2 text-xs leading-relaxed text-soft">{tm("sizeHint")}</p> : null}
          <ul className="mt-3 grid gap-0.5">
            {monitorOptions(items, key).map((value) => {
              const count = items.filter((p) =>
                (!brands.length || brands.includes(brandOf(p))) && p.price <= max &&
                (!inStock || p.stock !== "out-of-stock") &&
                query.trim().toLowerCase().split(/\s+/).filter(Boolean).every((word) => `${p.name} ${p.nameAr ?? ""} ${p.brand}`.toLowerCase().includes(word)) &&
                matchesMonitor(p, monitorSelection, key) && monitorValues(p)[key] === value
              ).length;
              const checked = monitorSelection[key].includes(value);
              return <li key={value}><label className={cn("flex min-h-10 items-center gap-2.5 rounded-lg px-2 text-sm text-soft", count || checked ? "cursor-pointer hover:bg-surface-2" : "opacity-40")}>
                <input type="checkbox" checked={checked} disabled={!count && !checked} onChange={() => {
                  setMonitorSelection((cur) => ({ ...cur, [key]: checked ? cur[key].filter((x) => x !== value) : [...cur[key], value] }));
                  setShown(PAGE);
                }} className="size-4 accent-[var(--brand)]" />
                <span className="flex-1" dir={key === "size" ? "ltr" : undefined}>{facetLabel(key, value)}</span>
                <span className="text-xs tabular-nums">{count}</span>
              </label></li>;
            })}
          </ul>
        </fieldset>
      )) : null}
      {ceiling > 0 ? (
        <div>
          <label htmlFor="max-price" className={panelTitle}>
            {tl("maxPrice")}
          </label>
          <input
            id="max-price"
            type="range"
            min={0}
            max={ceiling}
            step={Math.max(1, Math.round(ceiling / 100))}
            value={max}
            onChange={(e) => {
              setMax(Number(e.target.value));
              setShown(PAGE);
            }}
            aria-valuetext={tl("upTo", { price: egp(max) })}
            className="mt-4 w-full accent-[var(--brand)]"
          />
          <p className="mt-2 text-sm font-bold text-brand tabular-nums">{tl("upTo", { price: egp(max) })}</p>
        </div>
      ) : null}
      <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold text-ink">
        {tl("inStockOnly")}
        <input
          type="checkbox"
          checked={inStock}
          onChange={(e) => {
            setInStock(e.target.checked);
            setShown(PAGE);
          }}
          className="size-4 accent-[var(--brand)]"
        />
      </label>
      {brandCounts.length > 1 ? (
        <fieldset>
          <legend className={panelTitle}>{tl("brand")}</legend>
          <ul className="mt-3 grid max-h-72 gap-0.5 overflow-y-auto pe-1">
            {brandCounts.map(([b, n]) => (
              <li key={b}>
                <label className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm text-soft transition-colors hover:bg-surface-2 hover:text-ink has-checked:text-ink">
                  <input type="checkbox" checked={brands.includes(b)} onChange={() => toggle(b)} className="size-4 accent-[var(--brand)]" />
                  <span className="flex-1">{b}</span>
                  <span className="text-xs tabular-nums">{n}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      ) : null}
      {filtered ? (
        <button type="button" onClick={clear} className="min-h-10 rounded-full border border-surface-3 text-sm font-bold text-brand transition-colors hover:border-brand/60">
          {tl("clear")}
        </button>
      ) : null}
    </>
  );

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:items-start">
      <aside className="grid gap-4 lg:sticky lg:top-[calc(var(--nav-h)+24px)]">
        {aside}
        {/* phones: the filters fold away */}
        <details className={cn(panel, "lg:hidden")}>
          <summary className="flex cursor-pointer list-none items-center gap-2 font-heading text-sm font-bold tracking-[0.08em] text-ink uppercase">
            <SlidersHorizontal className="size-4 text-brand" aria-hidden="true" />
            {tl("filters")}
          </summary>
          <div className="mt-5 grid gap-6">{filters}</div>
        </details>
        <div className={cn(panel, "hidden gap-6 lg:grid", monitorMode && "lg:max-h-[calc(100dvh-var(--nav-h)-48px)] lg:overflow-y-auto")}>{filters}</div>
      </aside>

      <div className="min-w-0">
        {brandOverview ? <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-heading text-2xl font-bold text-ink">{browsingBrands ? tm("shopByBrand") : brands.length ? brands.join(" · ") : tm("allMonitors")}</h2>
          {browsingBrands ? <p className="mt-2 text-sm text-soft">{tm("brandHint")}</p> : null}</div>
          {browsingBrands ? <button className="btn-ghost" type="button" onClick={() => setShowProducts(true)}>{tl("viewAllProducts", { count: items.length })}</button>
          : <button className="btn-ghost" type="button" onClick={clear}>{tm("backToBrands")}</button>}
        </div> : null}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-80">
            <label htmlFor="search-in" className="sr-only">
              {tl("searchIn", { name })}
            </label>
            <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-soft" aria-hidden="true" />
            <input
              id="search-in"
              name="q"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setShown(PAGE);
              }}
              placeholder={tl("searchIn", { name })}
              autoComplete="off"
              className="h-11 w-full rounded-full border border-surface-3 bg-surface-1 ps-11 pe-4 text-sm text-ink placeholder:text-soft focus-visible:border-brand/60 focus-visible:outline-none"
            />
          </div>
          <div className="flex shrink-0 items-center justify-between gap-3">
            <p className="text-sm text-soft tabular-nums" aria-live="polite">
              {tl.rich("found", { count: list.length, b: (chunks) => <b className="font-bold text-ink">{chunks}</b> })}
            </p>
            <label htmlFor="sort" className="sr-only">
              {t("sortBy")}
            </label>
            <select
              id="sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="h-11 rounded-full border border-surface-3 bg-surface-1 px-4 text-sm font-semibold text-ink focus-visible:border-brand/60 focus-visible:outline-none"
            >
              {Object.keys(SORTS).map((k) => (
                <option key={k} value={k}>
                  {t(`sort.${k}`)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {monitorMode && filtered ? <div className="mt-4 flex flex-wrap gap-2" aria-label={tm("activeFilters")}>
          {monitorKeys.flatMap((key) => monitorSelection[key].map((value) => <button key={`${key}-${value}`} type="button" className="rounded-full border border-brand/40 px-3 py-2 text-sm text-brand" aria-label={tm("remove", { value: `${tm(key)}: ${facetLabel(key, value)}` })} onClick={() => { setMonitorSelection((cur) => ({ ...cur, [key]: cur[key].filter((x) => x !== value) })); setShown(PAGE); }}>{facetLabel(key, value)} ×</button>))}
        </div> : null}
        {browsingBrands ? <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {brandCounts.map(([brand, count]) => <button key={brand} type="button" onClick={() => { setBrands([brand]); setShown(PAGE); }} className="card-surface flex min-h-36 items-center gap-4 rounded-2xl border border-surface-3 p-5 text-start transition-colors hover:border-brand hover:bg-brand/5 focus-visible:outline-2 focus-visible:outline-brand">
              <MonitorBrandLogo brand={brand} />
            <span className="flex-1"><span className="block font-heading text-xl font-bold text-ink" dir="ltr">{brand}</span><span className="mt-2 block text-sm text-soft">{tl("productsChip", { count })}</span></span>
            <ArrowRight className="size-5 shrink-0 text-brand rtl:rotate-180" aria-hidden="true" />
          </button>)}
        </div> : list.length ? (
          <ul className="mt-6 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence initial={false} mode="popLayout">
              {list.slice(0, shown).map((p, i) => (
                <motion.li
                  key={p.slug}
                  layout="position"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="min-w-0"
                >
                  <ProductTile p={p} priority={i < 4} headingLevel="h2" />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <div className="card-surface mt-6 flex flex-col items-center gap-4 rounded-2xl p-10 text-center">
            <p className="text-soft">{tl("noMatch")}</p>
            <button type="button" onClick={clear} className="btn-ghost">
              {tl("clear")}
            </button>
          </div>
        )}

        {!browsingBrands && shown < list.length ? (
          <div className="mt-10 flex flex-col items-center gap-2">
            <button type="button" onClick={() => setShown((n) => n + PAGE)} className="btn-ghost">
              {t("showMore")}
            </button>
            <p className="text-sm text-soft tabular-nums">{t("shownOf", { shown: Math.min(shown, list.length), total: list.length })}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
