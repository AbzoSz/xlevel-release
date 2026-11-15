import "server-only";
import { db, schema } from "@/db";
import { matchKey } from "./match-key";
import type { ProductInput } from "./product-schema";

/* Shared by the admin form (app/admin/actions.ts) and the CSV import (lib/csv-import.ts). */

export const categoryIds = () => new Map(db.select({ id: schema.categories.id, slug: schema.categories.slug }).from(schema.categories).all().map((c) => [c.slug, c.id]));

/** The columns a product form or CSV row writes. `sku` must already be resolved (given, kept or generated). */
export function row(p: ProductInput & { sku: string }, categoryId: number) {
  return {
    sku: p.sku,
    slug: p.slug,
    categoryId,
    subcategories: p.subcategories,
    brand: p.brand,
    variant: p.variant,
    matchKey: matchKey(p.brand, p.nameEn, p.variant),
    nameEn: p.nameEn,
    nameAr: p.nameAr,
    summaryEn: p.summaryEn,
    summaryAr: p.summaryAr,
    descriptionEn: p.descriptionEn,
    descriptionAr: p.descriptionAr,
    priceEgp: p.priceEgp,
    compareAtPriceEgp: p.compareAtPriceEgp,
    stock: p.stock,
    isActive: p.isActive,
    badges: p.badges,
    specs: p.specs,
  };
}

