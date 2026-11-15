import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCatalogText } from "@/i18n/catalog-text";
import type { Product } from "@/data/types";
import { discountOf, productHref } from "@/lib/product-utils";
import { useFormat } from "@/lib/format";
import { AddToCartButton, CompareButton } from "@/components/shop/ProductActions";
import { ProductImage } from "@/components/shop/ProductImage";
import { cn } from "cn";

/** The status pills over the photo: new (blue), best seller (orange), on offer (red). */
function Badges({ p }: { p: Product }) {
  const t = useTranslations("store.card");
  const pills: { key: string; label: string; className: string }[] = [];
  if (p.badges.includes("new")) pills.push({ key: "new", label: t("new"), className: "bg-accent-blue text-white" });
  if (p.badges.includes("bestseller")) pills.push({ key: "best", label: t("bestSeller"), className: "bg-gradient-to-r from-brand to-brand-2 text-[#0a0a0a]" });
  if (discountOf(p)) pills.push({ key: "offer", label: t("offer"), className: "bg-[#ff4d5e] text-white" });
  if (!pills.length) return null;
  return (
    <div className="absolute start-3 top-3 z-10 flex flex-col items-start gap-1.5">
      {pills.map((b) => (
        <span key={b.key} className={cn("rounded-full px-2.5 py-1 text-[10px] leading-none font-extrabold tracking-[0.06em] uppercase shadow-sm", b.className)}>
          {b.label}
        </span>
      ))}
    </div>
  );
}

/**
 * The store's product card. The name is the link and its hit area stretches over the whole card; the cart and compare
 * buttons sit above it, so there are no buttons inside the link.
 */
export function ProductTile({ p, className, priority, headingLevel = "h3" }: { p: Product; className?: string; priority?: boolean; headingLevel?: "h2" | "h3" }) {
  const H = headingLevel;
  const t = useTranslations("store.card");
  const c = useCatalogText();
  const { egp } = useFormat();
  const off = discountOf(p);
  return (
    <article
      className={cn(
        "card-surface glow-border group relative flex h-full flex-col overflow-hidden rounded-2xl transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_24px_48px_-28px_rgb(0_0_0/0.9)] motion-reduce:hover:translate-y-0",
        className
      )}
    >
      <div className="force-dark relative aspect-[4/3] overflow-hidden">
        {p.images[0] ? (
          <ProductImage
            src={p.images[0]}
            alt=""
            fill
            priority={priority}
            sizes="(max-width: 640px) 80vw, (max-width: 1024px) 45vw, 22vw"
            className="absolute inset-0"
            imageClassName="object-cover transition-transform duration-500 ease-forge group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : null}
        <Badges p={p} />
        {off ? (
          <span className="absolute end-3 top-3 z-10 rounded-full bg-[#ff4d5e] px-2 py-1 text-[11px] leading-none font-extrabold text-white shadow-sm">-{off}%</span>
        ) : null}
        <CompareButton slug={p.slug} category={p.category} variant="icon" className="absolute end-3 bottom-3 z-10" />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-bold tracking-[0.12em] text-soft uppercase">{c.brand(p)}</p>
        <H data-name="tile" className="product-name mt-1.5 line-clamp-2 min-h-[2.5em] font-heading text-[17px] leading-tight font-bold text-ink" dir="auto">
          <Link
            href={productHref(p.slug)}
            className="outline-none after:absolute after:inset-0 after:z-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-brand"
          >
            {p.name}
          </Link>
        </H>
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div className="min-w-0">
            {p.oldPrice ? (
              <p className="text-xs text-soft line-through">
                <span className="sr-only">{t("was")} </span>
                {egp(p.oldPrice)}
              </p>
            ) : null}
            <p className="font-display text-[17px] leading-tight font-extrabold whitespace-nowrap text-ink sm:text-lg">{egp(p.price)}</p>
          </div>
          <AddToCartButton slug={p.slug} name={p.name} stock={p.available} size="icon" className="relative z-10" />
        </div>
        <p className={cn("mt-2 flex items-center gap-1.5 text-[11px] font-bold tracking-[0.04em] uppercase", p.stock === "out-of-stock" ? "text-danger" : p.stock === "low-stock" ? "text-brand" : "text-success")}>
          <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
          {p.stock === "out-of-stock" ? t("outOfStock") : p.stock === "low-stock" ? t("lowStock") : t("inStock")}
        </p>
      </div>
    </article>
  );
}
