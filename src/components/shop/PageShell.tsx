import { ChevronRight, House } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "cn";

export type Crumb = { name: string; href?: string };

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const t = useTranslations("common");
  return (
    <nav aria-label={t("breadcrumb")}>
      <ol className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-soft">
        {items.map((c, i) => (
          <li key={`${c.name}-${i}`} className="flex items-center gap-1.5">
            {i > 0 ? <ChevronRight className="size-3.5 text-soft/70 rtl:rotate-180" aria-hidden="true" /> : null}
            {c.href ? (
              <Link href={c.href} className="flex items-center rounded-md py-1 transition-colors hover:text-brand focus-visible:text-ink">
                {/* the home crumb is an icon, its name kept for screen readers */}
                {i === 0 && c.href === "/" ? (
                  <>
                    <House className="size-4" aria-hidden="true" />
                    <span className="sr-only">{c.name}</span>
                  </>
                ) : (
                  c.name
                )}
              </Link>
            ) : (
              <span aria-current="page" className="py-1 font-semibold text-ink">
                {c.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Inner pages: the store's content width, breadcrumbs first. */
export function PageShell({ crumbs, className, children }: { crumbs?: Crumb[]; className?: string; children: React.ReactNode }) {
  const t = useTranslations("common");
  return (
    <main id="main" className={cn("mx-auto w-full max-w-7xl flex-1 px-5 pt-6 sm:px-6 sm:pt-8", className)}>
      {crumbs ? <Breadcrumbs items={[{ name: t("home"), href: "/" }, ...crumbs]} /> : null}
      {children}
    </main>
  );
}
