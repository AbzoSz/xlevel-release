import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Eye, Target, Users } from "lucide-react";
import { pageMetadata } from "@/i18n/metadata";
import { WhyXLevel } from "@/components/store/HomeSections";
import { AboutSpotlight } from "@/components/store/AboutSpotlight";
import { forClient, loadCatalog } from "@/lib/catalog-server";
import { shopTabs } from "@/data/site";
import { getHomePicks } from "@/lib/site-settings";
import type { Product } from "@/data/types";

export async function generateMetadata({ params }: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  return { title, description, ...pageMetadata(locale, "/about", { title, description }) };
}

/** The store's own About copy and figures, as published on its previous site; labels are about.figures.<key>. */
const FIGURES = [
  { key: "customers", value: "5,000+" },
  { key: "builds", value: "1,200+" },
  { key: "categories", value: "12+" },
  { key: "support", value: "24/7" },
] as const;

const PILLARS = [
  { key: "mission", Icon: Target },
  { key: "vision", Icon: Eye },
  { key: "team", Icon: Users },
] as const;

export default async function AboutPage() {
  const [list, picks] = await Promise.all([loadCatalog(), getHomePicks()]);
  const bySlug = new Map(list.map((p) => [p.slug, p]));
  const byId = new Map(list.map((p) => [p.id, p]));
  // the spotlight walks through the first four featured products (the admin's picks if set; summaries kept for captions)
  const featured = picks.featured
    ? picks.featured.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []))
    : (shopTabs.find((t) => t.id === "featured")?.items ?? []).flatMap((s) => (bySlug.has(s) ? [bySlug.get(s)!] : []));
  const spotlight = featured.slice(0, 4);
  return <AboutPageView spotlight={spotlight.map((p) => ({ ...forClient([p])[0], summary: p.summary }))} />;
}

function AboutPageView({ spotlight }: { spotlight: Product[] }) {
  const t = useTranslations("about");
  const ts = useTranslations("store.about");
  return (
    <main id="main" className="flex-1">
      <section aria-labelledby="about-title" className="relative isolate overflow-hidden border-b border-surface-3">
        <div aria-hidden="true" className="bg-grid absolute inset-0 -z-10" />
        <div aria-hidden="true" className="absolute -start-40 top-0 -z-10 size-[560px] rounded-full bg-brand/20 blur-[140px]" />
        <div aria-hidden="true" className="absolute -end-40 bottom-0 -z-10 size-[520px] rounded-full bg-accent-blue/15 blur-[140px]" />
        <div className="mx-auto max-w-4xl px-5 py-20 text-center sm:px-6 sm:py-24">
          <p className="inline-flex rounded-full border border-brand/30 bg-brand/10 px-4 py-1.5 font-heading text-xs font-bold tracking-[0.24em] text-brand uppercase">{ts("eyebrow")}</p>
          <h1 id="about-title" className="mt-6 font-display text-[clamp(2rem,6vw,3.6rem)] leading-[1.1] font-black text-ink uppercase">
            {t.rich("title", { br: () => " " })}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-soft sm:text-lg">{t("lead")}</p>
        </div>
      </section>

      <section aria-label={t("crumb")} className="border-b border-surface-3 bg-surface-1/40">
        <dl className="mx-auto grid max-w-5xl grid-cols-2 gap-y-8 px-5 py-12 sm:px-6 lg:grid-cols-4">
          {FIGURES.map((f) => (
            <div key={f.key} className="flex flex-col-reverse items-center gap-2 text-center">
              <dt className="text-xs font-bold tracking-[0.08em] text-soft uppercase sm:text-sm">{t(`figures.${f.key}`)}</dt>
              <dd className="text-gradient font-display text-[clamp(2rem,4vw,2.6rem)] leading-none font-black" dir="ltr">
                {f.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="py-16 sm:py-20">
        <ul className="mx-auto grid max-w-6xl gap-5 px-5 sm:px-6 md:grid-cols-3">
          {PILLARS.map(({ key, Icon }) => (
            <li key={key} className="card-surface glow-border rounded-3xl p-7">
              <span className="grid size-12 place-items-center rounded-xl border border-brand/20 bg-brand/10 text-brand">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-6 font-display text-lg font-extrabold text-ink uppercase">{t(`pillars.${key}.title`)}</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-soft">{t(`pillars.${key}.body`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <AboutSpotlight products={spotlight} />
      <WhyXLevel />
    </main>
  );
}
