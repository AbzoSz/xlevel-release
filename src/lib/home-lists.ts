import { shopTabs } from "@/data/site";
import type { Product } from "@/data/types";
import { discountOf, productsIn } from "./catalog";
import type { HomeList, HomePicks } from "./site-settings";

/**
 * The products each home page list shows: the admin's picks (/admin/home) in their order, or, for a list left
 * automatic, the store's built-in choice. Hidden or deleted products drop out of the picks.
 * Call after loadCatalog() (productsIn reads the loaded catalogue).
 */
export function resolveHomeLists(list: Product[], picks: HomePicks): Record<HomeList, Product[]> {
  const bySlug = new Map(list.map((p) => [p.slug, p]));
  const byId = new Map(list.map((p) => [p.id, p]));
  const bySlugs = (slugs: string[]) => slugs.flatMap((s) => (bySlug.has(s) ? [bySlug.get(s)!] : []));
  const byIds = (ids: string[]) => ids.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
  const builtIn = (id: (typeof shopTabs)[number]["id"]) => bySlugs(shopTabs.find((t) => t.id === id)?.items ?? []);

  const automatic: Record<HomeList, () => Product[]> = {
    featured: () => builtIn("featured"),
    best: () => builtIn("best"),
    latest: () => builtIn("latest"),
    // the biggest saving first
    deals: () =>
      list
        .filter((p) => discountOf(p) > 0)
        .sort((a, b) => discountOf(b) - discountOf(a))
        .slice(0, 4),
    // the store's chosen components, then the newest of the rest
    components: () => {
      const chosen = builtIn("components");
      const newest = [...productsIn("pc-components")].reverse().filter((p) => !chosen.includes(p));
      return [...chosen, ...newest].slice(0, 12);
    },
  };
  const out = {} as Record<HomeList, Product[]>;
  for (const key of Object.keys(automatic) as HomeList[]) out[key] = picks[key] ? byIds(picks[key]) : automatic[key]();
  return out;
}
