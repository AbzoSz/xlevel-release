import type { Metadata } from "next";
import { Archivo, Cairo } from "next/font/google";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AdminIntl } from "@/components/admin/AdminIntl";
import { ProductBackdropStyle } from "@/components/shop/ProductBackdropStyle";
import { DIR } from "@/i18n/routing";
import { ADMIN_MESSAGES, getAdmin } from "@/lib/admin-i18n";
import "../globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], display: "swap" });
/* The store's Arabic face. In Arabic it leads the stack: behind Archivo, its metric fallback (local Arial, which has
   Arabic glyphs) would catch the Arabic text first. */
const cairo = Cairo({ variable: "--font-arabic", subsets: ["arabic"], weight: ["400", "500", "600", "700"], display: "swap", preload: false });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdmin();
  return {
    title: { default: t("meta.title"), template: t("meta.template") },
    robots: { index: false, follow: false },
  };
}

/** Private and auth-gated, so navigations here may block (the role check runs in (panel)/layout.tsx first). */
export const instant = false;

/**
 * /admin: outside the /en and /ar routes, in English or Arabic by cookie (see lib/admin-i18n.ts). The proxy turns away
 * visitors without a session first; the (panel) layout checks the role, and admin/not-found.tsx answers anyone else
 * with a 404.
 */
export default async function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  const { locale } = await getAdmin();
  return (
    <html lang={locale} dir={DIR[locale]} className={`${archivo.variable} ${cairo.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full bg-background font-sans text-foreground" style={locale === "ar" ? { fontFamily: "var(--font-arabic), var(--font-sans)" } : undefined}>
        <ProductBackdropStyle />
        <AdminIntl locale={locale} messages={ADMIN_MESSAGES[locale]}>
          <ThemeProvider>
            <TooltipProvider>
              {children}
              <Toaster />
            </TooltipProvider>
          </ThemeProvider>
        </AdminIntl>
      </body>
    </html>
  );
}
