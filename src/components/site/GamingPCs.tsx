import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { HERO_POSTER, HERO_POSTER_LIGHT } from "@/components/pc3d/poster";
import { benchmark } from "@/data/site";
import { categoryHref } from "@/lib/catalog";
import { Reveal, RevealItem } from "./Reveal";

/** Figure on the picture's edge: the 1080p benchmark set like a film title on a close crop of the X Level rig. */
export function GamingPCs() {
  const t = useTranslations("gamingPcs");
  return (
    <section id="gaming-pcs" aria-labelledby="pcs-title" className="force-dark mt-(--section-gap) [.light_&]:bg-ground [.light_&]:pb-16">
      {/* in light mode this is the page's one navy band: same layout, the light still, blue and gold */}
      <div className="relative isolate min-h-[min(88svh,860px)] overflow-hidden mask-[linear-gradient(transparent,#000_14%,#000_86%,transparent)] max-md:min-h-[80svh]">
        <Image
          src={HERO_POSTER}
          alt={t("altDark")}
          fill
          sizes="100vw"
          className="-z-10 scale-[1.9] object-contain object-[62%_40%] max-md:scale-[2.6] max-md:object-[56%_38%] [.light_&]:hidden"
        />
        <Image
          src={HERO_POSTER_LIGHT}
          alt={t("altLight")}
          fill
          sizes="100vw"
          className="-z-10 hidden scale-[1.9] object-contain object-[62%_40%] max-md:scale-[2.6] max-md:object-[56%_38%] [.light_&]:block"
        />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-[45%] bg-linear-to-t from-void via-void/80 to-transparent" /> {/* taste-skill-ignore: neutral scrim under the figure */}

        <div className="frame absolute inset-x-0 top-0 mx-auto max-w-[1552px] pt-10 md:pt-14">
          <Reveal>
            <RevealItem as="h2" id="pcs-title" className="display text-head text-ink">
              {t.rich("title", { br: () => <br /> })}
            </RevealItem>
          </Reveal>
        </div>

        <div className="frame absolute inset-x-0 bottom-0 mx-auto flex max-w-[1552px] flex-col gap-6 pb-6 md:flex-row-reverse md:items-end md:justify-between md:pb-8">
          <p className="max-w-[30ch] text-body text-ink md:text-end">
            <span className="block text-soft">{t("figureKicker")}</span>
            {t("figureBody")}
          </p>
          <p className="figure flex items-baseline gap-3 leading-[0.8] text-ink">
            <span className="text-[clamp(7rem,17vw,17.5rem)] tracking-[-0.03em]">{benchmark.hero.value}</span>
            <span className="text-[clamp(1.75rem,3vw,3rem)] text-gold">{t("fps")}</span>
          </p>
        </div>
      </div>

      <div className="frame mx-auto mt-12 grid max-w-[1552px] grid-cols-1 gap-x-6 gap-y-10 lg:grid-cols-12">
        <Reveal as="dl" className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-5 lg:col-span-8">
          {[...benchmark.rows.map((r) => ({ value: `${r.value}`, unit: t("fps"), label: t(`rows.${r.key}`) })), ...benchmark.specs.map((s) => ({ value: s.value, unit: "", label: t(`specs.${s.key}`) }))].map((f) => (
            <RevealItem key={f.label} className="flex flex-col-reverse gap-1">
              <dt className="text-small text-soft">{f.label}</dt>
              <dd className="figure text-[2.5rem] leading-none text-ink">
                {f.value}
                {f.unit ? <span className="ms-1.5 text-body text-gold">{f.unit}</span> : null}
              </dd>
            </RevealItem>
          ))}
        </Reveal>
        <Reveal className="lg:col-span-4 lg:col-start-9">
          <RevealItem as="p" className="text-body text-ink">
            {t("body")}
          </RevealItem>
          <RevealItem className="mt-6">
            <Button variant="molten" size="xl" nativeButton={false} render={<Link href={categoryHref("gaming-pcs")} />}>
              {t("cta")}
              <ArrowRight aria-hidden="true" />
            </Button>
          </RevealItem>
        </Reveal>
      </div>
    </section>
  );
}
