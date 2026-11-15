"use client";

import { useState } from "react";
import { Minus, Plus, MessageCircle, Cpu, ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import type { Product } from "@/data/types";
import { contact } from "@/data/contact";
import { useFormat } from "@/lib/format";
import { maxFor, useCart } from "@/lib/stores";
import { useAuth } from "@/components/auth/AuthProvider";
import { AddToCartButton, CompareButton } from "./ProductActions";

export function BuyBox({ p, buildSlot }: { p: Product; buildSlot?: string | null }) {
  const t = useTranslations("shop");
  const tp = useTranslations("store.product");
  const { egp } = useFormat();
  const cart = useCart();
  const { requireAuth } = useAuth();
  const router = useRouter();
  const [picked, setQty] = useState(1);
  // the stepper stops at what's still in stock after what's already in the cart
  const cap = maxFor(p.slug, p.available);
  const left = Math.max(0, cap - cart.qtyOf(p.slug));
  const qty = Math.max(1, Math.min(picked, left));
  const soldOut = cap === 0;
  const text = encodeURIComponent(t("orderMessage", { qty, name: p.name, price: egp(p.price) }));
  const step =
    "grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-brand disabled:text-steel disabled:hover:bg-transparent";
  // Order Now: straight to checkout with this quantity in the cart
  const orderNow = () => {
    cart.add(p.slug, left > 0 ? qty : 0, p.available);
    requireAuth(() => router.push("/checkout"), "checkout");
  };
  return (
    <div className="mt-7 grid gap-3">
      <div className="flex flex-wrap items-stretch gap-3">
        <div role="group" aria-label={t("quantity")} className="flex h-12 items-center rounded-full border border-surface-3 bg-surface-1 px-0.5">
          <button type="button" className={step} onClick={() => setQty(Math.max(1, qty - 1))} disabled={qty <= 1 || left === 0} aria-label={t("fewer")}>
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <output aria-live="polite" aria-label={t("quantityValue", { qty })} className="w-8 text-center text-base font-bold text-ink tabular-nums">
            {qty}
          </output>
          <button type="button" className={step} onClick={() => setQty(Math.min(left, qty + 1))} disabled={qty >= left} aria-label={t("oneMore")}>
            <Plus className="size-4" aria-hidden="true" />
          </button>
        </div>
        <AddToCartButton slug={p.slug} name={p.name} qty={qty} stock={p.available} size="outline" className="flex-1" />
      </div>
      {/* the button itself says when everything in stock is already in the cart */}
      {left > 0 && p.available !== undefined && p.available <= 3 ? (
        <p className="-mt-1 text-sm font-semibold text-brand">{t("onlyLeft", { count: p.available })}</p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={orderNow} disabled={soldOut} className="btn-primary min-h-12 disabled:opacity-50">
          <ShoppingCart className="size-4" aria-hidden="true" />
          {tp("orderNow")}
        </button>
        <a
          href={`${contact.whatsapp.href}?text=${text}`}
          target="_blank"
          rel="noopener"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-success/25 bg-success/10 px-6 text-sm font-bold text-success transition-colors hover:bg-success/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
        >
          <MessageCircle className="size-4" aria-hidden="true" />
          {tp("whatsapp")}
        </a>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <CompareButton slug={p.slug} category={p.category} className="!rounded-full !border !border-surface-3 !bg-surface-1 !text-sm !font-semibold hover:!border-brand/60" />
        {buildSlot ? (
          <Link
            href={`/build?add=${buildSlot}:${p.slug}`}
            className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold text-brand transition-colors hover:bg-brand/10 focus-visible:outline-2 focus-visible:outline-brand"
          >
            <Cpu className="size-4" aria-hidden="true" />
            {t("useInBuild")}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
