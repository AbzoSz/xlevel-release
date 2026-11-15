import { MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Padlock } from "@/components/ui/hairline-lazy";
import { promises, quoteUrl } from "@/data/site";
import { Reveal, RevealItem } from "./Reveal";

/** Inset panel: the six promises, with one figure that explains the first of them (the warranty). */
export function WhyXLevel() {
  const t = useTranslations("why");
  return (
    <section id="why" aria-labelledby="why-title" className="mx-auto max-w-[1600px] px-2.5 pt-(--section-gap) sm:px-5">
      <div className="surface-glass relative overflow-hidden rounded-[28px] px-[calc(var(--margin)-10px)] py-14 sm:px-[calc(var(--margin)-20px)] md:py-20 lg:p-14">
        <Reveal>
          <RevealItem as="h2" id="why-title" className="display text-head text-ink">
            {t.rich("title", { br: () => <br /> })}
          </RevealItem>
        </Reveal>
        <div className="mt-12 grid grid-cols-1 gap-x-10 gap-y-12 lg:mt-16 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="w-full max-w-[460px]">
              <Padlock
                label={t("figure")}
                intensity={0.6}
                className="w-full"
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            <Reveal as="ul" className="grid grid-cols-1 gap-x-10 gap-y-9 sm:grid-cols-2">
              {promises.map((key) => (
                <RevealItem as="li" key={key}>
                  <h3 className="text-lead leading-tight font-semibold text-ink font-stretch-112%">{t(`items.${key}.title`)}</h3>
                  <p className="mt-2 text-body text-soft">{t(`items.${key}.body`)}</p>
                </RevealItem>
              ))}
            </Reveal>
            <Reveal className="mt-12">
              <RevealItem>
                <Button variant="molten" size="xl" nativeButton={false} render={<a href={quoteUrl} target="_blank" rel="noopener" />}>
                  <MessageCircle aria-hidden="true" />
                  {t("cta")}
                </Button>
              </RevealItem>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
