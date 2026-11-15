"use client";

import { useState } from "react";
import { Minus, Plus, MessageCircle, Cpu, ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import type { Product } from "@/data/types";
import { contact } from "@/data/contact";
import { useFormat } from "@/lib/format";
import { MAX_QTY, useCart } from "@/lib/stores";
import { useAuth } from "@/components/auth/AuthProvider";
import { AddToCartButton, CompareButton } from "./ProductActions";

export function BuyBox({ p, buildSlot }: { p: Product; buildSlot?: string | null }) {
  const t = useTranslations("shop");
  const tp = useTranslations("store.product");
  const { egp } = useFormat();
  const { add } = useCart();
  const { requireAuth } = useAuth();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const text = encodeURIComponent(t("orderMessage", { qty, name: p.name, price: egp(p.price) }));
  const step =
    "grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-brand disabled:text-steel disabled:hover:bg-transparent";
  // Order Now: straight to checkout with this quantity in the cart
  const orderNow = () => {
    add(p.slug, qty);
    requireAuth(() => router.push("/checkout"), "checkout");
  };
  return (
    <div className="mt-7 grid gap-3">
      <div className="flex flex-wrap items-stretch gap-3">
        <div role="group" aria-label={t("quantity")} className="flex h-12 items-center rounded-full border border-surface-3 bg-surface-1 px-0.5">
          <button type="button" className={step} onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label={t("fewer")}>
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <output aria-live="polite" aria-label={t("quantityValue", { qty })} className="w-8 text-center text-base font-bold text-ink tabular-nums">
            {qty}
          </output>
          <button type="button" className={step} onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} disabled={qty >= MAX_QTY} aria-label={t("oneMore")}>
            <Plus className="size-4" aria-hidden="true" />
          </button>
        </div>
        <AddToCartButton slug={p.slug} name={p.name} qty={qty} size="outline" className="flex-1" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={orderNow} disabled={p.stock === "out-of-stock"} className="btn-primary min-h-12 disabled:opacity-50">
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
