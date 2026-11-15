import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { catalogText, useCatalogText } from "@/i18n/catalog-text";
import { pageMetadata } from "@/i18n/metadata";
import { Bidi } from "@/i18n/Bidi";
import type { Locale } from "@/i18n/routing";
import { RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { categoryHref, discountOf, getCategory, getProduct, imageAlt, localized, relatedTo } from "@/lib/catalog";
import { slotForProduct } from "@/lib/build";
import { formatEGP, useFormat } from "@/lib/format";
import { PageShell } from "@/components/shop/PageShell";
import { BuyBox } from "@/components/shop/BuyBox";
import { Gallery } from "@/components/shop/Gallery";
import { ProductTabs } from "@/components/shop/ProductTabs";
import { ProductRail } from "@/components/store/ProductRail";
import { SectionHeading } from "@/components/store/SectionHeading";
import type { Product } from "@/data/types";
import { cn } from "cn";
import { forClient, loadCatalog } from "@/lib/catalog-server";

/**
 * Every valid URL here is prerendered by generateStaticParams, so navigations are already instant.
 * The page resolves params before streaming on purpose: an unknown slug must answer with a real 404 status,
 * which a Suspense-wrapped lookup could not do once the shell had been sent.
 */
export const instant = false;

export async function generateStaticParams() {
  const productList = await loadCatalog();
  return productList.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/product/[slug]">): Promise<Metadata> {
  await loadCatalog();
  const { locale, slug } = await params;
  const p = getProduct(slug);
  if (!p) return {};
  const t = await getTranslations({ locale, namespace: "shop" });
  const c = catalogText(await getTranslations({ locale }));
  const description = t("metaDescription", {
    name: localized(p, locale).name,
    brand: c.brand(p),
    price: formatEGP(p.price, locale as Locale),
    specs: p.specs.map((s) => `${c.specLabel(s.label)}: ${c.specValue(s.value)}`).join(locale === "ar" ? "، " : ", "),
  });
  const title = localized(p, locale).name;
  return { title, description, ...pageMetadata(locale, `/product/${slug}`, { title, description, images: p.images.slice(0, 1) }) };
}

/** The store's own promises, as shown on every product page; labels are store.product.<key>. */
const PROMISES = [
  { Icon: ShieldCheck, key: "warranty" },
  { Icon: Truck, key: "delivery" },
  { Icon: RotateCcw, key: "returns" },
] as const;

export default async function ProductPage({ params }: PageProps<"/[locale]/product/[slug]">) {
  await loadCatalog();
  const p = getProduct((await params).slug);
  if (!p) notFound();
  return <ProductView p={p} related={forClient(relatedTo(p, 10))} />;
}

function ProductView({ p, related }: { p: NonNullable<ReturnType<typeof getProduct>>; related: Product[] }) {
  const locale = useLocale();
  const text = localized(p, locale);
  const t = useTranslations("shop");
  const tp = useTranslations("store.product");
  const tl = useTranslations("store.category");
  const tc = useTranslations("common");
  const tcard = useTranslations("store.card");
  const c = useCatalogText();
  const { egp } = useFormat();
  const cat = getCategory(p.category)!;
  const sub = cat.subcategories?.find((s) => p.subcategories.includes(s.slug));
  const off = discountOf(p);
  const catName = c.catName(cat.slug, cat.name);
  const subName = sub ? c.subName(sub.slug, sub.name) : undefined;

  const crumbs = [
    { name: tl("categories"), href: categoryHref("pc-components") },
    { name: catName, href: categoryHref(cat.slug) },
    ...(sub ? [{ name: subName!, href: categoryHref(cat.slug, sub.slug) }] : []),
    { name: text.name },
  ];

  const specs = (
    <dl className="card-surface divide-y divide-surface-3 overflow-hidden rounded-2xl">
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 px-5 py-3.5">
        <dt className="text-sm text-soft">{t("brand")}</dt>
        <dd className="text-[15px] font-semibold text-ink">{c.brand(p)}</dd>
      </div>
      {p.specs.map((s) => (
        <div key={s.label} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 px-5 py-3.5">
          <dt className="text-sm text-soft">{c.specLabel(s.label)}</dt>
          <dd className="text-[15px] font-semibold text-ink">
            <Bidi>{c.specValue(s.value)}</Bidi>
          </dd>
        </div>
      ))}
    </dl>
  );
  const description = text.description ? (
    <div dir="auto" className="grid max-w-3xl gap-3 text-base leading-relaxed text-soft">
      {text.description.split(/\n{2,}/).map((para, i) => (
        <p key={i}>{para}</p>
      ))}
    </div>
  ) : (
    <p className="text-soft">{tp("noDescription")}</p>
  );

  return (
    <PageShell crumbs={crumbs}>
      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <Gallery images={p.images} name={text.name} alts={p.images.map((_, i) => imageAlt(p, i, locale))} />

        <div className="lg:pt-1">
          <p className="flex flex-wrap gap-2">
            {off ? <span className="rounded-full bg-[#ff4d5e] px-3 py-1 text-[11px] font-extrabold tracking-[0.06em] text-white uppercase">{tp("offer")}</span> : null}
            {p.badges.includes("new") ? <span className="rounded-full bg-accent-blue px-3 py-1 text-[11px] font-extrabold tracking-[0.06em] text-white uppercase">{tcard("new")}</span> : null}
            <span
              className={cn(
                "rounded-full border px-3 py-1 text-[11px] font-extrabold tracking-[0.06em] uppercase",
                p.stock === "out-of-stock" ? "border-danger/30 bg-danger/10 text-danger" : "border-success/30 bg-success/10 text-success"
              )}
            >
              {p.stock === "out-of-stock" ? tcard("outOfStock") : p.stock === "low-stock" ? tcard("lowStock") : tcard("inStock")}
            </span>
          </p>
          <p className="mt-4 text-sm font-bold tracking-[0.1em] text-soft uppercase">{c.brand(p)}</p>
          <h1 className="product-name mt-2 font-display text-[clamp(1.6rem,1.1rem+1.8vw,2.4rem)] leading-[1.15] font-extrabold text-balance text-ink">{text.name}</h1>
          {text.summary ? (
            <p dir="auto" className="mt-5 text-base leading-relaxed text-soft sm:text-lg">
              {text.summary}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="font-display text-[clamp(1.8rem,1.4rem+1.4vw,2.4rem)] leading-none font-black text-ink">{egp(p.price)}</p>
            {p.oldPrice ? (
              <p className="text-lg text-soft line-through">
                <span className="sr-only">{tc("was")} </span>
                {egp(p.oldPrice)}
              </p>
            ) : null}
            {off ? <p className="rounded-full bg-[#ff4d5e]/15 px-2.5 py-1 text-sm font-extrabold text-[#ff4d5e]">-{off}%</p> : null}
          </div>

          <BuyBox p={p} buildSlot={slotForProduct(p)} />

          <ul className="mt-7 flex flex-wrap gap-x-8 gap-y-3 border-t border-surface-3 pt-6 text-sm text-soft">
            {PROMISES.map(({ Icon, key }) => (
              <li key={key} className="flex items-center gap-2.5">
                <Icon className="size-[18px] shrink-0 text-brand" aria-hidden="true" />
                {tp(key)}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <section aria-label={tp("description")} className="mt-16">
        <ProductTabs
          tabs={[
            { id: "description", label: tp("description"), content: description },
            { id: "specs", label: tp("specifications"), content: <div className="max-w-3xl">{specs}<p className="mt-3 text-sm text-soft">{t("specsNote")}</p></div> },
          ]}
        />
      </section>

      {related.length ? (
        <section aria-labelledby="related-title" className="mt-20">
          <SectionHeading id="related-title" eyebrow={tp("relatedEyebrow")} title={tp("related")} action={{ href: categoryHref(cat.slug, sub?.slug), label: tc("viewAll") }} />
          <ProductRail products={related} label={tp("related")} className="mt-8" />
        </section>
      ) : null}
    </PageShell>
  );
}
