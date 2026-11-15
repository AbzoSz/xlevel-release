import { forClient, getCatalog } from "@/lib/catalog-server";

/** The full client catalogue, for pages that shipped only a subset (the compare tray). Cached with the catalogue. */
export async function GET() {
  return Response.json(forClient(await getCatalog()), { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=600" } });
}
