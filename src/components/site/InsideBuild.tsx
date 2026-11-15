import { ProductImage } from "@/components/shop/ProductImage";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCatalogText } from "@/i18n/catalog-text";
import { Bidi } from "@/i18n/Bidi";
import { productHref, products } from "@/lib/catalog";
import { buildParts } from "@/data/site";
import { useFormat } from "@/lib/format";
import { Reveal, RevealItem } from "./Reveal";
import { cn } from "cn";

/** Specimens on tiles: one real part per job, each shown alone, with its specs and price beneath. */
export function InsideBuild() {
  // five tiles in two rows; the graphics card takes the double tile, second in the first row
  const order = [1, 0, 2, 3, 4].map((i) => buildParts[i]);
  const t = useTranslations("inside");
  const c = useCatalogText();
  const { egp } = useFormat();
  return (
    <section id="inside" aria-labelledby="inside-title" className="frame mx-auto max-w-[1552px] pt-(--section-gap)">
      <Reveal className="grid grid-cols-1 items-end gap-x-6 gap-y-5 lg:grid-cols-12">
        <RevealItem as="h2" id="inside-title" className="display text-head text-ink lg:col-span-7">
          {t("title")}
        </RevealItem>
        <RevealItem as="p" className="max-w-[42ch] text-body text-ink lg:col-span-4 lg:col-start-9">
          {t("lead")}
        </RevealItem>
      </Reveal>

      <Reveal as="ul" amount={0.1} className="mt-12 grid grid-cols-2 gap-x-2.5 gap-y-8 sm:gap-x-3 lg:grid-cols-3">
        {order.map((part, i) => {
          const p = products[part.product];
          const wide = i === 1;
          return (
            <RevealItem as="li" key={part.category} className={cn(wide && "col-span-2 max-lg:order-first")}>
              <Link href={productHref(p.slug)} className="group block">
                <div className={cn("relative overflow-hidden rounded-2xl bg-void", wide ? "aspect-[8/5]" : "aspect-[4/5]")}>
                  <ProductImage
                    src={p.images[0]}
                    alt={p.name}
                    fill
                    sizes={wide ? "(max-width: 1024px) 100vw, 50vw" : "(max-width: 1024px) 50vw, 25vw"}
                    className="absolute inset-0"
                    imageClassName={cn(
                      "object-cover transition-transform duration-700 ease-forge motion-reduce:transition-none",
                      // zoom past the store's corner logo so each part stands alone
                      wide ? "origin-[50%_78%] scale-[1.3] group-hover:scale-[1.35]" : "origin-[50%_90%] scale-[1.5] group-hover:scale-[1.55]"
                    )}
                  />
                </div>
                <div className="mt-4 flex flex-col gap-1">
                  <p className="text-small text-soft">
                    {c.catName(part.category)} · {c.catTagline(part.category)}
                  </p>
                  <h3 className="product-name text-body leading-snug font-medium text-ink underline-offset-4 group-hover:underline rtl:text-right" dir="auto">
                    {p.name}
                  </h3>
                  <p className="text-small text-soft">
                    {part.specs.map(([k, v], n) => (
                      <span key={k}>
                        {n ? " · " : null}
                        {c.specLabel(k)}: <Bidi>{c.specValue(v)}</Bidi>
                      </span>
                    ))}
                  </p>
                  <p className="figure mt-1 text-body text-gold">{egp(p.price)}</p>
                </div>
              </Link>
            </RevealItem>
          );
        })}
      </Reveal>
    </section>
  );
}
