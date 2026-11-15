import { useTranslations } from "next-intl";
import { brands } from "@/data/site";

export function BrandStrip() {
  const t = useTranslations("brands");
  return (
    <section aria-labelledby="brands-title" className="relative py-8 md:py-10">
      <div className="frame mx-auto max-w-[1552px]">
      <div className="surface-glass flex flex-col gap-4 rounded-2xl px-6 py-6 lg:flex-row lg:items-center lg:gap-12 lg:px-8">
        <h2 id="brands-title" className="shrink-0 text-body font-medium text-soft">
          {t("title")}
        </h2>
        <ul className="flex flex-1 flex-wrap items-center gap-x-8 gap-y-3 lg:justify-between lg:gap-x-5">
          {brands.map((b) => (
            <li key={b} translate="no" lang="en" className="figure text-body tracking-[0.04em] text-chrome sm:text-lead lg:text-body xl:text-lead">
              {b}
            </li>
          ))}
        </ul>
      </div>
      </div>
    </section>
  );
}
