import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { CircleCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { PageShell } from "@/components/shop/PageShell";
import { SignInPrompt } from "@/components/account/SignInPrompt";
import { StatusBadge } from "@/components/account/StatusBadge";
import { myOrder, partCount, toBuild } from "@/lib/account-data";
import { toQuery } from "@/lib/build";
import { loadCatalog } from "@/lib/catalog-server";
import { formatEGP } from "@/lib/format";
import { getUser } from "@/lib/session";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/orders/[number]">): Promise<Metadata> {
  const { number } = await params;
  return { title: number, robots: { index: false } };
}

/** Resolves the order number before streaming, like the product page. */
export const instant = false;

/** An order's detail; right after checkout (?placed=1) it's also the confirmation page. */
export default async function OrderPage({ params, searchParams }: PageProps<"/[locale]/account/orders/[number]">) {
  const { locale, number } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return (
    <PageShell crumbs={[{ name: t("ordersTitle"), href: "/account/orders" }, { name: number }]}>
      <Suspense fallback={<div className="mt-8 h-60 animate-pulse rounded-(--radius) bg-surface-1 motion-reduce:animate-none" />}>
        <Order locale={locale as Locale} number={number} placed={searchParams.then((q) => q.placed === "1")} />
      </Suspense>
    </PageShell>
  );
}

async function Order({ locale, number, placed }: { locale: Locale; number: string; placed: Promise<boolean> }) {
  const user = await getUser();
  if (!user) return <SignInPrompt />;
  await loadCatalog();
  const found = myOrder(user.id, number);
  if (!found) notFound();
  const { order, items } = found;
  const t = await getTranslations({ locale, namespace: "account" });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short" });
  const parts = partCount(order.buildParts);
  return (
    <div className="max-w-3xl pb-16">
      {(await placed) ? (
        <div role="status" className="mt-6 flex gap-3 rounded-(--radius) bg-gold/10 p-4 text-ink sm:p-5">
          <CircleCheck className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden="true" />
          <div>
            <p className="font-semibold">{t("thanks")}</p>
            <p className="mt-1 text-small text-soft">{t("thanksBody", { number: order.orderNumber, phone: order.phone })}</p>
          </div>
        </div>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <h1 className="display text-head text-ink tabular-nums" translate="no">
          {order.orderNumber}
        </h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-1 text-small text-soft">{t("placedOn", { date: date.format(order.createdAt) })}</p>

      <ul className="mt-6 divide-y divide-surface-3 rounded-(--radius) bg-surface-1 px-4 sm:px-5">
        {items.map((i) => (
          <li key={i.id} className="flex items-baseline justify-between gap-4 py-3">
            <span className="min-w-0 text-ink" dir="ltr" translate="no">
              {i.quantity} × {i.nameSnapshot}
            </span>
            <span className="shrink-0 tabular-nums text-ink">{formatEGP(i.priceEgp * i.quantity, locale)}</span>
          </li>
        ))}
        <li className="flex items-baseline justify-between gap-4 py-3 font-semibold">
          <span>{t("total")}</span>
          <span className="figure text-lead">{formatEGP(order.totalEgp, locale)}</span>
        </li>
      </ul>

      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-(--radius) bg-surface-1 p-4 sm:p-5">
          <dt className="text-small text-soft">{t("delivery")}</dt>
          <dd className="mt-1 text-ink">
            {order.customerName}
            <br />
            <span dir="ltr">{order.phone}</span>
            <br />
            {order.address}, {order.city}
            {order.notes ? <span className="mt-1 block text-small text-soft">{order.notes}</span> : null}
          </dd>
        </div>
        <div className="rounded-(--radius) bg-surface-1 p-4 sm:p-5">
          <dt className="text-small text-soft">{t("payment")}</dt>
          <dd className="mt-1 text-ink">{t("cod")}</dd>
          {parts ? (
            <dd className="mt-3">
              <Link href={`/build?${toQuery(toBuild(order.buildParts))}`} className="text-small text-ink underline underline-offset-4 hover:text-gold">
                {t("open")} ({t("parts", { count: parts })})
              </Link>
            </dd>
          ) : null}
        </div>
      </dl>
      <Link href="/account/orders" className="mt-6 inline-block text-small text-ink underline underline-offset-4 hover:text-gold">
        {t("backToOrders")}
      </Link>
    </div>
  );
}
