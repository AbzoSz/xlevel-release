import type { Product } from "@/data/types";

/*
 * Small helpers with no catalogue behind them. Client components import these from here: importing them from
 * ./catalog would ship the whole product list to the browser with every product tile.
 */

export const productHref = (slug: string) => `/product/${slug}`;
export const categoryHref = (slug: string, sub?: string) => (sub ? `/category/${slug}/${sub}` : `/category/${slug}`);

/** The old store lists a few products without a brand. */
export const brandOf = (p: Product) => p.brand || "Unbranded";

export const discountOf = (p: Product) => (p.oldPrice && p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0);
