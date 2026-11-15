"use client";

import type { Product } from "@/data/types";
import { setCatalog, type CatalogCounts } from "@/lib/catalog";

/**
 * Puts the server's catalogue (or the page's subset of it, with the real counts) into the browser's copy of
 * @/lib/catalog before anything below renders.
 */
export function CatalogHydrator({ products, counts, children }: { products: Product[]; counts?: CatalogCounts; children: React.ReactNode }) {
  setCatalog(products, counts);
  return children;
}
