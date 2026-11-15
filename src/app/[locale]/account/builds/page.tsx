import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { PageShell } from "@/components/shop/PageShell";
import { Button } from "@/components/ui/button";
import { SignInPrompt } from "@/components/account/SignInPrompt";
import { DeleteBuildButton } from "@/components/account/DeleteBuildButton";
import { myBuilds, partCount, toBuild } from "@/lib/account-data";
import { toQuery } from "@/lib/build";
import { loadCatalog } from "@/lib/catalog-server";
import { formatEGP } from "@/lib/format";
import { getUser } from "@/lib/session";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/builds">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("buildsTitle"), robots: { index: false } };
}

export default async function BuildsPage({ params }: PageProps<"/[locale]/account/builds">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return (
    <PageShell crumbs={[{ name: t("buildsTitle") }]}>
      <h1 className="display mt-6 text-head text-ink">{t("buildsTitle")}</h1>
      <Suspense fallback={<div className="mt-8 h-40 animate-pulse rounded-(--radius) bg-surface-1 motion-reduce:animate-none" />}>
        <Builds locale={locale as Locale} />
      </Suspense>
    </PageShell>
  );
}

async function Builds({ locale }: { locale: Locale }) {
  const user = await getUser();
  if (!user) return <SignInPrompt />;
  await loadCatalog();
  const t = await getTranslations({ locale, namespace: "account" });
  const builds = myBuilds(user.id);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  if (!builds.length)
    return (
      <div className="mt-8 grid max-w-md gap-4">
        <p className="text-body text-soft">{t("noBuilds")}</p>
        <Button variant="molten" size="xl" className="justify-self-start" nativeButton={false} render={<Link href="/build" />}>
          {t("openBuilder")}
        </Button>
      </div>
    );
  return (
    <ul className="mt-8 grid max-w-3xl gap-3 pb-16">
      {builds.map((b) => (
        <li key={b.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-(--radius) bg-surface-1 p-4 sm:p-5">
          <span className="grid min-w-0 flex-1 gap-1">
            <span className="font-semibold text-ink">{b.name}</span>
            <span className="text-small text-soft">
              {date.format(b.createdAt)} · {t("parts", { count: partCount(b.parts) })}
            </span>
          </span>
          <span className="figure text-ink">{formatEGP(b.totalEgp, locale)}</span>
          <span className="flex gap-2">
            <Button variant="steel" size="lg" nativeButton={false} render={<Link href={`/build?${toQuery(toBuild(b.parts))}`} />}>
              {t("open")}
            </Button>
            <DeleteBuildButton id={b.id} name={b.name} />
          </span>
        </li>
      ))}
    </ul>
  );
}
