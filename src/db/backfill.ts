import { matchKey } from "../lib/match-key";
import type { Database } from "./sqlite";

/**
 * Fills products.match_key where it's empty. Ids and slugs never change. When two products would share a key, the
 * first keeps it and the others stay NULL (nothing is merged); they're returned so someone can decide.
 */
export function backfillMatchKeys(sqlite: Database) {
  const rows = sqlite.prepare("select id, slug, brand, name_en, variant from products where match_key is null order by created_at, id").all() as {
    id: string;
    slug: string;
    brand: string;
    name_en: string;
    variant: string;
  }[];
  if (!rows.length) return [];
  const taken = new Map((sqlite.prepare("select match_key, slug from products where match_key is not null").all() as { match_key: string; slug: string }[]).map((r) => [r.match_key, r.slug]));
  const set = sqlite.prepare("update products set match_key = ? where id = ?");
  const collisions: { key: string; slug: string; keptBy: string }[] = [];
  sqlite.transaction(() => {
    for (const r of rows) {
      const key = matchKey(r.brand, r.name_en, r.variant);
      const owner = taken.get(key);
      if (owner) {
        collisions.push({ key, slug: r.slug, keptBy: owner });
        continue;
      }
      taken.set(key, r.slug);
      set.run(key, r.id);
    }
  })();
  if (collisions.length) console.warn(`[match_key] ${collisions.length} product(s) share a key with another and were left without one:`, collisions);
  return collisions;
}
