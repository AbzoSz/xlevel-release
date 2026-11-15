import "server-only";
import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema } from "@/db";
import type { Product } from "@/data/types";
import { productsIn, setCatalog } from "./catalog";
import { categoryList } from "@/data/categories";
import { heroParts, homeDepartments, shopTabs } from "@/data/site";
import { BUILD_LABELS } from "@/components/pc3d/labels";
import { splitSpecs, stockLabel } from "./specs";

/** Every cached catalogue read carries this tag; admin changes call updateTag(CATALOG_TAG). */
export const CATALOG_TAG = "catalog";

export const imageUrl = (storagePath: string) => `/media/product-images/${storagePath}`;

/** Active products in the site's Product shape, newest first within the order the store listed them. */
export async function getCatalog(): Promise<Product[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("max");
  const { products: P, categories: C, productImages: I } = schema;
  const rows = db
    .select({ p: P, category: C.slug })
    .from(P)
    .leftJoin(C, eq(C.id, P.categoryId))
    .where(eq(P.isActive, true))
    .orderBy(asc(P.createdAt), asc(P.id))
    .all();
  const images = new Map<string, { url: string; alt: { en: string; ar: string } }[]>();
  for (const img of db.select().from(I).orderBy(asc(I.productId), asc(I.sortOrder), asc(I.id)).all()) {
    const list = images.get(img.productId) ?? [];
    const entry = { url: imageUrl(img.storagePath), alt: { en: img.altEn, ar: img.altAr } };
    // the primary image comes first
    if (img.isPrimary) list.unshift(entry);
    else list.push(entry);
    images.set(img.productId, list);
  }
  return rows.map(({ p, category }) => {
    const { specs, build } = splitSpecs(p.specs);
    return {
      id: p.id,
      sku: p.sku,
      slug: p.slug,
      name: p.nameEn,
      nameAr: p.nameAr || undefined,
      brand: p.brand,
      category: category ?? "",
      subcategories: p.subcategories,
      price: p.priceEgp,
      ...(p.compareAtPriceEgp ? { oldPrice: p.compareAtPriceEgp } : {}),
      images: (images.get(p.id) ?? []).map((i) => i.url),
      alts: (images.get(p.id) ?? []).map((i) => i.alt),
      specs,
      build,
      summary: { en: p.summaryEn, ar: p.summaryAr },
      description: { en: p.descriptionEn, ar: p.descriptionAr },
      stock: stockLabel(p.stock),
      available: Math.max(0, p.stock),
      badges: p.badges,
    };
  });
}

/** Call at the top of every server entry point that reads the catalogue (layouts and pages render in parallel). */
export async function loadCatalog() {
  const list = await getCatalog();
  setCatalog(list);
  return list;
}

/** The list the browser gets: without the long descriptions and image alts, which only server-rendered pages show. */
export const forClient = (list: Product[]): Product[] =>
  list.map(({ alts: _alts, ...p }) => ({ ...p, summary: { en: "", ar: "" }, description: { en: "", ar: "" } }));

/**
 * What the home page's client components read: the shop tabs, the hero and 3D build parts, two picks per department,
 * and the real counts for the hero stats. A fraction of the catalogue instead of all of it.
 */
export function homeCatalog(list: Product[]) {
  const slugs = new Set<string>([
    ...shopTabs.flatMap((t) => t.items),
    ...heroParts.flatMap((p) => (p.product ? [p.product] : [])),
    ...BUILD_LABELS.flatMap((l) => (l.product ? [l.product] : [])),
    ...homeDepartments.flatMap((d) => productsIn(d.slug).slice(0, 2).map((p) => p.slug)),
  ]);
  const byCategory = Object.fromEntries(categoryList.map((c) => [c.slug, productsIn(c.slug).length]));
  return { products: forClient(list.filter((p) => slugs.has(p.slug))), counts: { total: list.length, byCategory } };
}
