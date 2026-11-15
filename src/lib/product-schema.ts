import { z } from "zod";

/** The admin product form and the CSV import validate with the same rules. */
export const productInput = z
  .object({
    /** optional: generated from the match key when empty (src/lib/match-key.ts) */
    sku: z.union([z.literal(""), z.string().trim().min(2).max(80).regex(/^[A-Za-z0-9._-]+$/, "Letters, digits, dot, dash and underscore only")]).default(""),
    slug: z.string().trim().min(2, "Slug is required").max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase words joined by dashes"),
    category: z.string().trim().min(1, "Pick a category"),
    subcategories: z.array(z.string().trim().min(1)).max(10).default([]),
    brand: z.string().trim().max(60).default(""),
    variant: z.string().trim().max(80).default(""),
    nameEn: z.string().trim().min(2, "English name is required").max(200),
    nameAr: z.string().trim().max(200).default(""),
    summaryEn: z.string().trim().max(300).default(""),
    summaryAr: z.string().trim().max(300).default(""),
    descriptionEn: z.string().trim().max(5000).default(""),
    descriptionAr: z.string().trim().max(5000).default(""),
    priceEgp: z.coerce.number().int("Whole pounds").min(0).max(10_000_000),
    compareAtPriceEgp: z.coerce.number().int("Whole pounds").min(0).max(10_000_000).nullable().default(null),
    stock: z.coerce.number().int("Whole number").min(0).max(100_000),
    isActive: z.boolean().default(true),
    badges: z.array(z.enum(["new", "bestseller"])).default([]),
    specs: z.record(z.string().trim().min(1).max(60), z.string().trim().max(300)).default({}),
  })
  .refine((p) => p.compareAtPriceEgp == null || p.compareAtPriceEgp > p.priceEgp, { path: ["compareAtPriceEgp"], message: "Must be higher than the price (or empty)" });

export type ProductInput = z.infer<typeof productInput>;

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 160);

/** CSV columns, in template order; spec columns follow as spec_<key>. */
export const CSV_COLUMNS = [
  "sku",
  "slug",
  "category",
  "subcategories",
  "brand",
  "variant",
  "name_en",
  "name_ar",
  "summary_en",
  "summary_ar",
  "description_en",
  "description_ar",
  "price_egp",
  "compare_at_price_egp",
  "stock",
  "is_active",
  "badges",
  /** | separated; only used for new products or products without images */
  "image_urls",
  "image_files",
] as const;
