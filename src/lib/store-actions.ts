"use server";

import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import type { BuildParts } from "@/db/schema";
import { CATALOG_TAG } from "./catalog-server";
import { getUser } from "./session";
import { moveStock } from "./stock";

/*
 * The customer's server actions. SQLite has no row-level security, so every query here is scoped to the signed-in
 * user's id from the session; nothing takes a user id from the browser.
 */

const P = schema.products;
const lineSchema = z.object({ slug: z.string().min(1).max(200), qty: z.number().int().min(1).max(99) });
const linesSchema = z.array(lineSchema).max(100);
/** slot → [{ slug, qty }], the builder's own shape */
const buildSchema = z.record(z.string().max(20), z.array(lineSchema).max(10));

type Line = z.infer<typeof lineSchema>;

/** slugs → product ids, active products only */
function idsBySlug(slugs: string[]) {
  if (!slugs.length) return new Map<string, { id: string; slug: string; priceEgp: number }>();
  const rows = db.select({ id: P.id, slug: P.slug, priceEgp: P.priceEgp }).from(P).where(and(inArray(P.slug, slugs), eq(P.isActive, true))).all();
  return new Map(rows.map((r) => [r.slug, r]));
}

function toParts(build: z.infer<typeof buildSchema>): { parts: BuildParts; total: number } {
  const found = idsBySlug(Object.values(build).flatMap((ls) => ls.map((l) => l.slug)));
  const parts: BuildParts = {};
  let total = 0;
  for (const [slot, ls] of Object.entries(build)) {
    const list = ls.flatMap((l) => {
      const p = found.get(l.slug);
      if (!p) return [];
      total += p.priceEgp * l.qty;
      return [{ productId: p.id, qty: l.qty }];
    });
    if (list.length) parts[slot] = list;
  }
  return { parts, total };
}

/* ---------- cart ---------- */

function readCart(userId: string): Line[] {
  return db
    .select({ slug: P.slug, qty: schema.cartItems.quantity })
    .from(schema.cartItems)
    .innerJoin(schema.carts, eq(schema.carts.id, schema.cartItems.cartId))
    .innerJoin(P, eq(P.id, schema.cartItems.productId))
    .where(and(eq(schema.carts.userId, userId), eq(P.isActive, true)))
    .all();
}

function writeCart(userId: string, lines: Line[]) {
  const found = idsBySlug(lines.map((l) => l.slug));
  db.transaction((tx) => {
    const cart = tx
      .insert(schema.carts)
      .values({ userId })
      .onConflictDoUpdate({ target: schema.carts.userId, set: { updatedAt: new Date() } })
      .returning({ id: schema.carts.id })
      .get();
    tx.delete(schema.cartItems).where(eq(schema.cartItems.cartId, cart.id)).run();
    for (const l of lines) {
      const p = found.get(l.slug);
      if (p) tx.insert(schema.cartItems).values({ cartId: cart.id, productId: p.id, quantity: l.qty }).onConflictDoNothing().run();
    }
  });
}

/** Right after sign-in: the guest cart joins the account cart, quantities added together. Returns the merged cart. */
export async function mergeCart(guest: Line[], max: number): Promise<Line[] | null> {
  const user = await getUser();
  if (!user) return null;
  const merged = new Map(readCart(user.id).map((l) => [l.slug, l.qty]));
  for (const l of linesSchema.parse(guest)) merged.set(l.slug, Math.min(max, (merged.get(l.slug) ?? 0) + l.qty));
  // never more than is in stock (sold-out lines stay, so the cart can say so)
  const stock = new Map(
    merged.size
      ? db.select({ slug: P.slug, stock: P.stock }).from(P).where(inArray(P.slug, [...merged.keys()])).all().map((r) => [r.slug, r.stock] as const)
      : []
  );
  const lines = [...merged].map(([slug, qty]) => {
    const left = stock.get(slug);
    return { slug, qty: left && left > 0 ? Math.min(qty, left) : qty };
  });
  writeCart(user.id, lines);
  return lines;
}

export async function getAccountCart(): Promise<Line[] | null> {
  const user = await getUser();
  return user ? readCart(user.id) : null;
}

export async function saveAccountCart(lines: Line[]) {
  const user = await getUser();
  if (user) writeCart(user.id, linesSchema.parse(lines));
}

/* ---------- checkout ---------- */

const orderSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{6,19}$/),
  address: z.string().trim().min(5).max(300),
  city: z.string().trim().min(2).max(80),
  notes: z.string().trim().max(500).default(""),
  lines: linesSchema.min(1),
  build: buildSchema.nullable().default(null),
});

export type PlaceOrderResult = { ok: true; orderNumber: string } | { ok: false; error: "auth" | "invalid" | "stock" | "gone"; slugs?: string[] };

class StockError extends Error {
  constructor(public slugs: string[], public kind: "stock" | "gone") {
    super(kind);
  }
}

/**
 * Creates the order and its items and takes the stock (with its stock movements), all in one transaction. SQLite runs
 * one write transaction at a time and each decrement only applies while `stock >= quantity`, so two customers can't
 * both buy the last one.
 */
export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "auth" };
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const o = parsed.data;
  const build = o.build ? toParts(o.build) : null;

  try {
    const orderNumber = db.transaction((tx) => {
      const rows = tx.select().from(P).where(and(inArray(P.slug, o.lines.map((l) => l.slug)), eq(P.isActive, true))).all();
      const bySlug = new Map(rows.map((r) => [r.slug, r]));
      const gone = o.lines.filter((l) => !bySlug.has(l.slug)).map((l) => l.slug);
      if (gone.length) throw new StockError(gone, "gone");

      const subtotal = o.lines.reduce((n, l) => n + bySlug.get(l.slug)!.priceEgp * l.qty, 0);
      const order = tx
        .insert(schema.orders)
        .values({
          orderNumber: `tmp-${crypto.randomUUID()}`,
          userId: user.id,
          customerName: o.name,
          phone: o.phone,
          address: o.address,
          city: o.city,
          notes: o.notes,
          subtotalEgp: subtotal,
          totalEgp: subtotal,
          buildParts: build && Object.keys(build.parts).length ? build.parts : null,
        })
        .returning({ id: schema.orders.id })
        .get();
      const orderNumber = `XL-${String(order.id).padStart(6, "0")}`;
      tx.update(schema.orders).set({ orderNumber }).where(eq(schema.orders.id, order.id)).run();
      // take the stock, each with its movement; any shortfall throws and rolls the whole order back
      const short = o.lines.filter((l) => !moveStock(tx, { productId: bySlug.get(l.slug)!.id, change: -l.qty, reason: "order", reference: orderNumber })).map((l) => l.slug);
      if (short.length) throw new StockError(short, "stock");
      for (const l of o.lines) {
        const p = bySlug.get(l.slug)!;
        tx.insert(schema.orderItems).values({ orderId: order.id, productId: p.id, sku: p.sku, nameSnapshot: p.nameEn, priceEgp: p.priceEgp, quantity: l.qty }).run();
      }
      // the account cart is now the order
      const cart = tx.select({ id: schema.carts.id }).from(schema.carts).where(eq(schema.carts.userId, user.id)).get();
      if (cart) tx.delete(schema.cartItems).where(eq(schema.cartItems.cartId, cart.id)).run();
      // remember the phone for next time
      tx.update(schema.profiles).set({ phone: o.phone }).where(eq(schema.profiles.id, user.id)).run();
      return orderNumber;
    });
    // stock labels on the site change with the order
    updateTag(CATALOG_TAG);
    return { ok: true, orderNumber };
  } catch (e) {
    if (e instanceof StockError) return { ok: false, error: e.kind, slugs: e.slugs };
    throw e;
  }
}

/* ---------- saved builds ---------- */

export async function saveBuild(name: string, build: unknown): Promise<{ ok: boolean; error?: "auth" | "invalid" }> {
  const user = await getUser();
  if (!user) return { ok: false, error: "auth" };
  const b = buildSchema.safeParse(build);
  const n = z.string().trim().min(1).max(80).safeParse(name);
  if (!b.success || !n.success) return { ok: false, error: "invalid" };
  const { parts, total } = toParts(b.data);
  if (!Object.keys(parts).length) return { ok: false, error: "invalid" };
  db.insert(schema.savedBuilds).values({ userId: user.id, name: n.data, parts, totalEgp: total }).run();
  return { ok: true };
}

export async function deleteBuild(id: number) {
  const user = await getUser();
  if (!user) return;
  db.delete(schema.savedBuilds).where(and(eq(schema.savedBuilds.id, z.number().int().parse(id)), eq(schema.savedBuilds.userId, user.id))).run();
}

/* ---------- quote requests ---------- */

/** The builder's "Get a quote" still opens WhatsApp; this keeps a copy so the team sees it in /admin. */
export async function recordQuote(build: unknown) {
  const b = buildSchema.safeParse(build);
  if (!b.success) return;
  const user = await getUser();
  const { parts, total } = toParts(b.data);
  if (!Object.keys(parts).length) return;
  // one row per build and person a minute is plenty (repeated clicks open WhatsApp again)
  const recent = db
    .select({ id: schema.quoteRequests.id, parts: schema.quoteRequests.buildParts, at: schema.quoteRequests.createdAt })
    .from(schema.quoteRequests)
    .orderBy(desc(schema.quoteRequests.id))
    .limit(1)
    .get();
  if (recent && JSON.stringify(recent.parts) === JSON.stringify(parts) && Date.now() - recent.at.getTime() < 60_000) return;
  db.insert(schema.quoteRequests)
    .values({ userId: user?.id ?? null, buildParts: parts, totalEgp: total, name: user?.name ?? "", email: user?.email ?? "", phone: user?.phone ?? "", message: "WhatsApp quote from /build" })
    .run();
}
