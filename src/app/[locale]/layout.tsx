import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Cairo, Inter, Orbitron, Rajdhani } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { DIR, routing, type Locale } from "@/i18n/routing";
import { pageMetadata, siteUrl } from "@/i18n/metadata";
import { Providers } from "@/components/site/Providers";
import { SiteHeader } from "@/components/site/SiteHeader";
import { headerData } from "@/lib/header-data";
import { loadCatalog } from "@/lib/catalog-server";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { SiteFooter } from "@/components/site/SiteFooter";
import { WhatsAppButton } from "@/components/site/WhatsAppButton";
import { CompareTray } from "@/components/shop/CompareTray";
import { ProductBackdropStyle } from "@/components/shop/ProductBackdropStyle";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { ThemeTransitionProvider } from "@/components/theme/ThemeTransition";
import { ThemedBackdrop } from "@/components/background/ThemedBackdrop";
import "../globals.css";

/* Inter for body copy, Orbitron for display headlines and prices, Rajdhani for card titles and labels.
   (--font-archivo keeps its name: the shared font stack in globals.css reads it.) */
const inter = Inter({ variable: "--font-archivo", subsets: ["latin"], display: "swap" });
const orbitron = Orbitron({ variable: "--font-orbitron", subsets: ["latin"], weight: ["500", "700", "800", "900"], display: "swap" });
const rajdhani = Rajdhani({ variable: "--font-rajdhani", subsets: ["latin"], weight: ["500", "600", "700"], display: "swap" });

/* The Arabic face. None of the Latin faces has Arabic glyphs, so with this one second in every stack Arabic text falls
   through to it. English pages need it too (the store's product copy is Arabic), so it isn't preloaded; its
   unicode-range means it downloads only where Arabic text is on the page. */
const cairo = Cairo({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  preload: false,
});

const CHAT_PICKS = ["lenovo-thinkpad-x1-carbon", "apnx-argb-pwm-hub"];

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(siteUrl),
    title: { default: t("title"), template: t("template") },
    description: t("description"),
    icons: { icon: "/brand/favicon-48.png" },
    ...pageMetadata(locale, "/"),
  };
}

export const viewport: Viewport = {
  // dark is the default; ThemeProvider updates this meta when the theme changes
  themeColor: "#07080b",
  colorScheme: "dark light",
};

/* Runs before first paint: play the intro once per session, a plain fade under reduced motion, nothing without script.
   ?nointro skips it (screenshots, audits). */
const introGate = `try{var d=document.documentElement;d.dataset.intro=sessionStorage.getItem("xlevel-intro-seen")||/[?&]nointro/.test(location.search)?"done":matchMedia("(prefers-reduced-motion: reduce)").matches?"reduced":"play"}catch(e){document.documentElement.dataset.intro="done"}`;

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const catalog = await loadCatalog();
  // the chat panel's "popular right now" pair
  const popular = CHAT_PICKS.flatMap((slug) => {
    const p = catalog.find((x) => x.slug === slug);
    return p ? [{ slug: p.slug, name: p.name, image: p.images[0] ?? null }] : [];
  });
  return (
    <html lang={locale} dir={DIR[locale as Locale]} className={`${inter.variable} ${orbitron.variable} ${rajdhani.variable} ${cairo.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introGate }} />
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
      </head>
      <body className="min-h-full flex flex-col">
        <ProductBackdropStyle />
        <NextIntlClientProvider>
          <ThemeProvider>
            <Providers>
              <AuthProvider>
              <ThemeTransitionProvider>
                <ThemedBackdrop />
                {/* separate Suspense boundaries hydrate as separate tasks, so the page's hydration never runs as one long one */}
                <Suspense>
                  <SiteHeader data={headerData()} />
                </Suspense>
                {children}
                <Suspense>
                  <SiteFooter />
                </Suspense>
                <WhatsAppButton popular={popular} />
                <CompareTray />
              </ThemeTransitionProvider>
              </AuthProvider>
            </Providers>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
