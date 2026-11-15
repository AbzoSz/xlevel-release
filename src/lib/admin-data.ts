import "server-only";
import { and, asc, count, desc, eq, gte, like, lt, lte, ne, or, sql, sum, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import type { BuildParts, OrderStatus } from "@/db/schema";
import type { Locale } from "@/i18n/routing";

/* Reads for the admin pages. Callers have already passed requireAdmin(). */

const O = schema.orders;
const P = schema.products;


export function dashboard() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const month = new Date(now.getFullYear(), now.getMonth(), 1);
  return {
    ordersToday: db.select({ n: count() }).from(O).where(gte(O.createdAt, today)).get()!.n,
    revenueMonth: Number(db.select({ s: sum(O.totalEgp) }).from(O).where(and(gte(O.createdAt, month), ne(O.status, "cancelled"))).get()!.s ?? 0),
    pending: db.select({ n: count() }).from(O).where(eq(O.status, "pending")).get()!.n,
    lowStock: db
      .select({ id: P.id, sku: P.sku, name: P.nameEn, stock: P.stock })
      .from(P)
      .where(and(eq(P.isActive, true), lte(P.stock, 3)))
      .orderBy(asc(P.stock), asc(P.nameEn))
      .all(),
    latest: db.select().from(O).orderBy(desc(O.id)).limit(10).all(),
  };
}

export const PAGE_SIZE = 25;

export function productPage(q: { search?: string; category?: string; status?: string; page: number }) {
  const where: SQL[] = [];
  if (q.search) {
    const s = `%${q.search}%`;
    where.push(or(like(P.nameEn, s), like(P.nameAr, s), like(P.sku, s), like(P.brand, s))!);
  }
  if (q.category) where.push(eq(schema.categories.slug, q.category));
  if (q.status === "active") where.push(eq(P.isActive, true));
  if (q.status === "archived") where.push(eq(P.isActive, false));
  const filter = where.length ? and(...where) : undefined;
  const base = db.select({ n: count() }).from(P).leftJoin(schema.categories, eq(schema.categories.id, P.categoryId)).where(filter);
  const total = base.get()!.n;
  const rows = db
    .select({
      id: P.id,
      sku: P.sku,
      name: P.nameEn,
      brand: P.brand,
      category: schema.categories.slug,
      price: P.priceEgp,
      stock: P.stock,
      active: P.isActive,
      image: sql<string | null>`(select storage_path from product_images i where i.product_id = ${P.id} order by i.is_primary desc, i.sort_order, i.id limit 1)`,
    })
    .from(P)
    .leftJoin(schema.categories, eq(schema.categories.id, P.categoryId))
    .where(filter)
    .orderBy(desc(P.updatedAt), asc(P.nameEn))
    .limit(PAGE_SIZE)
    .offset((q.page - 1) * PAGE_SIZE)
    .all();
  return { rows, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** A category's name in the admin's language (the Arabic one can be empty). */
const catName = (c: { nameEn: string; nameAr: string }, locale: Locale) => (locale === "ar" && c.nameAr) || c.nameEn;

/** Departments (top-level categories) for filters and the product form. */
export const departments = (locale: Locale) =>
  db
    .select({ slug: schema.categories.slug, nameEn: schema.categories.nameEn, nameAr: schema.categories.nameAr })
    .from(schema.categories)
    .where(sql`${schema.categories.parentId} is null`)
    .orderBy(asc(schema.categories.sortOrder))
    .all()
    .map((c) => ({ slug: c.slug, name: catName(c, locale) }));

/** Every category's name by slug, for showing a product's category. */
export const categoryNames = (locale: Locale) => new Map(db.select().from(schema.categories).all().map((c) => [c.slug, catName(c, locale)]));

/** Sub-categories by department slug. */
export function subcategoriesByDepartment(locale: Locale) {
  const parent = sql`(select slug from categories c where c.id = ${schema.categories.parentId})`;
  const rows = db
    .select({ slug: schema.categories.slug, nameEn: schema.categories.nameEn, nameAr: schema.categories.nameAr, parent: sql<string>`${parent}` })
    .from(schema.categories)
    .where(sql`${schema.categories.parentId} is not null`)
    .orderBy(asc(schema.categories.sortOrder))
    .all();
  const out: Record<string, { slug: string; name: string }[]> = {};
  for (const r of rows) (out[r.parent] ??= []).push({ slug: r.slug.slice(r.parent.length + 1), name: catName(r, locale) });
  return out;
}

export function productForEdit(id: string) {
  const row = db.select({ p: P, category: schema.categories.slug }).from(P).leftJoin(schema.categories, eq(schema.categories.id, P.categoryId)).where(eq(P.id, id)).get();
  return row ? { ...row.p, category: row.category ?? "" } : null;
}

export function orderPage(q: { status?: string; from?: string; to?: string; page: number }) {
  const where: SQL[] = [];
  if (q.status) where.push(eq(O.status, q.status as OrderStatus));
  if (q.from) where.push(gte(O.createdAt, new Date(`${q.from}T00:00:00`)));
  if (q.to) where.push(lt(O.createdAt, new Date(new Date(`${q.to}T00:00:00`).getTime() + 86_400_000)));
  const filter = where.length ? and(...where) : undefined;
  const total = db.select({ n: count() }).from(O).where(filter).get()!.n;
  const rows = db
    .select({ o: O, items: sql<number>`(select coalesce(sum(quantity), 0) from order_items where order_id = ${O.id})` })
    .from(O)
    .where(filter)
    .orderBy(desc(O.id))
    .limit(PAGE_SIZE)
    .offset((q.page - 1) * PAGE_SIZE)
    .all();
  return { rows, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export function orderDetail(id: number) {
  const order = db.select().from(O).where(eq(O.id, id)).get();
  if (!order) return null;
  const items = db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, id)).orderBy(asc(schema.orderItems.id)).all();
  const account = db.select({ email: schema.user.email, name: schema.user.name }).from(schema.user).where(eq(schema.user.id, order.userId)).get();
  return { order, items, account };
}

/** Every product's name, slug and price by id (archived ones too), for showing stored builds. */
export function productIndex() {
  return new Map(db.select({ id: P.id, name: P.nameEn, slug: P.slug, price: P.priceEgp, active: P.isActive }).from(P).all().map((p) => [p.id, p]));
}

export type PartRow = { slot: string; name: string; qty: number; slug: string | null };

/** A stored build's parts as rows, and its /build link in the admin's language. */
export function describeParts(parts: BuildParts | null, index: ReturnType<typeof productIndex>, locale: Locale, deleted: string) {
  const rows: PartRow[] = [];
  const query = new URLSearchParams();
  for (const [slot, list] of Object.entries(parts ?? {})) {
    const slugs: string[] = [];
    for (const l of list) {
      const p = index.get(l.productId);
      rows.push({ slot, name: p?.name ?? deleted, qty: l.qty, slug: p?.slug ?? null });
      if (p?.active) slugs.push(l.qty > 1 ? `${p.slug}*${l.qty}` : p.slug);
    }
    if (slugs.length) query.set(slot, slugs.join(","));
  }
  return { rows, href: `/${locale}/build?${query}` };
}

export function allBuilds() {
  const users = new Map(db.select({ id: schema.user.id, email: schema.user.email, name: schema.user.name }).from(schema.user).all().map((u) => [u.id, u]));
  const saved = db.select().from(schema.savedBuilds).orderBy(desc(schema.savedBuilds.id)).all();
  const fromOrders = db.select().from(O).where(sql`${O.buildParts} is not null`).orderBy(desc(O.id)).all();
  const fromQuotes = db.select().from(schema.quoteRequests).where(sql`${schema.quoteRequests.buildParts} is not null`).orderBy(desc(schema.quoteRequests.id)).all();
  return { users, saved, fromOrders, fromQuotes };
}

export function quotes() {
  const users = new Map(db.select({ id: schema.user.id, email: schema.user.email }).from(schema.user).all().map((u) => [u.id, u.email]));
  return { users, rows: db.select().from(schema.quoteRequests).orderBy(desc(schema.quoteRequests.id)).all() };
}

/* ---------- inventory ---------- */

export type InventoryQuery = { search?: string; category?: string; filter?: string; sort?: string; page: number };

const SOLD = ["confirmed", "processing", "shipped", "delivered"];

/** Stock left, units sold on the website, units in pending orders and the last movement, per product. */
export function inventory(q: InventoryQuery, all = false) {
  const sold = sql<number>`(select coalesce(sum(oi.quantity), 0) from order_items oi join orders o on o.id = oi.order_id where oi.product_id = ${P.id} and o.status in (${sql.join(
    SOLD.map((s) => sql`${s}`),
    sql`, `,
  )}))`;
  const pending = sql<number>`(select coalesce(sum(oi.quantity), 0) from order_items oi join orders o on o.id = oi.order_id where oi.product_id = ${P.id} and o.status = 'pending')`;
  const last = sql<number | null>`(select max(m.created_at) from stock_movements m where m.product_id = ${P.id})`;
  const where: SQL[] = [];
  if (q.search) {
    const s = `%${q.search}%`;
    where.push(or(like(P.nameEn, s), like(P.sku, s), like(P.brand, s), like(P.variant, s))!);
  }
  if (q.category) where.push(eq(schema.categories.slug, q.category));
  if (q.filter === "low") where.push(lte(P.stock, 3));
  if (q.filter === "out") where.push(eq(P.stock, 0));
  const filter = where.length ? and(...where) : undefined;
  const order = { stock_asc: asc(P.stock), stock_desc: desc(P.stock), sold_desc: desc(sold), sold_asc: asc(sold) }[q.sort ?? "stock_asc"] ?? asc(P.stock);
  const total = db.select({ n: count() }).from(P).leftJoin(schema.categories, eq(schema.categories.id, P.categoryId)).where(filter).get()!.n;
  const base = db
    .select({
      id: P.id,
      sku: P.sku,
      name: P.nameEn,
      variant: P.variant,
      active: P.isActive,
      category: schema.categories.slug,
      stock: P.stock,
      sold,
      pending,
      last,
      image: sql<string | null>`(select storage_path from product_images i where i.product_id = ${P.id} order by i.is_primary desc, i.sort_order, i.id limit 1)`,
    })
    .from(P)
    .leftJoin(schema.categories, eq(schema.categories.id, P.categoryId))
    .where(filter)
    .orderBy(order, asc(P.nameEn));
  const rows = all ? base.all() : base.limit(PAGE_SIZE).offset((q.page - 1) * PAGE_SIZE).all();
  return { rows, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** One product's movement history, newest first, with the order each one belongs to (when it has one). */
export function movements(productId: string) {
  const M = schema.stockMovements;
  return db
    .select({ m: M, orderId: O.id, admin: schema.user.email })
    .from(M)
    .leftJoin(O, eq(O.orderNumber, M.reference))
    .leftJoin(schema.user, eq(schema.user.id, M.adminUserId))
    .where(eq(M.productId, productId))
    .orderBy(desc(M.createdAt), desc(M.id))
    .all();
}

/* ---------- team ---------- */

/** Everyone with the admin role, oldest account first. */
export function admins() {
  return db
    .select({ id: schema.user.id, name: schema.profiles.fullName, accountName: schema.user.name, email: schema.user.email, createdAt: schema.user.createdAt })
    .from(schema.user)
    .innerJoin(schema.profiles, eq(schema.profiles.id, schema.user.id))
    .where(eq(schema.profiles.role, "admin"))
    .orderBy(asc(schema.user.createdAt))
    .all()
    .map((a) => ({ ...a, name: a.name || a.accountName }));
}
