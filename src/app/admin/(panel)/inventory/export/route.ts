import Papa from "papaparse";
import { inventory } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/session";

/** The inventory table with the same filters, as CSV. */
export async function GET(req: Request) {
  await requireAdmin();
  const sp = new URL(req.url).searchParams;
  const { rows } = inventory({ search: sp.get("q") || undefined, category: sp.get("category") || undefined, filter: sp.get("filter") || undefined, sort: sp.get("sort") || undefined, page: 1 }, true);
  const csv = Papa.unparse(
    rows.map((p) => ({
      sku: p.sku,
      name: p.name,
      variant: p.variant,
      category: p.category ?? "",
      active: p.active,
      stock_left: p.stock,
      sold_on_website: p.sold,
      in_pending_orders: p.pending,
      last_movement: p.last ? new Date(p.last).toISOString() : "",
    })),
  );
  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="xlevel-inventory-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
