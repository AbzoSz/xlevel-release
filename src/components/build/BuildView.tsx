"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { Bookmark, Check, CircleHelp, Link2, MessageCircle, Minus, Plus, RotateCcw, Scale, ShoppingBag, TriangleAlert, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Exploded } from "@/components/ui/hairline-lazy";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { contact } from "@/data/contact";
import { products, productHref } from "@/lib/catalog";
import { compareHref } from "@/lib/compare";
import { cartBuild, useCart } from "@/lib/stores";
import { recordQuote, saveBuild } from "@/lib/store-actions";
import { useAuth } from "@/components/auth/AuthProvider";
import { useFormat } from "@/lib/format";
import { type Build, type Check as BuildCheck, type Slot, MAX_QTY_IN_SLOT, SLOTS, checks, estimateWatts, isEmpty, lines, productsForSlot, toQuery, totalOf, verdict } from "@/lib/build";
import { Picker } from "./Picker";
import { type BuildApi, useBuild } from "./useBuild";
import { cn } from "cn";
import { ProductImage } from "@/components/shop/ProductImage";

const EASE = [0.16, 1, 0.3, 1] as const;

/** the build as plain slot → parts, for the cart, saved builds and quote requests */
const byslot = (b: Build) => b as Record<string, { slug: string; qty: number }[]>;

/** A figure that counts to its new value (instant under reduced motion). */
function AnimatedNumber({ value, format }: { value: number; format: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced) {
      shown.current = value;
      el.textContent = format(value);
      return;
    }
    const a = animate(shown.current, value, {
      duration: 0.6,
      ease: EASE,
      onUpdate: (v) => {
        shown.current = v;
        el.textContent = format(Math.round(v));
      },
    });
    return () => a.stop();
  }, [value, reduced, format]);
  return <span ref={ref}>{format(value)}</span>;
}

export function BuildView() {
  const api = useBuild();
  const [picking, setPicking] = useState<Slot["id"] | null>(null);
  const [undo, setUndo] = useState<Build | null>(null);
  const t = useTranslations("build");
  useEffect(() => {
    if (!undo) return;
    const id = window.setTimeout(() => setUndo(null), 7000);
    return () => window.clearTimeout(id);
  }, [undo]);

  const { build } = api;
  const cs = checks(build);
  const core = SLOTS.filter((s) => !s.optional || s.id === "cooler");
  const extras = SLOTS.filter((s) => s.optional && s.id !== "cooler");
  const pickingSlot = SLOTS.find((s) => s.id === picking);
  const startOver = () => {
    setUndo(build);
    api.clear();
  };

  return (
    <div className="mt-8 grid grid-cols-1 gap-8 pb-28 lg:grid-cols-12 lg:pb-0">
      <div className="min-w-0 lg:col-span-8">
        <div role="status" aria-live="polite">
          {undo ? (
            <p className="mb-4 flex flex-wrap items-center gap-3 rounded-(--radius) bg-surface-2 px-4 py-3 text-body text-ink">
              {t("cleared")}
              <button
                type="button"
                onClick={() => {
                  api.replace(undo);
                  setUndo(null);
                }}
                className="min-h-10 rounded-(--radius) px-3 font-semibold text-gold hover:bg-surface-3 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
              >
                {t("undo")}
              </button>
            </p>
          ) : null}
        </div>

        {/* on the server and until the saved build is read, the empty state holds its place: a build arriving from a
            link removes it once, rather than every first visit pushing the parts list down */}
        {!api.ready || isEmpty(build) ? <EmptyState onStart={() => setPicking("cpu")} /> : null}

        <h2 className="sr-only">{t("slotsTitle")}</h2>
        <ol className="grid gap-3">
          {core.map((s) => (
            <SlotRow key={s.id} slot={s} api={api} checks={cs} onPick={() => setPicking(s.id)} />
          ))}
        </ol>
        <h2 className="mt-10 mb-3 text-lead font-semibold text-ink">{t("extras")}</h2>
        <ol className="grid gap-3">
          {extras.map((s) => (
            <SlotRow key={s.id} slot={s} api={api} checks={cs} onPick={() => setPicking(s.id)} />
          ))}
        </ol>
      </div>

      <aside aria-labelledby="build-summary" className="hidden lg:col-span-4 lg:block">
        <div className="sticky top-[calc(var(--nav-h)+24px)]">
          <Summary api={api} checks={cs} onStartOver={startOver} />
        </div>
      </aside>

      <MobileBar api={api} checks={cs} onStartOver={startOver} />

      {pickingSlot ? (
        <Picker
          slot={pickingSlot}
          build={build}
          open={!!picking}
          onOpenChange={(o) => !o && setPicking(null)}
          onPick={(slug) => {
            api.choose(pickingSlot.id, slug);
            setPicking(null);
          }}
        />
      ) : null}
    </div>
  );
}

function EmptyState({ onStart }: { onStart: () => void }) {
  const t = useTranslations("build");
  return (
    <section aria-labelledby="build-empty" className="mb-8 grid items-center gap-6 rounded-(--radius) bg-surface-1 p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
      <div>
        <h2 id="build-empty" className="text-lead font-semibold text-ink">
          {t("emptyTitle")}
        </h2>
        <p className="mt-2 max-w-[52ch] text-body text-soft">{t("emptyBody")}</p>
        <Button variant="molten" size="xl" className="mt-6" onClick={onStart}>
          {t("startCta")}
        </Button>
      </div>
      <div className="mx-auto aspect-5/4 w-full max-w-[300px]">
        <Exploded label={t("emptyFigure")} className="size-full" />
      </div>
    </section>
  );
}

function SlotRow({ slot, api, checks: cs, onPick }: { slot: Slot; api: BuildApi; checks: BuildCheck[]; onPick: () => void }) {
  const t = useTranslations("build");
  const tShop = useTranslations("shop");
  const { egp } = useFormat();
  const stock = productsForSlot(slot);
  const ls = (api.build[slot.id] ?? []).map((l) => ({ ...l, p: products[l.slug] })).filter((l) => l.p);
  const name = t(`slots.${slot.id}.name`);
  const problems = cs.filter((c) => c.slots[0] === slot.id && c.status === "fail");
  const ask = `${contact.whatsapp.href}?text=${encodeURIComponent(t("askAbout", { name }))}`;

  return (
    <li data-slot-row={slot.id} className={cn("rounded-(--radius) bg-surface-1 p-4 sm:p-5", problems.length && "ring-1 ring-ember/50")}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h3 className="text-body font-semibold text-ink">
            {name}
            {slot.optional ? <span className="ms-2 text-small font-normal text-soft">{t("optional")}</span> : null}
          </h3>
          {ls.length === 0 && t(`slots.${slot.id}.hint`) ? <p className="mt-0.5 text-small text-soft">{t(`slots.${slot.id}.hint`)}</p> : null}
        </div>
        {stock.length && (ls.length === 0 || slot.multi) ? (
          <button
            type="button"
            onClick={onPick}
            className="inline-flex min-h-11 items-center gap-2 rounded-(--radius) bg-surface-2 px-4 text-small font-semibold text-ink transition-colors hover:bg-surface-3 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
          >
            <Plus className="size-4 text-gold" aria-hidden="true" />
            {ls.length ? (slot.id === "storage" ? t("addAnother") : t("addMore")) : t("choose")}
          </button>
        ) : null}
      </div>

      {stock.length === 0 ? (
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-small text-soft">
          {t("notStocked", { name: t(`slots.${slot.id}.lower`) })}
          <a href={ask} target="_blank" rel="noopener" className="inline-flex min-h-10 items-center gap-1.5 font-semibold text-gold hover:underline">
            <MessageCircle className="size-4" aria-hidden="true" />
            {t("askAbout", { name })}
          </a>
        </p>
      ) : null}

      <AnimatePresence initial={false}>
        {ls.map(({ p, qty }) => (
          <motion.div
            key={p.slug}
            layout
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="mt-3 flex flex-wrap items-center gap-3 sm:flex-nowrap">
              <Link href={productHref(p.slug)} className="relative size-14 shrink-0 overflow-hidden rounded-(--radius) bg-void">
                {p.images[0] ? <ProductImage src={p.images[0]} alt="" fill sizes="56px" className="absolute inset-0" /> : null}
              </Link>
              <div className="min-w-0 flex-1 basis-40">
                <Link href={productHref(p.slug)} dir="auto" className="product-name line-clamp-2 text-small leading-snug font-medium text-ink hover:text-gold rtl:text-right">
                  {p.name}
                </Link>
                <p className="figure mt-0.5 text-small text-gold">{qty > 1 ? t("eachPrice", { price: egp(p.price) }) : egp(p.price)}</p>
              </div>
              <div className="flex items-center gap-1">
                {slot.qty ? (
                  <div role="group" aria-label={t("qtyOf", { name: p.name })} className="flex items-center rounded-(--radius) bg-surface-2">
                    <button type="button" onClick={() => api.setQty(slot.id, p.slug, qty - 1)} disabled={qty <= 1} aria-label={tShop("fewer")} className="grid size-10 place-items-center text-ink hover:bg-surface-3 disabled:text-steel focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none">
                      <Minus className="size-4" aria-hidden="true" />
                    </button>
                    <output className="w-6 text-center text-small font-semibold tabular-nums">{qty}</output>
                    <button type="button" onClick={() => api.setQty(slot.id, p.slug, qty + 1)} disabled={qty >= MAX_QTY_IN_SLOT} aria-label={tShop("oneMore")} className="grid size-10 place-items-center text-ink hover:bg-surface-3 disabled:text-steel focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none">
                      <Plus className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : null}
                {slot.compare ? (
                  <Link
                    href={compareHref(slot.compare, [p.slug])}
                    aria-label={t("compareNamed", { slot: name })}
                    title={t("compare")}
                    className="grid size-10 place-items-center rounded-(--radius) text-soft hover:bg-surface-2 hover:text-ink focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
                  >
                    <Scale className="size-4" aria-hidden="true" />
                  </Link>
                ) : null}
                {!slot.multi ? (
                  <button type="button" onClick={onPick} className="min-h-10 rounded-(--radius) px-3 text-small font-medium text-gold hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none">
                    {t("change")}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => api.remove(slot.id, p.slug)}
                  aria-label={t("removeNamed", { name: p.name })}
                  className="grid size-10 place-items-center rounded-(--radius) text-soft hover:bg-surface-2 hover:text-ember focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      {problems.map((c) => (
        <p key={c.id} className="mt-3 flex items-start gap-2 text-small text-ember">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {t(`checks.${c.key}.fail`, c.values)}
        </p>
      ))}
    </li>
  );
}

/** The live summary: total, power, verdict, the parts and the actions. */
function Summary({ api, checks: cs, onStartOver }: { api: BuildApi; checks: BuildCheck[]; onStartOver: () => void }) {
  const t = useTranslations("build");
  const { egp } = useFormat();
  const cart = useCart();
  const { build } = api;
  const all = lines(build);
  const total = totalOf(build);
  const w = estimateWatts(build);
  const v = verdict(cs);
  const fails = cs.filter((c) => c.status === "fail").length;
  const [added, setAdded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const { requireAuth } = useAuth();
  const locale = useLocale();
  // a changed build can be saved again
  const key = toQuery(build);
  const [savedKey, setSavedKey] = useState(key);
  if (savedKey !== key) {
    setSavedKey(key);
    setSaved(false);
  }

  const quote = () => {
    const ls = all.map((l) => t("quoteLine", { slot: t(`slots.${l.slot}.name`), name: l.p.name, qty: l.qty > 1 ? ` × ${l.qty}` : "" })).join("\n");
    const text = t("quoteMessage", { lines: ls, total: egp(total), watts: w.watts, recommended: w.recommended, link: window.location.href });
    return `${contact.whatsapp.href}?text=${encodeURIComponent(text)}`;
  };

  const verdictIcon = v === "ok" ? <Check className="size-4" aria-hidden="true" /> : v === "fail" ? <TriangleAlert className="size-4" aria-hidden="true" /> : <CircleHelp className="size-4" aria-hidden="true" />;

  return (
    <section className="rounded-(--radius) bg-surface-1 p-5 sm:p-6">
      <h2 id="build-summary" className="text-lead font-semibold text-ink">
        {t("summary")}
      </h2>
      <p className="mt-1 text-small text-soft">{t("parts", { count: all.length })}</p>

      <dl className="mt-4 grid gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-small text-soft">{t("total")}</dt>
          <dd className="figure text-[1.75rem] leading-none text-ink" aria-live="polite">
            <AnimatedNumber value={total} format={egp} />
          </dd>
        </div>
        {all.length ? (
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-small text-soft">{t("watts")}</dt>
            <dd className="figure text-body text-ink">
              <AnimatedNumber value={w.watts} format={(n) => t("wattsValue", { watts: n })} />
            </dd>
          </div>
        ) : null}
      </dl>
      {all.length ? (
        <p className="mt-1 text-small text-soft">{w.known ? t("recommended", { recommended: w.recommended }) : t("wattsPartial")}</p>
      ) : null}

      <p
        className={cn(
          "mt-4 flex items-center gap-2 rounded-(--radius) px-3 py-2 text-small font-semibold",
          v === "fail" ? "bg-ember/15 text-ember" : v === "ok" ? "bg-molten/15 text-gold" : "bg-surface-2 text-ink"
        )}
        aria-live="polite"
      >
        {v === "empty" ? null : verdictIcon}
        {v === "fail" ? t("status.fail", { count: fails }) : t(`status.${v}`)}
      </p>

      {cs.length ? (
        <div className="mt-4">
          <h3 className="text-small font-semibold text-soft">{t("checksTitle")}</h3>
          <ul className="mt-2 grid gap-1.5 text-small">
            {cs.map((c) => (
              <li key={c.id} className={cn("flex items-start gap-2", c.status === "fail" ? "text-ember" : c.status === "ok" ? "text-ink" : "text-soft")}>
                {c.status === "ok" ? (
                  <Check className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                ) : c.status === "fail" ? (
                  <X className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                ) : (
                  <CircleHelp className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                )}
                <span>{t(`checks.${c.key}.${c.status}`, c.values)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {all.length ? (
        <ul className="mt-5 grid gap-2 border-t border-surface-3 pt-4">
          <AnimatePresence initial={false}>
            {all.map((l) => (
              <motion.li
                key={`${l.slot}-${l.slug}`}
                layout
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.25, ease: EASE }}
                className="flex items-start justify-between gap-3 text-small"
              >
                <span className="min-w-0">
                  <span className="block text-[12px] text-soft">{t(`slots.${l.slot}.name`)}</span>
                  <span className="line-clamp-1 text-ink rtl:text-right" dir="auto">
                    {l.p.name}
                    {l.qty > 1 ? <span className="text-soft"> × {l.qty}</span> : null}
                  </span>
                </span>
                <span className="figure shrink-0 text-ink">{egp(l.p.price * l.qty)}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      ) : null}

      <div className="mt-5 grid gap-2">
        <Button
          variant="molten"
          size="xl"
          disabled={!all.length}
          onClick={() => {
            all.forEach((l) => cart.add(l.slug, l.qty));
            cartBuild.set(byslot(build));
            setAdded(true);
            window.setTimeout(() => setAdded(false), 2000);
          }}
        >
          {added ? <Check aria-hidden="true" /> : <ShoppingBag aria-hidden="true" />}
          <span aria-live="polite">{added ? t("addedToCart") : t("addToCart")}</span>
        </Button>
        <Button variant="steel" size="xl" disabled={!all.length} nativeButton={false} render={<a href={all.length ? quote() : undefined} target="_blank" rel="noopener" aria-disabled={!all.length || undefined} />} onClick={() => void recordQuote(byslot(build)).catch(() => {})}>
          <MessageCircle aria-hidden="true" className="text-gold" />
          {t("quote")}
        </Button>
        <Button
          variant="steel"
          size="xl"
          disabled={!all.length || saved}
          onClick={() =>
            requireAuth(async () => {
              const r = await saveBuild(t("buildName", { date: new Date().toLocaleDateString(locale) }), byslot(build));
              if (r.ok) setSaved(true);
            }, "saveBuild")
          }
        >
          {saved ? <Check aria-hidden="true" /> : <Bookmark aria-hidden="true" className="text-gold" />}
          <span aria-live="polite">{saved ? t("savedBuild") : t("saveBuild")}</span>
        </Button>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!all.length}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 2000);
              } catch {}
            }}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-(--radius) bg-surface-2 px-3 text-small font-medium text-ink hover:bg-surface-3 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none disabled:opacity-50"
          >
            {copied ? <Check className="size-4 text-gold" aria-hidden="true" /> : <Link2 className="size-4 text-gold" aria-hidden="true" />}
            <span aria-live="polite">{copied ? t("copied") : t("share")}</span>
          </button>
          <button
            type="button"
            disabled={!all.length}
            onClick={onStartOver}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-(--radius) px-3 text-small font-medium text-soft hover:bg-surface-2 hover:text-ink focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none disabled:opacity-50"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            {t("startOver")}
          </button>
        </div>
        <p className="text-[12px] text-soft">{t("saved")}</p>
      </div>
    </section>
  );
}

/** Phones: the total and verdict pinned to the bottom, the full summary a tap away. */
function MobileBar({ api, checks: cs, onStartOver }: { api: BuildApi; checks: BuildCheck[]; onStartOver: () => void }) {
  const t = useTranslations("build");
  const tc = useTranslations("common");
  const { egp } = useFormat();
  const v = verdict(cs);
  const total = totalOf(api.build);
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-surface-3 bg-ground/95 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
      <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[12px] text-soft">
            <span aria-hidden="true" className={cn("size-2 rounded-full", v === "fail" ? "bg-ember" : v === "ok" ? "bg-gold" : "bg-steel")} />
            <span className="truncate">{v === "fail" ? t("status.fail", { count: cs.filter((c) => c.status === "fail").length }) : t(`status.${v}`)}</span>
          </p>
          <p className="figure text-lead leading-tight text-ink">
            <AnimatedNumber value={total} format={egp} />
          </p>
        </div>
        <Sheet>
          <SheetTrigger render={<Button variant="molten" className="h-12 shrink-0 px-5" />}>{t("summaryOpen")}</SheetTrigger>
          <SheetContent side="bottom" closeLabel={tc("close")} className="max-h-[90svh] gap-0 overflow-y-auto rounded-t-2xl border-none bg-surface-1 p-0">
            <SheetTitle className="sr-only">{t("summary")}</SheetTitle>
            <Summary api={api} checks={cs} onStartOver={onStartOver} />
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}
