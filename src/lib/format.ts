import { useLocale } from "next-intl";
import type { Locale } from "@/i18n/routing";

/** Western digits in both languages (ar-EG with the latn numbering system). */
const nf: Record<Locale, Intl.NumberFormat> = {
  en: new Intl.NumberFormat("en-EG", { maximumFractionDigits: 0 }),
  ar: new Intl.NumberFormat("ar-EG-u-nu-latn", { maximumFractionDigits: 0 }),
};

/** "EGP 22,499" in English, "22,499 ج.م" in Arabic. */
export const formatEGP = (value: number, locale: Locale = "en") =>
  locale === "ar" ? `${nf.ar.format(value)} ج.م` : `EGP ${nf.en.format(value)}`;
export const formatNumber = (value: number, locale: Locale = "en") => nf[locale].format(value);

/** The formatters for the current language (Client Components and non-async Server Components). */
export function useFormat() {
  const locale = useLocale() as Locale;
  return { locale, egp: (v: number) => formatEGP(v, locale), num: (v: number) => formatNumber(v, locale) };
}
