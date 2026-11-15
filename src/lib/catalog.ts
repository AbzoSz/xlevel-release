import { categoryList } from "@/data/categories";
import type { Category, Product, Subcategory } from "@/data/types";

/*
 * The catalogue lives in the database. Server entry points (layouts, pages, metadata) call loadCatalog() from
 * ./catalog-server first, so the server always has the full list here. In the browser, only the pages whose client
 * components read it hand it over (<CatalogHydrator>): the full list on build, compare, cart, search and checkout,
 * just the products the home page shows (plus the counts) there, and nothing on category and product pages. The
 * compare tray loads the rest on demand (loadFullCatalog). These bindings are live: importers see each update.
 */
export let productList: Product[] = [];
export let products: Record<string, Product> = {};
export let productsById: Record<string, Product> = {};
export let productCount = 0;
/** false while the browser holds only a page's subset */
export let catalogComplete = false;
export type CatalogCounts = { total: number; byCategory: Record<string, number> };
let counts: CatalogCounts | null = null;

export function setCatalog(list: Product[], subsetCounts?: CatalogCounts) {
  if (list === productList) return;
  productList = list;
  products = Object.fromEntries(list.map((p) => [p.slug, p]));
  productsById = Object.fromEntries(list.map((p) => [p.id, p]));
  counts = subsetCounts ?? null;
  catalogComplete = !subsetCounts;
  productCount = subsetCounts?.total ?? list.length;
}

/** Whether a department lists anything, right even when only a subset is loaded. */
export const categoryHasProducts = (slug: string) => (counts ? (counts.byCategory[slug] ?? 0) > 0 : productsIn(slug).length > 0);

/** The browser's way to the full list when a page only shipped a subset (the compare tray on any page). */
export async function loadFullCatalog() {
  if (catalogComplete) return;
  const res = await fetch("/api/catalog");
  if (res.ok) setCatalog((await res.json()) as Product[]);
}

export const categories: Record<string, Category> = Object.fromEntries(categoryList.map((c) => [c.slug, c]));

export { brandOf, categoryHref, discountOf, productHref } from "./product-utils";

export const getProduct = (slug: string): Product | undefined => products[slug];
export const getCategory = (slug: string): Category | undefined => categories[slug];

/** Every product a department page lists: its own, plus those of the departments it includes. */
export function productsIn(slug: string, sub?: string): Product[] {
  const cat = categories[slug];
  if (!cat) return [];
  const slugs = new Set([slug, ...(cat.includes ?? [])]);
  return productList.filter((p) => slugs.has(p.category) && (!sub || p.subcategories.includes(sub)));
}

/** A department's sub-categories that actually have products, with their counts. */
export function subcategoriesOf(slug: string): (Subcategory & { count: number })[] {
  const cat = categories[slug];
  if (!cat?.subcategories) return [];
  const list = productsIn(slug);
  return cat.subcategories
    .map((s) => ({ ...s, count: list.filter((p) => p.subcategories.includes(s.slug)).length }))
    .filter((s) => s.count > 0);
}

/** Related products: same sub-category first, then the same department. */
export function relatedTo(p: Product, limit = 8): Product[] {
  const same = productList.filter((o) => o.slug !== p.slug && o.category === p.category);
  const score = (o: Product) => o.subcategories.filter((s) => p.subcategories.includes(s)).length + (o.brand === p.brand ? 0.5 : 0);
  return same.sort((a, b) => score(b) - score(a)).slice(0, limit);
}

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Every word of the query has to appear in the name, brand, SKU, department or specs. */
export function searchProducts(query: string): Product[] {
  const words = norm(query).split(" ").filter(Boolean);
  if (!words.length) return [];
  return productList.filter((p) => {
    const hay = norm([p.name, p.nameAr ?? "", p.sku, p.brand, categories[p.category]?.name ?? "", ...p.specs.map((s) => s.value)].join(" "));
    return words.every((w) => hay.includes(w));
  });
}

/** The product's text in the page's language, falling back to the other language when it's empty. */
export function localized(p: Product, locale: string) {
  const pick = (t: { en: string; ar: string }) => (locale === "ar" ? t.ar || t.en : t.en || t.ar);
  return { name: (locale === "ar" && p.nameAr) || p.name, summary: pick(p.summary), description: pick(p.description) };
}

/** An image's alt text in the page's language: its own alt_ar / alt_en, then the product's name. */
export function imageAlt(p: Product, i: number, locale: string) {
  const a = p.alts?.[i];
  return (locale === "ar" ? a?.ar || a?.en : a?.en || a?.ar) || localized(p, locale).name;
}
