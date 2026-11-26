"use server";

import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { cookies } from "next/headers";
import sharp from "sharp";
import { z } from "zod";
import { db, schema } from "@/db";
import { ORDER_STATUSES, QUOTE_STATUSES } from "@/db/schema";
import { CATALOG_TAG } from "@/lib/catalog-server";
import { CSV_COLUMNS, productInput, slugify, type ProductInput } from "@/lib/product-schema";
import { matchKey, skuFromKey } from "@/lib/match-key";
import { categoryIds, row } from "@/lib/product-write";
import { downloadImage, removeBackdropIfUnused, removeFileIfUnused, storeBackdrop, storeImage, toWebp } from "@/lib/images-server";
import { BACKDROP_THEMES, backdropPath, cleanNameFormat, HOME_LIST_MAX, HOME_LISTS, setBackdropPath, setHomeList, setNameFormat, SETTINGS_TAG } from "@/lib/site-settings";
import { moveStock, recordMovement } from "@/lib/stock";
import { planImport, publicPlan, runImport, type CsvRow, type ImportResult, type ImportText, type RowPlan, type StockMode } from "@/lib/csv-import";
import { ADMIN_LOCALE_COOKIE, getAdmin, type AdminT } from "@/lib/admin-i18n";
import { auth } from "@/lib/auth";
import { requireAdmin } from "@/lib/session";

/* Every action starts with requireAdmin(): a non-admin gets a 404 even when calling the action directly. Messages
   come back in the admin's language (lib/admin-i18n.ts). */

/** The admin's language for every admin page: a cookie, since /admin has no /en or /ar in its address. */
export async function setAdminLocale(locale: string) {
  await requireAdmin();
  (await cookies()).set(ADMIN_LOCALE_COOKIE, locale === "ar" ? "ar" : "en", { path: "/admin", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
}

/** One message per invalid field (the schema's own messages are English). */
const fieldError = (t: AdminT, field: string) => (t.has(`validation.${field}`) ? t(`validation.${field}`) : t("validation.default"));

const P = schema.products;
const I = schema.productImages;

export type SaveResult = { ok: true; id: string; matched?: string } | { ok: false; errors: Record<string, string> };

/* ---------- products ---------- */

/**
 * Creates or updates a product. A new product whose brand + name + variant (match key) is already in the catalogue
 * updates that product instead, keeping its images; the result says so. The SKU is optional and generated from the
 * match key when empty.
 */
export async function saveProduct(id: string | null, input: unknown): Promise<SaveResult> {
  await requireAdmin();
  const { t } = await getAdmin();
  const parsed = productInput.safeParse(input);
  if (!parsed.success) return { ok: false, errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0] ?? "form"), fieldError(t, String(i.path[0]))])) };
  const p = parsed.data;
  const categoryId = categoryIds().get(p.category);
  if (!categoryId) return { ok: false, errors: { category: t("validation.unknownCategory") } };
  const key = matchKey(p.brand, p.nameEn, p.variant);
  const byKey = db.select({ id: P.id, nameEn: P.nameEn, sku: P.sku }).from(P).where(eq(P.matchKey, key)).get();
  let matched: string | undefined;
  if (byKey && byKey.id !== id) {
    if (id) return { ok: false, errors: { nameEn: t("validation.duplicate", { name: byKey.nameEn }) } };
    id = byKey.id;
    matched = byKey.nameEn;
  }
  const current = id ? db.select({ sku: P.sku }).from(P).where(eq(P.id, id)).get() : undefined;
  const sku = p.sku || current?.sku || skuFromKey(key);
  const clash = db
    .select({ id: P.id, sku: P.sku, slug: P.slug })
    .from(P)
    .where(sql`(${P.sku} = ${sku} or ${P.slug} = ${p.slug}) and ${P.id} is not ${id}`)
    .get();
  if (clash) return { ok: false, errors: clash.sku === sku ? { sku: t("validation.skuTaken") } : { slug: t("validation.slugTaken") } };
  const admin = await requireAdmin();
  const before = id ? db.select({ stock: P.stock }).from(P).where(eq(P.id, id)).get()?.stock : undefined;
  const savedId = db.transaction((tx) => {
    let saved = id;
    if (id) tx.update(P).set({ ...row({ ...p, sku }, categoryId), updatedAt: new Date() }).where(eq(P.id, id)).run();
    else saved = tx.insert(P).values(row({ ...p, sku }, categoryId)).returning({ id: P.id }).get().id;
    // a stock edit in the form is a manual adjustment; a new product's stock is its opening stock
    recordMovement(tx, { productId: saved!, change: p.stock - (before ?? 0), reason: before == null ? "initial" : "manual_adjust", adminUserId: admin.id, note: "set in the product form" });
    return saved!;
  });
  updateTag(CATALOG_TAG);
  return { ok: true, id: savedId, matched };
}

/** Archive instead of delete: orders keep pointing at the product, and it can come back. */
export async function setProductActive(id: string, active: boolean) {
  await requireAdmin();
  db.update(P).set({ isActive: active, updatedAt: new Date() }).where(eq(P.id, id)).run();
  updateTag(CATALOG_TAG);
}

/** The inventory page's manual adjustment: a signed amount and a required note. */
export async function adjustStock(productId: string, amount: number, note: string): Promise<{ ok: boolean; error?: string }> {
  const admin = await requireAdmin();
  const { t } = await getAdmin();
  const change = z.number().int().min(-100_000).max(100_000).refine((n) => n !== 0).safeParse(amount);
  const why = z.string().trim().min(3).max(300).safeParse(note);
  if (!change.success) return { ok: false, error: t("history.errAmount") };
  if (!why.success) return { ok: false, error: t("history.errNote") };
  const ok = db.transaction((tx) => moveStock(tx, { productId, change: change.data, reason: "manual_adjust", adminUserId: admin.id, note: why.data }));
  if (!ok) return { ok: false, error: t("history.errBelowZero") };
  updateTag(CATALOG_TAG);
  return { ok: true };
}

/* ---------- images ---------- */

export type AdminImage = { id: number; url: string; altEn: string; altAr: string; isPrimary: boolean };

export async function listImages(productId: string): Promise<AdminImage[]> {
  await requireAdmin();
  return db
    .select()
    .from(I)
    .where(eq(I.productId, productId))
    .orderBy(asc(I.sortOrder), asc(I.id))
    .all()
    .map((i) => ({ id: i.id, url: `/media/product-images/${i.storagePath}`, altEn: i.altEn, altAr: i.altAr, isPrimary: i.isPrimary }));
}

/** One already-compressed image per call (the browser converts to WebP, max ~1600px, before upload). */
/** One image per call, already compressed to WebP in the browser; identical images share one stored file. */
export async function uploadImage(productId: string, form: FormData): Promise<{ ok: boolean; error?: string; reused?: boolean }> {
  await requireAdmin();
  const { t } = await getAdmin();
  const file = form.get("file");
  if (!(file instanceof File)) return { ok: false, error: t("images.noFile") };
  if (!/^image\/(webp|jpeg|png|avif)$/.test(file.type)) return { ok: false, error: t("images.notImage") };
  if (file.size > 6 * 1024 * 1024) return { ok: false, error: t("images.tooLarge") };
  const product = db.select({ id: P.id, nameEn: P.nameEn, nameAr: P.nameAr }).from(P).where(eq(P.id, productId)).get();
  if (!product) return { ok: false, error: t("images.unknownProduct") };
  let buffer = Buffer.from(await file.arrayBuffer());
  try {
    // anything that isn't WebP yet goes through the same transparency-keeping encoder
    if (file.type !== "image/webp") buffer = (await toWebp(buffer)).buffer;
    else if (!(await sharp(buffer).metadata()).width) throw new Error();
  } catch {
    return { ok: false, error: t("images.unreadable") };
  }
  const r = await storeImage(product.id, buffer, { en: product.nameEn, ar: product.nameAr });
  updateTag(CATALOG_TAG);
  return { ok: true, reused: r.reused };
}

export type UrlResult = { url: string; ok: boolean; error?: string; transparent?: boolean; reused?: boolean };

/**
 * Downloads up to 5 image URLs for one product (the CSV import calls this in batches, so no request runs long).
 * https only, public addresses only, image types, 10 MB, a timeout; each URL succeeds or fails on its own.
 */
export async function importImageUrls(productId: string, urls: string[]): Promise<UrlResult[]> {
  await requireAdmin();
  const list = z.array(z.string().max(2000)).max(5).parse(urls);
  const product = db.select({ id: P.id, nameEn: P.nameEn, nameAr: P.nameAr }).from(P).where(eq(P.id, productId)).get();
  if (!product) return list.map((url) => ({ url, ok: false, error: "unknown product" }));
  const results: UrlResult[] = [];
  for (const url of list) {
    try {
      const { buffer, transparent } = await toWebp(await downloadImage(url));
      const r = await storeImage(product.id, buffer, { en: product.nameEn, ar: product.nameAr });
      results.push({ url, ok: true, transparent, reused: r.reused });
    } catch (e) {
      results.push({ url, ok: false, error: e instanceof Error ? e.message : "failed" });
    }
  }
  updateTag(CATALOG_TAG);
  return results;
}

export async function reorderImages(productId: string, ids: number[]) {
  await requireAdmin();
  db.transaction((tx) => ids.forEach((id, i) => tx.update(I).set({ sortOrder: i }).where(and(eq(I.id, id), eq(I.productId, productId))).run()));
  updateTag(CATALOG_TAG);
}

export async function setPrimaryImage(productId: string, id: number) {
  await requireAdmin();
  db.transaction((tx) => {
    tx.update(I).set({ isPrimary: false }).where(eq(I.productId, productId)).run();
    tx.update(I).set({ isPrimary: true }).where(and(eq(I.id, id), eq(I.productId, productId))).run();
  });
  updateTag(CATALOG_TAG);
}

export async function updateImageAlt(id: number, altEn: string, altAr: string) {
  await requireAdmin();
  db.update(I).set({ altEn: altEn.slice(0, 200), altAr: altAr.slice(0, 200) }).where(eq(I.id, id)).run();
}

export async function deleteImage(id: number) {
  await requireAdmin();
  const img = db.select().from(I).where(eq(I.id, id)).get();
  if (!img) return;
  db.delete(I).where(eq(I.id, id)).run();
  // the next image becomes the main one
  if (img.isPrimary) {
    const next = db.select({ id: I.id }).from(I).where(eq(I.productId, img.productId)).orderBy(asc(I.sortOrder), asc(I.id)).get();
    if (next) db.update(I).set({ isPrimary: true }).where(eq(I.id, next.id)).run();
  }
  // shared files (same image on several products) stay until the last row using them is gone
  await removeFileIfUnused(img.storagePath);
  updateTag(CATALOG_TAG);
}

/* ---------- appearance: the backdrop behind product photos ---------- */

const themeSchema = z.enum(BACKDROP_THEMES);

/** Replaces one theme's product backdrop. The browser compresses to WebP first; the server re-encodes whatever arrives. */
export async function uploadBackdrop(theme: string, form: FormData): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const { t } = await getAdmin();
  const which = themeSchema.safeParse(theme);
  if (!which.success) return { ok: false, error: t("validation.default") };
  const file = form.get("file");
  if (!(file instanceof File)) return { ok: false, error: t("images.noFile") };
  if (!/^image\/(webp|jpeg|png|avif)$/.test(file.type)) return { ok: false, error: t("images.notImage") };
  if (file.size > 6 * 1024 * 1024) return { ok: false, error: t("images.tooLarge") };
  let buffer: Buffer;
  try {
    buffer = (await toWebp(Buffer.from(await file.arrayBuffer()))).buffer;
  } catch {
    return { ok: false, error: t("images.unreadable") };
  }
  const before = backdropPath(which.data);
  const rel = await storeBackdrop(buffer);
  setBackdropPath(which.data, rel);
  if (before && before !== rel) await removeBackdropIfUnused(before, BACKDROP_THEMES.map(backdropPath));
  updateTag(SETTINGS_TAG);
  return { ok: true };
}

/** Back to the built-in backdrop for one theme. */
export async function resetBackdrop(theme: string) {
  await requireAdmin();
  const which = themeSchema.parse(theme);
  const before = backdropPath(which);
  setBackdropPath(which, null);
  if (before) await removeBackdropIfUnused(before, BACKDROP_THEMES.map(backdropPath));
  updateTag(SETTINGS_TAG);
}

/** How product names look on the store. Unknown values fall back to the store default (cleanNameFormat). */
export async function saveNameFormat(format: unknown): Promise<{ ok: boolean }> {
  await requireAdmin();
  setNameFormat(cleanNameFormat(format));
  updateTag(SETTINGS_TAG);
  return { ok: true };
}

/* ---------- home page picks ---------- */

const homeListSchema = z.enum(HOME_LISTS);

/** One home page list: the chosen product ids in order, or null to go back to the store's automatic choice. */
export async function saveHomeList(list: string, ids: string[] | null): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const { t } = await getAdmin();
  const which = homeListSchema.safeParse(list);
  if (!which.success) return { ok: false, error: t("validation.default") };
  if (ids != null) {
    const parsed = z.array(z.string().min(1).max(200)).max(HOME_LIST_MAX[which.data]).safeParse(ids);
    if (!parsed.success) return { ok: false, error: t("home.tooMany", { max: HOME_LIST_MAX[which.data] }) };
    // only products that exist (inactive ones are kept: they reappear when switched back on)
    const known = new Set(
      parsed.data.length
        ? db.select({ id: schema.products.id }).from(schema.products).where(inArray(schema.products.id, parsed.data)).all().map((r) => r.id)
        : []
    );
    ids = parsed.data.filter((id) => known.has(id));
  }
  setHomeList(which.data, ids);
  updateTag(SETTINGS_TAG);
  return { ok: true };
}

/* ---------- CSV import (planning and writing live in lib/csv-import.ts) ---------- */

const rowsSchema = z.array(z.record(z.string(), z.string())).max(5000);
const modeSchema = z.enum(["add", "replace"]);

async function importText(): Promise<ImportText> {
  const { t } = await getAdmin();
  return { plan: (key, values) => t(`import.plan.${key}`, values), field: (name) => fieldError(t, name) };
}

export async function previewCsv(rows: CsvRow[], mode: StockMode): Promise<RowPlan[]> {
  await requireAdmin();
  return publicPlan(planImport(rowsSchema.parse(rows), modeSchema.parse(mode), await importText()));
}

export async function importCsv(rows: CsvRow[], mode: StockMode, confirmed: number[]): Promise<ImportResult[]> {
  const admin = await requireAdmin();
  const say = await importText();
  // one id per import, so the inventory history can tell which file a change came from
  const importId = `import-${new Date().toISOString().slice(0, 19).replace(/[-:T]/g, "")}`;
  const results = runImport(rowsSchema.parse(rows), modeSchema.parse(mode), z.array(z.number().int()).parse(confirmed), say, (tx, productId, stock) =>
    recordMovement(tx, { productId, change: stock.to - (stock.from ?? 0), reason: stock.from == null ? "initial" : "import", reference: importId, adminUserId: admin.id }),
  );
  updateTag(CATALOG_TAG);
  return results;
}

/** The template's columns: the fixed ones, then spec_<key> for every spec key the catalogue uses. */
export async function csvTemplateColumns(): Promise<string[]> {
  await requireAdmin();
  const keys = new Set<string>();
  for (const { specs } of db.select({ specs: P.specs }).from(P).all()) Object.keys(specs).forEach((k) => keys.add(k));
  const { BUILD_KEYS } = await import("@/lib/specs");
  Object.keys(BUILD_KEYS).forEach((k) => keys.add(k));
  return [...CSV_COLUMNS, ...[...keys].sort().map((k) => `spec_${k}`)];
}

export async function productSkus(): Promise<{ id: string; sku: string }[]> {
  await requireAdmin();
  return db.select({ id: P.id, sku: P.sku }).from(P).all();
}

/* ---------- orders and quotes ---------- */

export type StatusResult = { ok: true } | { ok: false; error: string };

/**
 * Changes an order's status. Moving into "cancelled" puts the items back in stock; moving out of "cancelled" takes
 * them out again, or refuses when there isn't enough. The current status is read inside the transaction, so each
 * cancellation restocks exactly once however often the button is pressed.
 */
export async function setOrderStatus(id: number, status: string): Promise<StatusResult> {
  const admin = await requireAdmin();
  const next = z.enum(ORDER_STATUSES).parse(status);
  const short: string[] = [];
  try {
    db.transaction((tx) => {
    const order = tx.select({ status: schema.orders.status, orderNumber: schema.orders.orderNumber }).from(schema.orders).where(eq(schema.orders.id, id)).get();
    if (!order || order.status === next) return;
    const items = tx.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, id)).all().filter((i) => i.productId);
    if (next === "cancelled") {
      for (const i of items) moveStock(tx, { productId: i.productId!, change: i.quantity, reason: "order_cancelled", reference: order.orderNumber, adminUserId: admin.id });
    } else if (order.status === "cancelled") {
      for (const i of items)
        if (!moveStock(tx, { productId: i.productId!, change: -i.quantity, reason: "order", reference: order.orderNumber, adminUserId: admin.id, note: "order reopened after cancellation" }))
          short.push(i.nameSnapshot);
      if (short.length) {
        tx.rollback();
        return;
      }
    }
    tx.update(schema.orders).set({ status: next, updatedAt: new Date() }).where(eq(schema.orders.id, id)).run();
    });
  } catch (e) {
    // tx.rollback() throws to undo the partial re-take; anything else is a real error
    if (!short.length) throw e;
  }
  if (short.length) return { ok: false, error: (await getAdmin()).t("orders.notEnoughStock", { items: short.join(", ") }) };
  updateTag(CATALOG_TAG);
  return { ok: true };
}

export async function setQuoteStatus(id: number, status: string) {
  await requireAdmin();
  db.update(schema.quoteRequests).set({ status: z.enum(QUOTE_STATUSES).parse(status) }).where(eq(schema.quoteRequests.id, id)).run();
}

/* ---------- team ---------- */

export type TeamResult = { ok: true; message: string } | { ok: false; error: string };

const isAdminId = (id: string) => db.select({ role: schema.profiles.role }).from(schema.profiles).where(eq(schema.profiles.id, id)).get()?.role === "admin";
const setRole = (id: string, role: "admin" | "customer") =>
  db.insert(schema.profiles).values({ id, role }).onConflictDoUpdate({ target: schema.profiles.id, set: { role } }).run();
const emailOf = (id: string) => db.select({ email: schema.user.email }).from(schema.user).where(eq(schema.user.id, id)).get()?.email ?? "";

/**
 * Adds an admin. An email that already has an account is promoted and keeps its own password; a new email gets an
 * account (already verified: an admin vouches for it) with the name and password given here, for the admin to share.
 * Accounts are made through better-auth's internal adapter, so the admin doing this stays signed in as themselves.
 */
export async function addAdmin(input: { email: string; name: string; password: string }): Promise<TeamResult> {
  await requireAdmin();
  const { t } = await getAdmin();
  const ctx = await auth.$context;
  const { minPasswordLength: min, maxPasswordLength: max } = ctx.password.config;
  const email = z.email().max(254).safeParse(String(input.email ?? "").trim().toLowerCase());
  if (!email.success) return { ok: false, error: t("team.errEmail") };
  const found = await ctx.internalAdapter.findUserByEmail(email.data);
  if (found) {
    if (isAdminId(found.user.id)) return { ok: false, error: t("team.errAlready", { email: email.data }) };
    setRole(found.user.id, "admin");
    return { ok: true, message: t("team.promoted", { email: email.data }) };
  }
  const name = String(input.name ?? "").trim().slice(0, 100);
  const password = String(input.password ?? "");
  if (!name) return { ok: false, error: t("team.errName") };
  if (password.length < min || password.length > max) return { ok: false, error: t("team.errPassword", { min }) };
  const user = await ctx.internalAdapter.createUser({ email: email.data, name, emailVerified: true }, { method: "admin" });
  await ctx.internalAdapter.linkAccount({ userId: user.id, providerId: "credential", accountId: user.id, password: await ctx.password.hash(password) });
  setRole(user.id, "admin");
  return { ok: true, message: t("team.created", { email: email.data }) };
}

/** Back to a customer account. Nobody can remove themselves, so there is always at least one admin left. */
export async function removeAdmin(userId: string): Promise<TeamResult> {
  const me = await requireAdmin();
  const { t } = await getAdmin();
  if (userId === me.id) return { ok: false, error: t("team.errSelf") };
  if (!isAdminId(userId)) return { ok: false, error: t("team.errNotAdmin") };
  setRole(userId, "customer");
  return { ok: true, message: t("team.removed", { email: emailOf(userId) }) };
}

/** For a teammate who forgot theirs (password-reset emails need SMTP). Signs them out everywhere else. */
export async function setAdminPassword(userId: string, password: string): Promise<TeamResult> {
  const me = await requireAdmin();
  const { t } = await getAdmin();
  const ctx = await auth.$context;
  const { minPasswordLength: min, maxPasswordLength: max } = ctx.password.config;
  if (!isAdminId(userId)) return { ok: false, error: t("team.errNotAdmin") };
  if (password.length < min || password.length > max) return { ok: false, error: t("team.errPasswordShort", { min }) };
  await ctx.internalAdapter.updatePassword(userId, await ctx.password.hash(password));
  if (userId !== me.id) await ctx.internalAdapter.deleteUserSessions(userId);
  return { ok: true, message: t("team.passwordSet", { email: emailOf(userId) }) };
}
