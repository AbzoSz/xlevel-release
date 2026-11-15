"use client";

import { useTranslations } from "next-intl";
import type { Product } from "@/data/types";
import { ProductTile } from "@/components/site/ProductTile";
import { SectionHeading } from "./SectionHeading";

export function OffersView({ products }: { products: Product[] }) {
  const t = useTranslations("store.deals");
  return (
    <main id="main" className="mx-auto w-full max-w-[1440px] flex-1 px-5 pt-12 sm:px-6 sm:pt-16 lg:px-10">
      <SectionHeading level="h1" eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} />
      {products.length ? (
        <ul className="mt-10 grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((p, i) => (
            <li key={p.slug}>
              <ProductTile p={p} priority={i < 4} headingLevel="h2" />
            </li>
          ))}
        </ul>
      ) : (
        <p className="card-surface mt-10 rounded-3xl p-8 text-soft">{t("none")}</p>
      )}
    </main>
  );
}
