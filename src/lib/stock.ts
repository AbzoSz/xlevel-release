import "server-only";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { StockReason } from "@/db/schema";

/** A transaction handle (or the db itself) from better-sqlite3's synchronous drizzle. */
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

type Move = { productId: string; change: number; reason: StockReason; reference?: string | null; adminUserId?: string | null; note?: string };

/**
 * The one way stock changes: updates products.stock and writes the stock_movements row in the same transaction.
 * A decrease only applies while enough is in stock; then it returns false and changes nothing.
 */
export function moveStock(tx: Tx, m: Move): boolean {
  if (!m.change) return true;
  const r = tx
    .update(schema.products)
    .set({ stock: sql`${schema.products.stock} + ${m.change}`, updatedAt: new Date() })
    .where(m.change < 0 ? sql`${schema.products.id} = ${m.productId} and ${schema.products.stock} >= ${-m.change}` : eq(schema.products.id, m.productId))
    .run();
  if (r.changes !== 1) return false;
  tx.insert(schema.stockMovements)
    .values({ productId: m.productId, change: m.change, reason: m.reason, reference: m.reference ?? null, adminUserId: m.adminUserId ?? null, note: m.note ?? "" })
    .run();
  return true;
}

/** Records a change already applied (a new product's opening stock, an import's row write). */
export function recordMovement(tx: Tx, m: Move) {
  if (!m.change) return;
  tx.insert(schema.stockMovements)
    .values({ productId: m.productId, change: m.change, reason: m.reason, reference: m.reference ?? null, adminUserId: m.adminUserId ?? null, note: m.note ?? "" })
    .run();
}
