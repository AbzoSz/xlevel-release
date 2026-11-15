import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { BuildParts } from "@/db/schema";
import { productsById } from "./catalog";
import type { Build } from "./build";

const O = schema.orders;

/** A stored build (parts by product id) as the builder's slot → slug shape, skipping products no longer sold. */
export function toBuild(parts: BuildParts | null | undefined): Build {
  const b: Record<string, { slug: string; qty: number }[]> = {};
  for (const [slot, list] of Object.entries(parts ?? {})) {
    const ls = list.flatMap((l) => (productsById[l.productId] ? [{ slug: productsById[l.productId].slug, qty: l.qty }] : []));
    if (ls.length) b[slot] = ls;
  }
  return b as Build;
}

export const partCount = (parts: BuildParts | null | undefined) => Object.values(parts ?? {}).reduce((n, l) => n + l.length, 0);

export function myOrders(userId: string) {
  return db
    .select({ id: O.id, orderNumber: O.orderNumber, status: O.status, totalEgp: O.totalEgp, createdAt: O.createdAt, items: sql<number>`(select coalesce(sum(quantity), 0) from order_items where order_id = ${O.id})` })
    .from(O)
    .where(eq(O.userId, userId))
    .orderBy(desc(O.id))
    .all();
}

export function myOrder(userId: string, orderNumber: string) {
  const order = db.select().from(O).where(and(eq(O.userId, userId), eq(O.orderNumber, orderNumber))).get();
  if (!order) return null;
  const items = db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, order.id)).orderBy(asc(schema.orderItems.id)).all();
  return { order, items };
}

export function myBuilds(userId: string) {
  return db.select().from(schema.savedBuilds).where(eq(schema.savedBuilds.userId, userId)).orderBy(desc(schema.savedBuilds.id)).all();
}
