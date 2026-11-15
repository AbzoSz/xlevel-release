import { getUser, isAdmin } from "@/lib/session";

/** For the proxy: 204 when the request's session belongs to an admin, 404 otherwise. */
export async function GET() {
  return new Response(null, { status: isAdmin(await getUser()) ? 204 : 404, headers: { "Cache-Control": "no-store" } });
}
