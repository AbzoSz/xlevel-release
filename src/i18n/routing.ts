import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "ar"],
  defaultLocale: "en",
  // every URL carries its language (/en/…, /ar/…), so each page has one canonical address per language
  localePrefix: "always",
  // the visitor's choice is remembered for a year (next-intl sets it on every locale-prefixed visit)
  localeCookie: { name: "NEXT_LOCALE", maxAge: 60 * 60 * 24 * 365 },
});

export type Locale = (typeof routing.locales)[number];

/** Writing direction per language: Arabic is right to left. */
export const DIR: Record<Locale, "ltr" | "rtl"> = { en: "ltr", ar: "rtl" };
