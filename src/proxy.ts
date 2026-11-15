import { getSessionCookie } from "better-auth/cookies";
import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

/** Sends every page to its /en or /ar address (cookie first, then the browser's languages, then English). */
const intl = createMiddleware(routing);

const notFound = () => new NextResponse("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });

export default async function proxy(req: NextRequest) {
  if (req.headers.get("host")?.toLowerCase() === "www.xlevelstores.com") {
    const destination = new URL("https://xlevelstores.com");
    destination.pathname = req.nextUrl.pathname;
    destination.search = req.nextUrl.search;
    return NextResponse.redirect(destination, 308);
  }
  if (req.nextUrl.pathname === "/admin" || req.nextUrl.pathname.startsWith("/admin/")) {
    // The admin pages stream a static shell before their own role check (requireAdmin) can fail, so the status code
    // is decided here: no session, or a session that isn't an admin's, gets a real 404 before anything renders.
    if (!getSessionCookie(req)) return notFound();
    const check = await fetch(new URL("/api/admin-check", process.env.NODE_ENV === "production" ? "https://xlevelstores.com" : req.url), { headers: { cookie: req.headers.get("cookie") ?? "" }, cache: "no-store" }).catch(() => null);
    if (check?.status !== 204) return notFound();
    return NextResponse.next();
  }
  return intl(req);
}

export const config = {
  // everything except API routes, uploaded images, Next internals and files with an extension (images, fonts, favicon).
  // [.] rather than an escaped dot: the build drops the backslash from "\\.", which made the pattern skip every path but "/".
  matcher: "/((?!api|media|_next|_vercel|.*[.].*).*)",
};
