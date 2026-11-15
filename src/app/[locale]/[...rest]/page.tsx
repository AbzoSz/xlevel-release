import { notFound } from "next/navigation";

/** An unknown address answers with a real 404 status, so it resolves before streaming (see the product page). */
export const instant = false;

/** Any unknown address under /en or /ar gets the localised 404 page ([locale]/not-found.tsx). */
export default function CatchAll() {
  notFound();
}
