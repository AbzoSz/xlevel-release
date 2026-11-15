"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { productInput, slugify, type ProductInput } from "@/lib/product-schema";
import { BUILD_KEYS, SPEC_KEYS_BY_CATEGORY } from "@/lib/specs";
import { saveProduct, setProductActive } from "@/app/admin/actions";

type Initial = Partial<ProductInput> & { id?: string };
type Props = { initial: Initial; departments: { slug: string; name: string }[]; subcategories: Record<string, { slug: string; name: string }[]> };

const select = "h-8 w-full rounded-lg border border-input bg-background px-2 text-sm";

function Row({ label, htmlFor, error, hint, children }: { label: string; htmlFor: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && !error ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {error ? (
        <p id={`${htmlFor}-err`} className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Every product field, both languages and the specs (key/value rows), validated with the shared zod schema. */
export function ProductForm({ initial, departments, subcategories }: Props) {
  const router = useRouter();
  const t = useTranslations("productForm");
  const tv = useTranslations("validation");
  const [v, setV] = useState({
    sku: initial.sku ?? "",
    slug: initial.slug ?? "",
    category: initial.category ?? "",
    subcategories: initial.subcategories ?? [],
    brand: initial.brand ?? "",
    variant: initial.variant ?? "",
    nameEn: initial.nameEn ?? "",
    nameAr: initial.nameAr ?? "",
    summaryEn: initial.summaryEn ?? "",
    summaryAr: initial.summaryAr ?? "",
    descriptionEn: initial.descriptionEn ?? "",
    descriptionAr: initial.descriptionAr ?? "",
    priceEgp: initial.priceEgp?.toString() ?? "",
    compareAtPriceEgp: initial.compareAtPriceEgp?.toString() ?? "",
    stock: initial.stock?.toString() ?? "0",
    isActive: initial.isActive ?? true,
    badges: initial.badges ?? [],
  });
  const [specs, setSpecs] = useState<{ key: string; value: string }[]>(() => {
    const rows = Object.entries(initial.specs ?? {}).map(([key, value]) => ({ key, value }));
    return rows.length ? rows : (SPEC_KEYS_BY_CATEGORY[initial.category ?? ""] ?? []).map((key) => ({ key, value: "" }));
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [slugTouched, setSlugTouched] = useState(!!initial.slug);

  const set = <K extends keyof typeof v>(k: K, value: (typeof v)[K]) => setV((s) => ({ ...s, [k]: value }));
  const err = (k: string) => ({ "aria-invalid": errors[k] ? true : undefined, "aria-describedby": errors[k] ? `pf-${k}-err` : undefined });

  /** Adds the spec keys the department's compare table and builder checks use, keeping what's filled in. */
  function prefill(category: string) {
    const have = new Set(specs.map((s) => s.key));
    const add = (SPEC_KEYS_BY_CATEGORY[category] ?? []).filter((k) => !have.has(k)).map((key) => ({ key, value: "" }));
    setSpecs([...specs.filter((s) => s.key || s.value), ...add]);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const input = {
      ...v,
      compareAtPriceEgp: v.compareAtPriceEgp.trim() ? v.compareAtPriceEgp : null,
      specs: Object.fromEntries(specs.filter((s) => s.key.trim() && s.value.trim()).map((s) => [s.key.trim(), s.value.trim()])),
    };
    const parsed = productInput.safeParse(input);
    if (!parsed.success) {
      // one message per field, in the admin's language (the schema's own messages are English)
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), tv.has(String(i.path[0])) ? tv(String(i.path[0])) : tv("default")])));
      toast.error(t("fixFields"));
      return;
    }
    setBusy(true);
    const r = await saveProduct(initial.id ?? null, parsed.data);
    setBusy(false);
    if (!r.ok) {
      setErrors(r.errors);
      toast.error(t("notSaved"));
      return;
    }
    setErrors({});
    toast.success(r.matched ? t("matched", { name: r.matched }) : t("saved"));
    if (!initial.id || r.id !== initial.id) router.replace(`/admin/products/${r.id}`);
    else router.refresh();
  }

  async function toggleArchive() {
    if (!initial.id) return;
    await setProductActive(initial.id, !v.isActive);
    set("isActive", !v.isActive);
    toast.success(v.isActive ? t("archivedToast") : t("restoredToast"));
    router.refresh();
  }

  const subs = subcategories[v.category] ?? [];

  return (
    <form onSubmit={submit} noValidate className="grid max-w-4xl gap-8">
      <section className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">{t("basics")}</h2>
        <Row label={t("sku")} htmlFor="pf-sku" error={errors.sku} hint={t("skuHint")}>
          <Input id="pf-sku" dir="ltr" value={v.sku} onChange={(e) => set("sku", e.target.value)} className="font-mono" autoComplete="off" spellCheck={false} {...err("sku")} />
        </Row>
        <Row label={t("slug")} htmlFor="pf-slug" error={errors.slug} hint={t("slugHint")}>
          <Input
            id="pf-slug"
            dir="ltr"
            value={v.slug}
            onChange={(e) => {
              setSlugTouched(true);
              set("slug", e.target.value);
            }}
            className="font-mono"
            autoComplete="off"
            spellCheck={false}
            {...err("slug")}
          />
        </Row>
        <Row label={t("category")} htmlFor="pf-category" error={errors.category}>
          <select
            id="pf-category"
            className={select}
            value={v.category}
            onChange={(e) => {
              set("category", e.target.value);
              set("subcategories", []);
              prefill(e.target.value);
            }}
            {...err("category")}
          >
            <option value="">{t("choose")}</option>
            {departments.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name}
              </option>
            ))}
          </select>
        </Row>
        <Row label={t("brand")} htmlFor="pf-brand" error={errors.brand}>
          <Input id="pf-brand" dir="ltr" value={v.brand} onChange={(e) => set("brand", e.target.value)} {...err("brand")} />
        </Row>
        <Row label={t("variant")} htmlFor="pf-variant" error={errors.variant} hint={t("variantHint")}>
          <Input id="pf-variant" dir="ltr" value={v.variant} onChange={(e) => set("variant", e.target.value)} {...err("variant")} />
        </Row>
        {subs.length ? (
          <fieldset className="grid gap-2 sm:col-span-2">
            <legend className="mb-1 text-sm font-medium">{t("subcategories")}</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {subs.map((s) => (
                <label key={s.slug} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={v.subcategories.includes(s.slug)}
                    onCheckedChange={(on) => set("subcategories", on ? [...v.subcategories, s.slug] : v.subcategories.filter((x) => x !== s.slug))}
                  />
                  {s.name}
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}
      </section>

      <section className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">{t("text")}</h2>
        <Row label={t("nameEn")} htmlFor="pf-nameEn" error={errors.nameEn}>
          <Input
            id="pf-nameEn"
            dir="ltr"
            lang="en"
            value={v.nameEn}
            onChange={(e) => {
              set("nameEn", e.target.value);
              if (!slugTouched) set("slug", slugify(e.target.value));
            }}
            {...err("nameEn")}
          />
        </Row>
        <Row label={t("nameAr")} htmlFor="pf-nameAr" error={errors.nameAr} hint={t("nameArHint")}>
          <Input id="pf-nameAr" dir="rtl" lang="ar" value={v.nameAr} onChange={(e) => set("nameAr", e.target.value)} {...err("nameAr")} />
        </Row>
        <Row label={t("summaryEn")} htmlFor="pf-summaryEn" error={errors.summaryEn}>
          <Input id="pf-summaryEn" dir="ltr" lang="en" value={v.summaryEn} onChange={(e) => set("summaryEn", e.target.value)} {...err("summaryEn")} />
        </Row>
        <Row label={t("summaryAr")} htmlFor="pf-summaryAr" error={errors.summaryAr}>
          <Input id="pf-summaryAr" dir="rtl" lang="ar" value={v.summaryAr} onChange={(e) => set("summaryAr", e.target.value)} {...err("summaryAr")} />
        </Row>
        <Row label={t("descriptionEn")} htmlFor="pf-descriptionEn" error={errors.descriptionEn} hint={t("descriptionHint")}>
          <Textarea id="pf-descriptionEn" dir="ltr" lang="en" rows={6} value={v.descriptionEn} onChange={(e) => set("descriptionEn", e.target.value)} {...err("descriptionEn")} />
        </Row>
        <Row label={t("descriptionAr")} htmlFor="pf-descriptionAr" error={errors.descriptionAr} hint={t("descriptionHint")}>
          <Textarea id="pf-descriptionAr" dir="rtl" lang="ar" rows={6} value={v.descriptionAr} onChange={(e) => set("descriptionAr", e.target.value)} {...err("descriptionAr")} />
        </Row>
      </section>

      <section className="grid gap-4 rounded-lg border p-4 sm:grid-cols-3">
        <h2 className="font-semibold sm:col-span-3">{t("priceStock")}</h2>
        <Row label={t("price")} htmlFor="pf-priceEgp" error={errors.priceEgp}>
          <Input id="pf-priceEgp" inputMode="numeric" value={v.priceEgp} onChange={(e) => set("priceEgp", e.target.value)} {...err("priceEgp")} />
        </Row>
        <Row label={t("wasPrice")} htmlFor="pf-compareAtPriceEgp" error={errors.compareAtPriceEgp} hint={t("wasPriceHint")}>
          <Input id="pf-compareAtPriceEgp" inputMode="numeric" value={v.compareAtPriceEgp} onChange={(e) => set("compareAtPriceEgp", e.target.value)} {...err("compareAtPriceEgp")} />
        </Row>
        <Row label={t("stock")} htmlFor="pf-stock" error={errors.stock}>
          <Input id="pf-stock" inputMode="numeric" value={v.stock} onChange={(e) => set("stock", e.target.value)} {...err("stock")} />
        </Row>
        <div className="flex flex-wrap items-center gap-6 sm:col-span-3">
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={v.isActive} onCheckedChange={(on) => set("isActive", on)} />
            {t("activeLabel")}
          </label>
          {(["new", "bestseller"] as const).map((b) => (
            <label key={b} className="flex items-center gap-2 text-sm">
              <Checkbox checked={v.badges.includes(b)} onCheckedChange={(on) => set("badges", on ? [...v.badges, b] : v.badges.filter((x) => x !== b))} />
              {t(b === "new" ? "badgeNew" : "badgeBestseller")}
            </label>
          ))}
        </div>
      </section>

      <section className="grid gap-3 rounded-lg border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">{t("specs")}</h2>
          <span className="flex gap-2">
            {v.category ? (
              <Button type="button" variant="outline" size="sm" onClick={() => prefill(v.category)}>
                {t("addCategoryKeys")}
              </Button>
            ) : null}
            <Button type="button" variant="outline" size="sm" onClick={() => setSpecs([...specs, { key: "", value: "" }])}>
              <Plus aria-hidden="true" /> {t("addRow")}
            </Button>
          </span>
        </div>
        <p className="text-xs text-muted-foreground">{t("specsHelp", { keys: Object.keys(BUILD_KEYS).join(", ") })}</p>
        <div className="grid gap-2">
          {specs.map((s, i) => (
            <div key={i} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] gap-2">
              <Input aria-label={t("specKey", { n: i + 1 })} dir="ltr" value={s.key} onChange={(e) => setSpecs(specs.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))} className={s.key in BUILD_KEYS ? "font-mono" : ""} />
              <Input aria-label={t("specValue", { n: i + 1 })} dir="auto" value={s.value} onChange={(e) => setSpecs(specs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
              <Button type="button" variant="ghost" size="icon" aria-label={t("removeSpec", { name: s.key || i + 1 })} onClick={() => setSpecs(specs.filter((_, j) => j !== i))}>
                <X aria-hidden="true" />
              </Button>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy}>
          {busy ? t("saving") : initial.id ? t("saveChanges") : t("create")}
        </Button>
        {initial.id ? (
          <Button type="button" variant={v.isActive ? "destructive" : "secondary"} onClick={toggleArchive}>
            {v.isActive ? t("archive") : t("restore")}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
