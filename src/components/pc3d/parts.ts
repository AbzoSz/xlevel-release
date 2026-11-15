import { productHref, products } from "@/lib/catalog";
import type { PartId } from "./model";

/** The radiator belongs to the CPU's cooling; clicking it opens the CPU card. */
export const SELECT_ALIAS: Partial<Record<PartId, PartId>> = { radiator: "cpu" };

export { BUILD_LABELS, type BuildLabel } from "./labels";
import { BUILD_LABELS, type BuildLabel } from "./labels";

/** `name` is null for a part without a product (translate heroBuild.psuFallback). */
export type BuildItem = { name: string | null; price: number | null; image: string | null; href: string };

export function labelItem(l: BuildLabel): BuildItem {
  const p = l.product ? products[l.product] : undefined;
  if (p) return { name: p.name, price: p.price, image: p.images[0] ?? null, href: productHref(p.slug) };
  return { name: null, price: null, image: null, href: l.fallback!.href };
}

/** The listed parts only; anything without a store price is quoted separately. */
export const buildTotal = BUILD_LABELS.reduce((sum, l) => sum + (labelItem(l).price ?? 0), 0);
