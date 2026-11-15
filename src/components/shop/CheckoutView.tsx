"use client";

import { useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Banknote, Check, Hammer, Lock } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SignInPrompt } from "@/components/account/SignInPrompt";
import { useAuth } from "@/components/auth/AuthProvider";
import { products } from "@/lib/catalog";
import { useFormat } from "@/lib/format";
import { ProductImage } from "@/components/shop/ProductImage";
import { placeOrder } from "@/lib/store-actions";
import { cartBuild, useCart } from "@/lib/stores";

type Errors = Partial<Record<"name" | "phone" | "address" | "city", string>>;

/** One page: contact, delivery address, cash on delivery and the summary. The server checks prices and stock. */
export function CheckoutView() {
  const t = useTranslations("checkout");
  const ts = useTranslations("store.checkout");
  const { egp } = useFormat();
  const router = useRouter();
  const cart = useCart();
  const { user, loading } = useAuth();
  const build = useSyncExternalStore(cartBuild.subscribe, cartBuild.get, () => null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const lines = cart.lines.flatMap((l) => (products[l.slug] ? [{ ...l, p: products[l.slug] }] : []));
  const subtotal = lines.reduce((n, l) => n + l.p.price * l.qty, 0);
  // the build rides along only while all of its parts are still in the cart
  const buildInCart = build && Object.values(build).flat().length > 0 && Object.values(build).flat().every((b) => cart.lines.some((l) => l.slug === b.slug)) ? build : null;

  if (loading) return <div className="mt-8 h-60 animate-pulse rounded-2xl bg-surface-1 motion-reduce:animate-none" />;
  if (!user) return <SignInPrompt reason="checkout" />;
  if (!lines.length)
    return (
      <div className="mt-8 grid max-w-md gap-5">
        <p className="text-soft">{t("empty")}</p>
        <Link href="/cart" className="btn-primary justify-self-start">
          {t("backToCart")}
        </Link>
      </div>
    );

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const next: Errors = {};
    for (const k of ["name", "address", "city"] as const) if (!v(k)) next[k] = t("required");
    if (!/^[+\d][\d\s-]{6,19}$/.test(v("phone"))) next.phone = v("phone") ? t("phoneInvalid") : t("required");
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) {
      document.getElementById(`co-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      const r = await placeOrder({
        name: v("name"),
        phone: v("phone"),
        address: v("address"),
        city: v("city"),
        notes: v("notes"),
        lines: cart.lines,
        build: buildInCart,
      });
      if (r.ok) {
        cart.clear();
        cartBuild.set(null);
        router.push(`/account/orders/${r.orderNumber}?placed=1`);
        return;
      }
      const names = (r.slugs ?? []).map((s) => products[s]?.name ?? s).join(", ");
      setFormError(r.error === "stock" ? t("errors.stock", { names }) : r.error === "gone" ? t("errors.gone", { names }) : r.error === "invalid" ? t("errors.invalid") : t("errors.failed"));
    } catch {
      setFormError(t("errors.failed"));
    }
    setBusy(false);
  }

  const field = (name: keyof Errors, label: string, props: React.ComponentProps<typeof Input>) => (
    <Field data-invalid={errors[name] ? true : undefined}>
      <FieldLabel htmlFor={`co-${name}`}>{label}</FieldLabel>
      <Input id={`co-${name}`} name={name} className="h-12 rounded-xl border-surface-3 bg-surface-2 px-4 text-[15px] focus-visible:border-brand/60 focus-visible:ring-brand/30" aria-invalid={errors[name] ? true : undefined} aria-describedby={errors[name] ? `co-${name}-err` : undefined} {...props} />
      {errors[name] ? <FieldError id={`co-${name}-err`}>{errors[name]}</FieldError> : null}
    </Field>
  );

  return (
    <>
    <ol aria-label={ts("stepsLabel")} className="mt-4 flex items-center gap-3 font-heading text-xs font-bold tracking-[0.12em] uppercase">
      <li className="flex items-center gap-1 text-success">
        <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
        {ts("steps.cart")}
      </li>
      <li aria-hidden="true" className="h-px w-6 bg-surface-3" />
      <li aria-current="step" className="text-brand">{ts("steps.details")}</li>
      <li aria-hidden="true" className="h-px w-6 bg-surface-3" />
      <li className="text-soft">{ts("steps.payment")}</li>
    </ol>
    <form onSubmit={submit} noValidate className="mt-8 grid gap-6 pb-16 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
      <div className="grid gap-6">
        <FieldSet className="card-surface rounded-2xl p-5 sm:p-7 [&_legend]:font-heading [&_legend]:text-sm [&_legend]:font-bold [&_legend]:tracking-[0.08em] [&_legend]:uppercase [&_label]:text-xs [&_label]:font-bold [&_label]:tracking-[0.06em] [&_label]:text-soft [&_label]:uppercase">
          <FieldLegend>{t("contact")}</FieldLegend>
          <FieldGroup className="gap-4 sm:grid sm:grid-cols-2">
            {field("name", t("name"), { autoComplete: "name", defaultValue: user.name, maxLength: 120 })}
            {field("phone", t("phone"), { type: "tel", inputMode: "tel", autoComplete: "tel", dir: "ltr", maxLength: 20, placeholder: "01xxxxxxxxx" })}
          </FieldGroup>
        </FieldSet>
        <FieldSet className="card-surface rounded-2xl p-5 sm:p-7 [&_legend]:font-heading [&_legend]:text-sm [&_legend]:font-bold [&_legend]:tracking-[0.08em] [&_legend]:uppercase [&_label]:text-xs [&_label]:font-bold [&_label]:tracking-[0.06em] [&_label]:text-soft [&_label]:uppercase">
          <FieldLegend>{t("deliveryTitle")}</FieldLegend>
          <FieldGroup className="gap-4">
            {field("address", t("address"), { autoComplete: "street-address", maxLength: 300 })}
            {field("city", t("city"), { autoComplete: "address-level2", maxLength: 80 })}
            <Field>
              <FieldLabel htmlFor="co-notes">{t("notes")}</FieldLabel>
              <Textarea id="co-notes" name="notes" rows={3} maxLength={500} className="rounded-xl border-surface-3 bg-surface-2 px-4 text-[15px] focus-visible:border-brand/60 focus-visible:ring-brand/30" />
            </Field>
          </FieldGroup>
        </FieldSet>
        <FieldSet className="card-surface rounded-2xl p-5 sm:p-7 [&_legend]:font-heading [&_legend]:text-sm [&_legend]:font-bold [&_legend]:tracking-[0.08em] [&_legend]:uppercase [&_label]:text-xs [&_label]:font-bold [&_label]:tracking-[0.06em] [&_label]:text-soft [&_label]:uppercase">
          <FieldLegend>{t("paymentTitle")}</FieldLegend>
          <div className="flex gap-3 rounded-xl border border-brand/40 bg-brand/10 p-4">
            <Banknote className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
            <div>
              <p className="font-medium text-ink">{t("cod")}</p>
              <p className="mt-0.5 text-small text-soft">{t("codBody")}</p>
            </div>
          </div>
        </FieldSet>
      </div>

      <section aria-labelledby="co-summary" className="card-surface rounded-2xl p-5 sm:p-6 lg:sticky lg:top-[calc(var(--nav-h)+24px)]">
        <h2 id="co-summary" className="font-display text-lg font-extrabold text-ink uppercase">
          {t("summary")}
        </h2>
        {buildInCart ? (
          <p className="mt-2 flex items-center gap-2 text-small text-soft">
            <Hammer className="size-4 text-brand" aria-hidden="true" />
            {t("includesBuild")}
          </p>
        ) : null}
        <ul className="mt-5 grid gap-3">
          {lines.map((l) => (
            <li key={l.slug} className="flex items-center gap-3 text-sm">
              <span className="force-dark relative size-12 shrink-0 overflow-hidden rounded-lg">
                {l.p.images[0] ? <ProductImage src={l.p.images[0]} alt="" fill sizes="48px" className="absolute inset-0" imageClassName="object-cover" /> : null}
                <span className="absolute -end-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-ink px-1 text-[10px] leading-5 font-bold text-ground tabular-nums">{l.qty}</span>
              </span>
              <span className="min-w-0 flex-1 text-ink" dir="ltr" translate="no">
                {l.p.name}
              </span>
              <span className="shrink-0 font-semibold tabular-nums text-ink">{egp(l.p.price * l.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-5 grid gap-2 border-t border-surface-3 pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-soft">{t("subtotal")}</dt>
            <dd className="tabular-nums">{egp(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-soft">{t("delivery")}</dt>
            <dd className="text-soft">{t("deliveryValue")}</dd>
          </div>
          <div className="mt-2 flex items-baseline justify-between border-t border-surface-3 pt-3">
            <dt className="font-semibold">{t("total")}</dt>
            <dd className="font-display text-xl font-black text-ink">{egp(subtotal)}</dd>
          </div>
        </dl>
        {formError ? (
          <p role="alert" className="mt-4 text-sm text-danger">
            {formError}
          </p>
        ) : null}
        <button type="submit" className="btn-primary mt-6 w-full disabled:opacity-60" disabled={busy}>
          <Lock className="size-4" aria-hidden="true" />
          {busy ? t("placing") : t("place")}
        </button>
      </section>
    </form>
    </>
  );
}
