import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { createTranslator, type AbstractIntlMessages, type TranslationValues } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { formatEGP } from "./format";
import en from "../../messages/admin/en.json";
import ar from "../../messages/admin/ar.json";

/*
 * /admin lives outside the /en and /ar routes, so its language is a cookie instead of a URL segment. Its messages are
 * their own files (messages/admin/*.json), so the store never ships them.
 */

export const ADMIN_LOCALE_COOKIE = "ADMIN_LOCALE";
export const ADMIN_MESSAGES = { en, ar };

/** The admin's language: its own cookie, then the store's language cookie, then English. */
export const adminLocale = cache(async (): Promise<Locale> => {
  const c = await cookies();
  return (c.get(ADMIN_LOCALE_COOKIE)?.value ?? c.get("NEXT_LOCALE")?.value) === "ar" ? "ar" : "en";
});

/** The parts of the translator the admin uses, with plain string keys (several are built from statuses and slots). */
export type AdminT = { (key: string, values?: TranslationValues): string; has: (key: string) => boolean };

/** The translator and formatters for Server Components and server actions. Once per request. */
export const getAdmin = cache(async () => {
  const locale = await adminLocale();
  const t = createTranslator({ locale, messages: ADMIN_MESSAGES[locale] as AbstractIntlMessages }) as unknown as AdminT;
  const dates = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { dateStyle: "medium", timeStyle: "short" });
  return { locale, t, egp: (n: number) => formatEGP(n, locale), when: (d: Date) => dates.format(d) };
});
