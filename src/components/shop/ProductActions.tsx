"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Plus, Scale, ShoppingBag, ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { announce, compareBySlug } from "@/lib/compare";
import { MAX_COMPARE, maxFor, useCart, useCompare } from "@/lib/stores";
import { cn } from "cn";

function useFlash(ms = 1600) {
  const [on, setOn] = useState(false);
  const t = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(t.current), []);
  return [
    on,
    () => {
      setOn(true);
      window.clearTimeout(t.current);
      t.current = window.setTimeout(() => setOn(false), ms);
    },
  ] as const;
}

/**
 * Adds to the cart and says so for a moment, in place. `stock` is the product's units in stock: the button never
 * puts more than that in the cart, and turns into a disabled "out of stock" / "all in your cart" state instead.
 */
export function AddToCartButton({
  slug,
  name,
  qty = 1,
  stock,
  size = "xl",
  className,
}: {
  slug: string;
  name: string;
  qty?: number;
  stock?: number;
  size?: "xl" | "icon" | "outline";
  className?: string;
}) {
  const cart = useCart();
  const t = useTranslations("shop");
  const [done, flash] = useFlash();
  const cap = maxFor(slug, stock);
  const soldOut = cap === 0;
  const full = !soldOut && cart.qtyOf(slug) >= cap;
  const blocked = soldOut || full;
  const onClick = () => {
    if (cart.add(slug, qty, stock) > 0) flash();
  };
  // why the button is off, for its label and tooltip
  const why = soldOut ? t("soldOut") : full ? t("allInCart", { count: cap }) : null;
  if (size === "icon") {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={blocked && !done}
        title={why ?? undefined}
        aria-label={why ? `${name}: ${why}` : done ? t("addedNamed", { name }) : t("addNamed", { name })}
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-[#0a0a0a] shadow-[0_8px_20px_-8px_var(--brand-glow)] transition-transform duration-200 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-95 disabled:cursor-not-allowed disabled:from-surface-3 disabled:to-surface-3 disabled:text-steel disabled:shadow-none disabled:hover:scale-100 motion-reduce:hover:scale-100",
          className
        )}
      >
        {done || full ? <Check className="size-4" strokeWidth={3} aria-hidden="true" /> : <Plus className="size-4" strokeWidth={3} aria-hidden="true" />}
      </button>
    );
  }
  const label = done ? t("addedToCart") : (why ?? t("addToCart"));
  if (size === "outline") {
    // the product page's secondary action: an outlined pill in the brand colour
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={blocked && !done}
        className={cn(
          "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-surface-3 bg-surface-1 px-6 text-sm font-bold text-brand transition-colors hover:border-brand/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:text-steel disabled:hover:border-surface-3",
          className
        )}
      >
        {done || full ? <Check className="size-4" aria-hidden="true" /> : <ShoppingCart className="size-4" aria-hidden="true" />}
        <span aria-live="polite">{label}</span>
      </button>
    );
  }
  return (
    <Button variant="molten" size="xl" onClick={onClick} disabled={blocked && !done} className={className}>
      {done || full ? <Check aria-hidden="true" /> : <ShoppingBag aria-hidden="true" />}
      <span aria-live="polite">{label}</span>
    </Button>
  );
}

/** Add to compare: same department only, four at most. Anything else is explained by the tray. */
export function CompareButton({ slug, category, variant = "chip", className }: { slug: string; category: string; variant?: "chip" | "wide" | "icon"; className?: string }) {
  const cmp = useCompare();
  const t = useTranslations("shop");
  const tc = useTranslations("compare.cats");
  const mine = compareBySlug(category);
  if (!mine) return null;
  const on = cmp.has(slug);

  const onClick = () => {
    const r = cmp.toggle(slug, category);
    if (r === "other-category") {
      const prev = compareBySlug(cmp.cat ?? "");
      cmp.replace(category, [slug]);
      announce(t("cmpNew", { cat: tc(`${mine.key}.plural`), was: prev ? tc(`${prev.key}.plural`) : t("anotherCategory") }));
    } else if (r === "full") {
      announce(t("cmpFull", { max: MAX_COMPARE, cat: tc(`${mine.key}.plural`) }));
    } else if (r === "added") {
      announce(t("cmpAdded"));
    } else {
      announce(t("cmpRemoved"));
    }
  };

  if (variant === "icon") {
    // a small round toggle for product cards
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={on}
        aria-label={on ? t("inCompare") : t("addToCompare")}
        title={on ? t("inCompare") : t("addToCompare")}
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-full border backdrop-blur-md transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
          on ? "border-brand/60 bg-brand text-[#0a0a0a]" : "border-white/15 bg-[rgba(10,12,18,0.7)] text-white/85 hover:border-brand/60 hover:text-white",
          className
        )}
      >
        {on ? <Check className="size-3.5" strokeWidth={3} aria-hidden="true" /> : <Scale className="size-3.5" aria-hidden="true" />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-(--radius) font-medium transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
        variant === "chip" ? "min-h-10 px-3 text-small" : "h-14 px-5 text-body",
        on ? "bg-molten/15 text-gold hover:bg-molten/25" : "bg-surface-2 text-ink hover:bg-surface-3",
        className
      )}
    >
      {on ? <Check className="size-4" aria-hidden="true" /> : <Scale className="size-4" aria-hidden="true" />}
      {variant === "chip" ? (
        <>
          {/* two-up phone grids are too narrow for the full label */}
          <span className="sm:hidden">{on ? t("comparing") : t("compare")}</span>
          <span className="max-sm:hidden">{on ? t("inCompare") : t("addToCompare")}</span>
        </>
      ) : on ? (
        t("inCompare")
      ) : (
        t("addToCompare")
      )}
    </button>
  );
}
