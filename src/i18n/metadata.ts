import type { Metadata } from "next";
import { routing, type Locale } from "./routing";

/** Absolute base for canonical, hreflang and Open Graph URLs. Set SITE_URL to the live domain; on Vercel the production URL is used. */
export const siteUrl =
  process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

const OG_LOCALE: Record<Locale, string> = { en: "en_EG", ar: "ar_EG" };

/**
 * Canonical URL, hreflang alternates (each language plus x-default → English) and the Open Graph locale for a page.
 * `path` is the page's address without the language, e.g. "/product/asus-dual-geforce-rtx-5050-8gb-gddr6-oc".
 */
export function pageMetadata(locale: string, path: string, extra?: { title?: string; description?: string; images?: string[] }): Metadata {
  const suffix = path === "/" ? "" : path;
  const languages = Object.fromEntries(routing.locales.map((l) => [l, `/${l}${suffix}`]));
  return {
    alternates: { canonical: `/${locale}${suffix}`, languages: { ...languages, "x-default": `/${routing.defaultLocale}${suffix}` } },
    openGraph: {
      locale: OG_LOCALE[locale as Locale] ?? OG_LOCALE.en,
      alternateLocale: routing.locales.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      url: `/${locale}${suffix}`,
      siteName: "X Level",
      ...(extra?.title ? { title: extra.title } : {}),
      ...(extra?.description ? { description: extra.description } : {}),
      ...(extra?.images ? { images: extra.images } : {}),
    },
  };
}
