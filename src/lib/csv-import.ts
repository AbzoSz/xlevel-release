import "server-only";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { matchKey, similarKeys, skuFromKey } from "./match-key";
import { productInput, slugify, type ProductInput } from "./product-schema";
import { categoryIds, row } from "./product-write";

/*
 * The CSV import's planning and writing. A row finds its product by SKU when it has one, otherwise by match key
 * (brand + name + variant, exact). Blank cells keep the product's current value, for every column including specs and
 * the Arabic fields; only non-blank cells overwrite. Nothing is ever merged on a similar name: those rows get a
 * warning and import only when the admin confirms them.
 */

const P = schema.products;

export type CsvRow = Record<string, string>;
export type StockMode = "add" | "replace";
export type Change = { field: string; from: string; to: string };

export type RowPlan = {
  line: number;
  name: string;
  status: "new" | "update" | "error";
  reasons: string[];
  /** a similar existing (or earlier in the file) product: import only when confirmed */
  warning?: string;
  match?: { id: string; name: string; thumb: string | null };
  changes: Change[];
  stock?: { from: number | null; to: number };
  /** image_urls / image_files: only for new products, or existing ones without images */
  images?: { urls: string[]; files: string[]; invalid: string[]; skip?: string };
};

type Plan = RowPlan & { data: (ProductInput & { sku: string }) | null; productId: string | null };

/** The row messages in the admin's language: `plan` by key (import.plan.* in messages/admin), `field` per invalid field. */
export type ImportText = { plan: (key: string, values?: Record<string, string | number>) => string; field: (name: string) => string };

const list = (s: string) => s.split("|").map((x) => x.trim()).filter(Boolean);
const bool = (s: string) => !/^(false|0|no|n)$/i.test(s.trim());
const show = (v: unknown) => (v == null ? "" : Array.isArray(v) ? v.join(" | ") : String(v));
const clip = (s: string) => (s.length > 60 ? `${s.slice(0, 57)}…` : s);

const FIELDS: [keyof ProductInput, string][] = [
  ["sku", "sku"],
  ["slug", "slug"],
  ["category", "category"],
  ["subcategories", "subcategories"],
  ["brand", "brand"],
  ["variant", "variant"],
  ["nameEn", "name_en"],
  ["nameAr", "name_ar"],
  ["summaryEn", "summary_en"],
  ["summaryAr", "summary_ar"],
  ["descriptionEn", "description_en"],
  ["descriptionAr", "description_ar"],
  ["priceEgp", "price_egp"],
  ["compareAtPriceEgp", "compare_at_price_egp"],
  ["isActive", "is_active"],
  ["badges", "badges"],
];

function catalogue() {
  const rows = db.select().from(P).all();
  const cats = categoryIds();
  const catSlugById = new Map([...cats].map(([slug, id]) => [id, slug]));
  const thumbs = new Map<string, string>();
  for (const i of db.select().from(schema.productImages).orderBy(asc(schema.productImages.sortOrder), asc(schema.productImages.id)).all())
    if (i.isPrimary || !thumbs.has(i.productId)) thumbs.set(i.productId, `/media/product-images/${i.storagePath}`);
  return {
    rows,
    byId: new Map(rows.map((p) => [p.id, p])),
    bySku: new Map(rows.map((p) => [p.sku.toLowerCase(), p])),
    byKey: new Map(rows.filter((p) => p.matchKey).map((p) => [p.matchKey!, p])),
    bySlug: new Map(rows.map((p) => [p.slug, p])),
    cats,
    catSlugById,
    thumbs,
  };
}

export function planImport(rows: CsvRow[], mode: StockMode, say: ImportText): Plan[] {
  const c = catalogue();
  const fileKeys = new Map<string, number>();
  const fileSlugs = new Set<string>();
  const fileIds = new Set<string>();
  const plans: Plan[] = [];

  rows.forEach((r, i) => {
    const v = (k: string) => (r[k] ?? "").trim();
    const line = i + 2;
    const reasons: string[] = [];
    const plan: Plan = { line, name: v("name_en") || v("sku") || say.plan("noName"), status: "error", reasons, changes: [], data: null, productId: null };
    plans.push(plan);

    // which product: SKU first, then brand + name + variant
    const bySku = v("sku") ? c.bySku.get(v("sku").toLowerCase()) : undefined;
    const rowKey = v("name_en") ? matchKey(v("brand") || bySku?.brand, v("name_en"), v("variant") || (bySku?.variant ?? "")) : null;
    const byKey = rowKey ? c.byKey.get(rowKey) : undefined;
    if (bySku && byKey && bySku.id !== byKey.id) {
      reasons.push(say.plan("skuNameMismatch", { sku: v("sku"), skuName: bySku.nameEn, keyName: byKey.nameEn }));
      return;
    }
    const cur = bySku ?? byKey;
    if (!cur && !v("name_en")) {
      reasons.push(v("sku") ? say.plan("unknownSku", { sku: v("sku") }) : say.plan("nameRequired"));
      return;
    }
    if (cur) {
      plan.name = cur.nameEn;
      plan.match = { id: cur.id, name: cur.nameEn, thumb: c.thumbs.get(cur.id) ?? null };
      if (fileIds.has(cur.id)) reasons.push(say.plan("repeated"));
      fileIds.add(cur.id);
    } else {
      for (const k of ["category", "price_egp"]) if (!v(k)) reasons.push(say.plan("requiredForNew", { column: k }));
    }
    if (v("price_egp") && !/^\d+$/.test(v("price_egp"))) reasons.push(say.plan("price"));
    if (v("stock") && !/^\d+$/.test(v("stock"))) reasons.push(say.plan("stock"));
    if (v("category") && !c.cats.has(v("category"))) reasons.push(say.plan("unknownCategory", { category: v("category") }));

    // blank cells keep the current value
    const keep = <T,>(k: string, now: T | undefined, conv: (s: string) => T, fallback: T): T => (v(k) ? conv(v(k)) : (now ?? fallback));
    const specs: Record<string, string> = { ...(cur?.specs ?? {}) };
    for (const [k, val] of Object.entries(r)) if (k.startsWith("spec_") && val.trim()) specs[k.slice(5)] = val.trim();
    const nameEn = keep("name_en", cur?.nameEn, String, "");
    const variant = keep("variant", cur?.variant, String, "");
    const brand = keep("brand", cur?.brand, String, "");
    const key = matchKey(brand, nameEn, variant);

    let slug = keep("slug", cur?.slug, String, "");
    if (!slug) {
      // a new product: from the name (and variant), made unique
      const base = slugify(`${nameEn} ${variant}`) || "product";
      slug = base;
      for (let n = 2; c.bySlug.has(slug) || fileSlugs.has(slug); n++) slug = `${base}-${n}`;
    }
    const slugOwner = c.bySlug.get(slug);
    if (slugOwner && slugOwner.id !== cur?.id) reasons.push(say.plan("slugTaken", { name: slugOwner.nameEn }));
    if (fileSlugs.has(slug) && !cur) reasons.push(say.plan("slugTwice"));
    fileSlugs.add(slug);

    const keyOwner = c.byKey.get(key);
    if (keyOwner && keyOwner.id !== cur?.id) reasons.push(say.plan("keyTaken", { name: keyOwner.nameEn }));
    if (fileKeys.has(key) && !cur) reasons.push(say.plan("keyTwice", { line: fileKeys.get(key)! }));

    const stockCell = v("stock");
    const from = cur ? cur.stock : null;
    const to = cur ? (stockCell ? (mode === "add" ? cur.stock + Number(stockCell) : Number(stockCell)) : cur.stock) : Number(stockCell || 0);
    plan.stock = { from, to };

    const candidate = {
      sku: keep("sku", cur?.sku, String, ""),
      slug,
      category: keep("category", cur?.categoryId ? c.catSlugById.get(cur.categoryId) : undefined, String, ""),
      subcategories: keep("subcategories", cur?.subcategories, list, []),
      brand,
      variant,
      nameEn,
      nameAr: keep("name_ar", cur?.nameAr, String, ""),
      summaryEn: keep("summary_en", cur?.summaryEn, String, ""),
      summaryAr: keep("summary_ar", cur?.summaryAr, String, ""),
      descriptionEn: keep("description_en", cur?.descriptionEn, String, ""),
      descriptionAr: keep("description_ar", cur?.descriptionAr, String, ""),
      priceEgp: keep<number | string>("price_egp", cur?.priceEgp, String, ""),
      compareAtPriceEgp: keep<number | string | null>("compare_at_price_egp", cur?.compareAtPriceEgp, String, null),
      stock: to,
      isActive: keep("is_active", cur?.isActive, bool, true),
      badges: keep("badges", cur?.badges, list, []),
      specs,
    };
    const parsed = productInput.safeParse(candidate);
    if (!parsed.success)
      for (const issue of parsed.error.issues) {
        const f = String(issue.path[0] ?? "");
        reasons.push(`${FIELDS.find(([k]) => k === f)?.[1] ?? (f || "row")}: ${say.field(f)}`);
      }
    const skuValue = parsed.success ? parsed.data.sku || cur?.sku || skuFromKey(key) : "";
    const skuOwner = skuValue ? c.bySku.get(skuValue.toLowerCase()) : undefined;
    if (skuOwner && skuOwner.id !== cur?.id) reasons.push(say.plan("skuTaken", { name: skuOwner.nameEn }));

    if (!cur) {
      fileKeys.set(key, line);
      // a near-duplicate of something already in the catalogue (or earlier in the file): ask, never merge
      const near = c.rows.find((p) => p.matchKey && similarKeys(key, p.matchKey));
      const nearInFile = [...fileKeys].find(([k, l]) => l !== line && similarKeys(key, k));
      if (near) plan.warning = say.plan("similar", { name: near.nameEn });
      else if (nearInFile) plan.warning = say.plan("similarInFile", { line: nearInFile[1] });
    }

    const urls = list(v("image_urls"));
    const files = list(v("image_files"));
    if (urls.length || files.length) {
      const invalid = urls.filter((u) => !/^https:\/\/[^\s/$.?#].[^\s]*$/i.test(u));
      plan.images = {
        urls: urls.filter((u) => !invalid.includes(u)),
        files,
        invalid,
        skip: cur && c.thumbs.has(cur.id) ? say.plan("hasImages") : undefined,
      };
    }

    if (reasons.length || !parsed.success) return;
    plan.data = { ...parsed.data, sku: skuValue };
    plan.productId = cur?.id ?? null;
    plan.status = cur ? "update" : "new";
    if (cur) {
      const before: Record<string, unknown> = {
        ...cur,
        category: cur.categoryId ? c.catSlugById.get(cur.categoryId) : "",
      };
      for (const [f, label] of FIELDS) {
        const a = show(before[f]);
        const b = show(plan.data[f]);
        if (a !== b) plan.changes.push({ field: label, from: clip(a), to: clip(b) });
      }
      for (const k of new Set([...Object.keys(cur.specs), ...Object.keys(plan.data.specs)]))
        if ((cur.specs[k] ?? "") !== (plan.data.specs[k] ?? "")) plan.changes.push({ field: `spec_${k}`, from: clip(cur.specs[k] ?? ""), to: clip(plan.data.specs[k] ?? "") });
    }
  });
  return plans;
}

/** What the browser sees: the plan without the internal data. */
export const publicPlan = (plans: Plan[]): RowPlan[] => plans.map(({ data: _d, productId: _p, ...r }) => r);

export type ImportResult = { line: number; name: string; status: "created" | "updated" | "skipped"; reason?: string; productId?: string; stock?: { from: number | null; to: number } };

/**
 * Writes the valid rows in one transaction. Rows with a warning import only when their line is in `confirmed`.
 * `onWrite` runs inside the transaction for each written row (stock movements hook in here).
 */
export function runImport(
  rows: CsvRow[],
  mode: StockMode,
  confirmed: number[],
  say: ImportText,
  onWrite?: (tx: Parameters<Parameters<typeof db.transaction>[0]>[0], productId: string, stock: { from: number | null; to: number }) => void,
): ImportResult[] {
  const plans = planImport(rows, mode, say);
  const ok = new Set(confirmed);
  const cats = categoryIds();
  const results: ImportResult[] = [];
  db.transaction((tx) => {
    for (const p of plans) {
      if (p.status === "error" || !p.data) {
        results.push({ line: p.line, name: p.name, status: "skipped", reason: p.reasons.join("; ") });
        continue;
      }
      if (p.warning && !ok.has(p.line)) {
        results.push({ line: p.line, name: p.name, status: "skipped", reason: say.plan("notConfirmed") });
        continue;
      }
      const values = row(p.data, cats.get(p.data.category)!);
      let id = p.productId;
      if (id) tx.update(P).set({ ...values, updatedAt: new Date() }).where(eq(P.id, id)).run();
      else id = tx.insert(P).values(values).returning({ id: P.id }).get().id;
      onWrite?.(tx, id, p.stock!);
      results.push({ line: p.line, name: p.data.nameEn, status: p.productId ? "updated" : "created", productId: id, stock: p.stock });
    }
  });
  return results;
}
