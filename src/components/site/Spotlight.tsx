import { ArrowRight, Clock } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { discountOf, imageAlt, localized, productHref, products } from "@/lib/catalog";
import type { Product } from "@/data/types";
import { useFormat } from "@/lib/format";
import { Reveal, RevealItem } from "./Reveal";
import { TiltFrame } from "./TiltFrame";
import { cn } from "cn";
import { ProductImage } from "@/components/shop/ProductImage";

type Feature = {
  id: "deal" | "spotlight";
  slug: keyof typeof products;
  flip?: boolean;
};

const features: Feature[] = [
  { id: "deal", slug: "asus-curved-gaming-monitor" },
  { id: "spotlight", slug: "apnx-argb-pwm-hub", flip: true },
];

/**
 * The deal and the spotlight as two showcase cards. The store's product art is shown whole,
 * its black ground dissolving into the card, never cropped by the screen.
 */
export function Spotlight() {
  const t = useTranslations("spotlight");
  const tc = useTranslations("common");
  const locale = useLocale();
  const { egp } = useFormat();
  return (
    <section aria-labelledby="deal-title" className="frame mx-auto max-w-[1552px] pt-(--section-gap)">
      <div className="grid gap-6 lg:gap-8">
        {features.map((f, i) => {
          const p: Product = products[f.slug];
          const titleId = i === 0 ? "deal-title" : `${f.id}-title`;
          const deal = f.id === "deal";
          // the deal's copy is ours, so it is translated; the spotlight's is the store's own Arabic summary
          const tag = deal ? t("dealTag") : t("spotTag");
          const title = deal ? t("dealTitle", { percent: discountOf(p), name: p.name }) : p.name;
          const cta = deal ? t("dealCta") : t("spotCta");
          return (
            <article
              key={f.id}
              aria-labelledby={titleId}
              className="surface-glass relative isolate overflow-hidden rounded-[28px] p-4 sm:p-6 lg:p-10"
            >
              <div aria-hidden="true" className={cn("showcase__glow", f.flip && "showcase__glow--flip")} />
              <div className={cn("grid items-center gap-8 lg:grid-cols-12 lg:gap-12", f.flip && "lg:[&>*:first-child]:order-2")}>
                <TiltFrame className="mx-auto w-full max-w-[640px] lg:col-span-6" max={5}>
                  <div className="showcase__art relative aspect-square overflow-hidden rounded-[20px]">
                    <ProductImage src={p.images[0]} alt={imageAlt(p, 0, locale)} fill sizes="(max-width: 1024px) 92vw, 640px" className="absolute inset-0 bg-transparent" />
                  </div>
                </TiltFrame>
                <Reveal className="lg:col-span-6">
                  <RevealItem as="p" className="flex items-center gap-2 text-small font-semibold text-gold">
                    {f.id === "deal" ? <Clock className="size-4" aria-hidden="true" /> : null}
                    {tag}
                    {discountOf(p) ? <span className="ms-1 rounded-full bg-molten px-2 py-0.5 text-on-molten">−{discountOf(p)}%</span> : null}
                  </RevealItem>
                  <RevealItem as="h2" id={titleId} className="display mt-4 text-[clamp(1.625rem,1rem+1.7vw,2.625rem)] text-ink">
                    {title}
                  </RevealItem>
                  {deal ? (
                    <RevealItem as="p" className="mt-5 max-w-[40ch] text-body text-soft">
                      {t("dealBody")}
                    </RevealItem>
                  ) : (
                    <RevealItem as="p" className="mt-5 max-w-[40ch] text-body text-soft" lang="ar" dir="rtl">
                      {localized(p, locale).summary}
                    </RevealItem>
                  )}
                  <RevealItem className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                    <p className="flex items-baseline gap-3">
                      <span className="figure text-[2.5rem] leading-none text-ink">{egp(p.price)}</span>
                      {p.oldPrice ? (
                        <span className="text-small text-soft line-through">
                          <span className="sr-only">{tc("was")} </span>
                          {egp(p.oldPrice)}
                        </span>
                      ) : null}
                    </p>
                    <Button variant="molten" size="xl" nativeButton={false} render={<Link href={productHref(p.slug)} />}>
                      {cta}
                      <ArrowRight aria-hidden="true" />
                    </Button>
                  </RevealItem>
                </Reveal>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
