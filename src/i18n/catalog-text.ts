import { useTranslations } from "next-intl";
import type { Product } from "@/data/types";

/** The parts of next-intl's translator these helpers use (from useTranslations() or getTranslations()). */
type T = {
  (key: string, values?: Record<string, string | number>): string;
  has: (key: string) => boolean;
  raw: (key: string) => unknown;
};

const valueMaps = new WeakMap<object, Map<string, string>>();

/**
 * The catalogue's text in the current language. Category, sub-category and spec names live in English in src/data
 * (the source of truth); the messages translate them by slug or by the English text, and anything without a
 * translation shows as written. Product names, brands and model numbers are never translated.
 */
export function catalogText(t: T) {
  const has = (k: string) => t.has(k);
  const pairs = (has("specValues.pairs") ? (t.raw("specValues.pairs") as [string, string][]) : []) ?? [];
  let values = valueMaps.get(pairs);
  if (!values) {
    values = new Map(pairs);
    valueMaps.set(pairs, values);
  }
  return {
    catName: (slug: string, fallback = slug) => (has(`categories.${slug}.name`) ? t(`categories.${slug}.name`) : fallback),
    catTagline: (slug: string, fallback = "") => (has(`categories.${slug}.tagline`) ? t(`categories.${slug}.tagline`) : fallback),
    catAlt: (slug: string, fallback = "") => (has(`categories.${slug}.alt`) ? t(`categories.${slug}.alt`) : fallback),
    subName: (slug: string, fallback = slug) => (has(`subcategories.${slug}`) ? t(`subcategories.${slug}`) : fallback),
    specLabel: (label: string) => (has(`specLabels.${label}`) ? t(`specLabels.${label}`) : label),
    specValue: (value: string) => values.get(value) ?? value,
    brand: (p: Pick<Product, "brand">) => p.brand || t("common.unbranded"),
  };
}

export type CatalogText = ReturnType<typeof catalogText>;

/** catalogText for Client Components and non-async Server Components. */
export function useCatalogText() {
  return catalogText(useTranslations() as unknown as T);
}
