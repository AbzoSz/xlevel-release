import "server-only";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db, schema } from "@/db";
import { auth } from "./auth";

export type SessionUser = { id: string; email: string; name: string; phone: string | null; role: "customer" | "admin" };

/** The signed-in user with their profile, or null. Once per request. */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  const s = await auth.api.getSession({ headers: await headers() });
  if (!s) return null;
  const p = db.select().from(schema.profiles).where(eq(schema.profiles.id, s.user.id)).get();
  return { id: s.user.id, email: s.user.email, name: p?.fullName || s.user.name, phone: p?.phone ?? null, role: p?.role ?? "customer" };
});

/** The one admin check every admin page and server action goes through (the app's is_admin()). */
export function isAdmin(u: SessionUser | null): u is SessionUser & { role: "admin" } {
  return u?.role === "admin";
}

/** For admin pages and actions: anyone who isn't an admin gets a 404. */
export async function requireAdmin() {
  const u = await getUser();
  if (!isAdmin(u)) notFound();
  return u;
}
