import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { PageShell } from "@/components/shop/PageShell";
import { Button } from "@/components/ui/button";
import { SignInPrompt } from "@/components/account/SignInPrompt";
import { StatusBadge } from "@/components/account/StatusBadge";
import { myOrders } from "@/lib/account-data";
import { formatEGP } from "@/lib/format";
import { getUser } from "@/lib/session";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/orders">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("ordersTitle"), robots: { index: false } };
}

export default async function OrdersPage({ params }: PageProps<"/[locale]/account/orders">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return (
    <PageShell crumbs={[{ name: t("ordersTitle") }]}>
      <h1 className="display mt-6 text-head text-ink">{t("ordersTitle")}</h1>
      <Suspense fallback={<div className="mt-8 h-40 animate-pulse rounded-(--radius) bg-surface-1 motion-reduce:animate-none" />}>
        <Orders locale={locale as Locale} />
      </Suspense>
    </PageShell>
  );
}

async function Orders({ locale }: { locale: Locale }) {
  const user = await getUser();
  if (!user) return <SignInPrompt />;
  const t = await getTranslations({ locale, namespace: "account" });
  const orders = myOrders(user.id);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  if (!orders.length)
    return (
      <div className="mt-8 grid max-w-md gap-4">
        <p className="text-body text-soft">{t("noOrders")}</p>
        <Button variant="molten" size="xl" className="justify-self-start" nativeButton={false} render={<Link href="/category/pc-components" />}>
          {t("startShopping")}
        </Button>
      </div>
    );
  return (
    <ul className="mt-8 grid max-w-3xl gap-3 pb-16">
      {orders.map((o) => (
        <li key={o.id}>
          <Link
            href={`/account/orders/${o.orderNumber}`}
            className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-(--radius) bg-surface-1 p-4 transition-colors hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none sm:p-5"
          >
            <span className="grid min-w-48 flex-1 gap-1">
              <span className="font-semibold whitespace-nowrap text-ink tabular-nums" translate="no">
                {o.orderNumber}
              </span>
              <span className="text-small text-soft">
                {t("placedOn", { date: date.format(o.createdAt) })} · {t("items", { count: o.items })}
              </span>
            </span>
            <StatusBadge status={o.status} />
            <span className="figure text-ink">{formatEGP(o.totalEgp, locale)}</span>
            <ChevronRight className="size-4 text-soft rtl:rotate-180" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
