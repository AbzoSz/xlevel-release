import "server-only";
import { eq, inArray } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema } from "@/db";
import { imageUrl } from "./catalog-server";
import { cleanNameFormat, DEFAULT_NAME_FORMAT, type NameFormat } from "./site-settings-shared";

export { cleanNameFormat, DEFAULT_NAME_FORMAT, NAME_FORMAT_OPTIONS, type NameFormat } from "./site-settings-shared";

/** Every cached settings read carries this tag; admin changes call updateTag(SETTINGS_TAG). */
export const SETTINGS_TAG = "site-settings";

export const BACKDROP_THEMES = ["dark", "light"] as const;
export type BackdropTheme = (typeof BACKDROP_THEMES)[number];

/**
 * The built-in backdrops, used until an admin uploads their own (and again after "reset to default"). null: the
 * stylesheet's own backdrop (`.product-frame` in globals.css), which the admin preview shows as it is.
 */
export const DEFAULT_BACKDROPS: Record<BackdropTheme, string | null> = {
  dark: null,
  light: null,
};

const S = schema.siteSettings;
export const backdropKey = (theme: BackdropTheme) => `product_backdrop_${theme}`;

/** The stored path (under the product photo storage) of the admin's backdrop for one theme, or null for the default. */
export function backdropPath(theme: BackdropTheme): string | null {
  return db.select({ value: S.value }).from(S).where(eq(S.key, backdropKey(theme))).get()?.value ?? null;
}

export function setBackdropPath(theme: BackdropTheme, storagePath: string | null) {
  const key = backdropKey(theme);
  if (storagePath == null) db.delete(S).where(eq(S.key, key)).run();
  else db.insert(S).values({ key, value: storagePath }).onConflictDoUpdate({ target: S.key, set: { value: storagePath, updatedAt: new Date() } }).run();
}

export type ProductBackdrops = Record<BackdropTheme, { url: string | null; custom: boolean }>;

/** The backdrop behind product photos in each theme: the admin's upload, else the built-in one. */
export async function getProductBackdrops(): Promise<ProductBackdrops> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("max");
  const rows = db
    .select()
    .from(S)
    .where(inArray(S.key, BACKDROP_THEMES.map(backdropKey)))
    .all();
  const stored = new Map(rows.map((r) => [r.key, r.value]));
  const pick = (theme: BackdropTheme) => {
    const path = stored.get(backdropKey(theme));
    return path ? { url: imageUrl(path), custom: true } : { url: DEFAULT_BACKDROPS[theme], custom: false };
  };
  return { dark: pick("dark"), light: pick("light") };
}

/* ---------- product name format ---------- */

const NAME_FORMAT_KEY = "product_name_format";

export function setNameFormat(f: NameFormat) {
  const value = JSON.stringify(cleanNameFormat(f));
  db.insert(S).values({ key: NAME_FORMAT_KEY, value }).onConflictDoUpdate({ target: S.key, set: { value, updatedAt: new Date() } }).run();
}

export async function getNameFormat(): Promise<NameFormat> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("max");
  const row = db.select({ value: S.value }).from(S).where(eq(S.key, NAME_FORMAT_KEY)).get();
  try {
    return cleanNameFormat(row ? JSON.parse(row.value) : null);
  } catch {
    return DEFAULT_NAME_FORMAT;
  }
}

/* ---------- the home page's hand-picked products (/admin/home) ---------- */

/** The home page lists an admin can fill: the three "Our products" tabs, hot deals and the PC components rail. */
export const HOME_LISTS = ["featured", "best", "latest", "deals", "components"] as const;
export type HomeList = (typeof HOME_LISTS)[number];
/** How many products each list shows on the store (hot deals: one feature card and three beside it). */
export const HOME_LIST_MAX: Record<HomeList, number> = { featured: 12, best: 12, latest: 12, deals: 4, components: 12 };

/** Product ids in display order. A list that's missing is automatic (the store's built-in choice). */
export type HomePicks = Partial<Record<HomeList, string[]>>;
const PICKS_KEY = "home_picks";

function readPicks(): HomePicks {
  const raw = db.select({ value: S.value }).from(S).where(eq(S.key, PICKS_KEY)).get()?.value;
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: HomePicks = {};
    for (const list of HOME_LISTS) {
      const ids = parsed[list];
      if (Array.isArray(ids)) out[list] = ids.filter((x): x is string => typeof x === "string");
    }
    return out;
  } catch {
    return {};
  }
}

/** Sets one list's products (ids, in order), or null to make it automatic again. */
export function setHomeList(list: HomeList, ids: string[] | null) {
  const picks = readPicks();
  if (ids == null) delete picks[list];
  else picks[list] = [...new Set(ids)].slice(0, HOME_LIST_MAX[list]);
  const value = JSON.stringify(picks);
  db.insert(S).values({ key: PICKS_KEY, value }).onConflictDoUpdate({ target: S.key, set: { value, updatedAt: new Date() } }).run();
}

export async function getHomePicks(): Promise<HomePicks> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("max");
  return readPicks();
}
