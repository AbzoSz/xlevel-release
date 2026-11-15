"use client";

import { useLocale, useTranslations } from "next-intl";
import { Languages } from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { cn } from "cn";

/**
 * Switches between English and Arabic on the same page. The query string and hash come along (a compare selection, a
 * saved build), read at click time so the component needs no Suspense boundary. next-intl's proxy stores the choice
 * in the NEXT_LOCALE cookie on the next request. Without JavaScript the link still lands on the same page.
 */
export function LanguageSwitcher({ className, withLabel = false, variant = "link" }: { className?: string; withLabel?: boolean; variant?: "link" | "segmented" }) {
  const locale = useLocale() as Locale;
  const other = routing.locales.find((l) => l !== locale)!;
  const t = useTranslations("lang");
  const pathname = usePathname();
  const router = useRouter();

  if (variant === "segmented") {
    // EN | AR pill: the current language lit, the other a link to the same page in it
    return (
      <div role="group" aria-label={t("label")} className={cn("inline-flex h-10 shrink-0 items-center gap-0.5 rounded-full border border-surface-3 bg-surface-1 p-1", className)}>
        {routing.locales.map((l) =>
          l === locale ? (
            <span key={l} aria-current="true" className="grid h-8 min-w-10 place-items-center rounded-full bg-gradient-to-r from-brand to-brand-2 px-2.5 text-xs font-bold text-[#0a0a0a]">
              {l.toUpperCase()}
            </span>
          ) : (
            <Link
              key={l}
              href={pathname}
              locale={l}
              hrefLang={l}
              lang={l}
              title={t("switchToLabel")}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                router.replace(`${pathname}${window.location.search}${window.location.hash}`, { locale: l, scroll: false });
              }}
              className="grid h-8 min-w-10 place-items-center rounded-full px-2.5 text-xs font-bold text-soft transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
            >
              {l.toUpperCase()}
            </Link>
          )
        )}
      </div>
    );
  }

  return (
    <Link
      href={pathname}
      locale={other}
      hrefLang={other}
      lang={other}
      title={t("switchToLabel")}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        router.replace(`${pathname}${window.location.search}${window.location.hash}`, { locale: other, scroll: false });
      }}
      className={cn(
        "relative inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-(--radius) px-2.5 text-small font-semibold text-ink transition-colors duration-200 hover:bg-line/5 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
        className
      )}
    >
      <Languages className="size-5 text-gold" aria-hidden="true" />
      <span className={cn(!withLabel && "max-sm:sr-only")}>{t("switchTo")}</span>
    </Link>
  );
}
