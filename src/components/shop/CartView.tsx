"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { useCatalogText } from "@/i18n/catalog-text";
import { ArrowRight, MessageCircle, Minus, Plus, ShieldCheck, ShoppingBag, Trash2 } from "lucide-react";
import { contact } from "@/data/contact";
import { categoryHref, productHref, products } from "@/lib/catalog";
import { useFormat } from "@/lib/format";
import { maxFor, useCart, type CartLine } from "@/lib/stores";
import { ProductImage } from "@/components/shop/ProductImage";

const subscribeNoop = () => () => {};

export function CartView() {
  const cart = useCart();
  const router = useRouter();
  const { user, requireAuth, openAuth } = useAuth();
  const t = useTranslations("cart");
  const tc = useTranslations("store.cart");
  const ts = useTranslations("shop");
  const c = useCatalogText();
  const { egp } = useFormat();
  // the cart lives in this browser only: render the empty state on the server, the real one once hydrated
  const hydrated = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const lines = cart.lines.map((l) => ({ ...l, p: products[l.slug] })).filter((l) => l.p);
  const subtotal = lines.reduce((s, l) => s + l.p.price * l.qty, 0);
  // stock can drop after something went into the cart: trim lines to what's left, and flag the sold-out ones
  const soldOut = lines.filter((l) => maxFor(l.p.slug, l.p.available) === 0);
  const over = lines.filter((l) => {
    const cap = maxFor(l.p.slug, l.p.available);
    return cap > 0 && l.qty > cap;
  });
  useEffect(() => {
    if (hydrated) over.forEach((l) => cart.setQty(l.p.slug, l.qty, l.p.available));
  });
  // removals happen at once but can be taken back for a few seconds
  const [undo, setUndo] = useState<{ message: string; prev: CartLine[] } | null>(null);
  useEffect(() => {
    if (!undo) return;
    const t = window.setTimeout(() => setUndo(null), 7000);
    return () => window.clearTimeout(t);
  }, [undo]);
  const removing = (message: string, act: () => void) => {
    setUndo({ message, prev: cart.lines });
    act();
  };
  const undoBar = (
    <div role="status" aria-live="polite" className="min-h-0">
      {undo ? (
        <p className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3 text-body text-ink">
          {undo.message}
          <button
            type="button"
            onClick={() => {
              cart.restore(undo.prev);
              setUndo(null);
            }}
            className="min-h-10 rounded-(--radius) px-3 font-semibold text-gold hover:bg-surface-3 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
          >
            {t("undo")}
          </button>
        </p>
      ) : null}
    </div>
  );

  if (!hydrated) return <div className="mt-10 h-64 rounded-2xl bg-surface-1" aria-hidden="true" />;

  if (!lines.length) {
    return (
      <>
        {undoBar}
        <div className="flex flex-col items-center px-4 py-16 text-center sm:py-24">
          <span className="grid size-20 place-items-center rounded-full border border-surface-3 bg-surface-2 text-soft">
            <ShoppingBag className="size-8" aria-hidden="true" />
          </span>
          <h2 className="mt-6 font-display text-2xl font-black text-ink uppercase">{tc("title")}</h2>
          <p className="mt-3 text-soft">{tc("empty")}</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href="/" className="btn-primary">
              {tc("continue")}
            </Link>
            <Link href={categoryHref("pc-components")} className="btn-ghost">
              {t("shopComponents")}
            </Link>
          </div>
        </div>
      </>
    );
  }

  const order = encodeURIComponent(
    t("orderMessage", { lines: lines.map((l) => t("orderLine", { qty: l.qty, name: l.p.name, price: egp(l.p.price) })).join("\n"), subtotal: egp(subtotal) })
  );
  const step = "grid size-10 place-items-center rounded-full text-ink hover:bg-surface-3 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none disabled:text-steel disabled:hover:bg-transparent";

  return (
    <>
      {undoBar}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ul className="grid h-fit min-w-0 content-start gap-3 lg:col-span-7" aria-label={t("items")}>
          {lines.map(({ p, qty }) => (
            <li key={p.slug} className="card-surface flex min-w-0 gap-3 rounded-2xl p-3 sm:gap-4 sm:p-4">
              <Link href={productHref(p.slug)} className="force-dark relative size-20 shrink-0 overflow-hidden rounded-xl bg-void sm:size-24">
                <ProductImage src={p.images[0]} alt="" fill sizes="96px" className="absolute inset-0" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold tracking-[0.1em] text-soft uppercase">{c.brand(p)}</p>
                  <Link href={productHref(p.slug)} dir="auto" className="product-name line-clamp-2 font-heading text-lg font-bold text-ink hover:text-brand rtl:text-right">
                    {p.name}
                  </Link>
                  <p className="mt-1 text-small text-soft tabular-nums">{t("each", { price: egp(p.price) })}</p>
                  {maxFor(p.slug, p.available) === 0 ? (
                    <p className="mt-1 text-small font-semibold text-danger">{t("lineSoldOut")}</p>
                  ) : p.available !== undefined && qty >= p.available ? (
                    <p className="mt-1 text-small font-semibold text-brand">{ts("onlyLeft", { count: p.available })}</p>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <div role="group" aria-label={ts("quantityOf", { name: p.name })} className="flex items-center rounded-full border border-surface-3 bg-surface-2">
                    <button type="button" className={step} onClick={() => (qty > 1 ? cart.setQty(p.slug, qty - 1) : removing(t("removed", { name: p.name }), () => cart.remove(p.slug)))} aria-label={ts("fewer")}>
                      <Minus className="size-4" aria-hidden="true" />
                    </button>
                    <output className="w-8 text-center text-body font-semibold tabular-nums">{qty}</output>
                    <button type="button" className={step} onClick={() => cart.setQty(p.slug, qty + 1, p.available)} disabled={qty >= maxFor(p.slug, p.available)} aria-label={ts("oneMore")}>
                      <Plus className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="ms-auto text-end font-display text-base font-extrabold text-ink">{egp(p.price * qty)}</p>
                  <button
                    type="button"
                    onClick={() => removing(t("removed", { name: p.name }), () => cart.remove(p.slug))}
                    aria-label={t("remove", { name: p.name })}
                    className="grid size-10 place-items-center rounded-full text-soft hover:bg-surface-2 hover:text-danger focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside aria-labelledby="summary-title" className="card-surface h-fit rounded-2xl p-5 sm:p-6 lg:sticky lg:top-[calc(var(--nav-h)+24px)] lg:col-span-5">
          <h2 id="summary-title" className="font-display text-lg font-extrabold text-ink uppercase">
            {t("summary")}
          </h2>
          <dl className="mt-5 grid gap-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-soft">{t("itemsCount")}</dt>
              <dd className="tabular-nums">{cart.count}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-soft">{t("delivery")}</dt>
              <dd className="text-end text-soft">{t("deliveryValue")}</dd>
            </div>
            <div className="mt-2 flex items-baseline justify-between border-t border-surface-3 pt-3">
              <dt className="font-semibold">{t("subtotal")}</dt>
              <dd className="font-display text-xl font-black text-brand">{egp(subtotal)}</dd>
            </div>
          </dl>
          <div className="mt-6 grid gap-2">
            {soldOut.length ? (
              <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm font-semibold text-danger">
                {t("removeSoldOut")}
              </p>
            ) : null}
            <button
              type="button"
              className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
              aria-describedby="checkout-note"
              disabled={soldOut.length > 0}
              onClick={() => requireAuth(() => router.push("/checkout"), "checkout")}
            >
              {tc("proceed")}
              <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
            </button>
            <a href={`${contact.whatsapp.href}?text=${order}`} target="_blank" rel="noopener" className="btn-ghost">
              <MessageCircle className="size-4 text-success" aria-hidden="true" />
              {t("sendWhatsapp")}
            </a>
            <Link href="/" className="inline-flex min-h-10 items-center justify-center text-sm font-semibold text-soft transition-colors hover:text-ink">
              {tc("continue")}
            </Link>
            <p id="checkout-note" className="text-center text-xs text-soft">
              {t("checkoutNote2")}
            </p>
            <p className="flex items-center justify-center gap-1.5 text-xs text-soft">
              <ShieldCheck className="size-3.5 text-success" aria-hidden="true" />
              {tc("warranty")}
            </p>
            {!user ? (
              <button
                type="button"
                onClick={() => openAuth("signIn", "syncCart")}
                className="justify-self-center text-xs font-semibold text-soft underline underline-offset-4 hover:text-brand focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
              >
                {t("keepCart")}
              </button>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => removing(t("emptied"), () => cart.clear())}
            className="mt-3 min-h-10 w-full text-xs text-soft hover:text-danger hover:underline focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
          >
            {t("emptyCart")}
          </button>
        </aside>
      </div>
    </>
  );
}
