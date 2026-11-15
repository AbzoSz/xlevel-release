"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { RotateCcw, Save, Type } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { nameFormatCss } from "@/lib/name-format-css";
import { DEFAULT_NAME_FORMAT, NAME_FORMAT_OPTIONS, type NameFormat } from "@/lib/site-settings-shared";
import { saveNameFormat } from "@/app/admin/actions";

type Field = keyof NameFormat;
const FIELDS: Field[] = ["font", "case", "weight", "size", "lines"];

/** each font option's label is set in that font, so the choice is visible before it's made */
const FONT_CLASS: Record<string, string> = { display: "font-display", heading: "font-heading", body: "font-sans" };

/**
 * How product names look across the store. Choices preview live on a product card and a product page title; "Save"
 * makes them live for every visitor. "Store default" leaves each place's own styling alone.
 */
export function NameFormatCard({ saved, sample }: { saved: NameFormat; sample: { name: string; brand: string; price: string } }) {
  const t = useTranslations("appearance.names");
  const router = useRouter();
  const [f, setF] = useState<NameFormat>(saved);
  const [busy, start] = useTransition();
  const dirty = FIELDS.some((k) => f[k] !== saved[k]);
  const isDefault = FIELDS.every((k) => saved[k] === "default");

  function save(next: NameFormat, message: string) {
    start(async () => {
      const r = await saveNameFormat(next);
      if (r.ok) {
        toast.success(message);
        setF(next);
        router.refresh();
      } else toast.error(t("failed"));
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Type className="size-4" aria-hidden="true" />
          {t("title")}
          <Badge variant={isDefault ? "secondary" : "default"} className="ms-auto">
            {isDefault ? t("isDefault") : t("isCustom")}
          </Badge>
        </CardTitle>
        <CardDescription>{t("lead")}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-5">
          {FIELDS.map((field) => (
            <fieldset key={field} className="grid gap-2">
              <legend className="mb-2 text-sm font-medium">
                {t(`${field}.label`)}
                {field === "size" || field === "lines" ? <span className="ms-1.5 text-xs font-normal text-muted-foreground">{t("cardsOnly")}</span> : null}
              </legend>
              <div className="flex flex-wrap gap-1.5">
                {NAME_FORMAT_OPTIONS[field].map((value) => (
                  <label
                    key={value}
                    className={cn(
                      "inline-flex min-h-9 cursor-pointer items-center rounded-md border px-3 text-sm transition-colors select-none hover:bg-muted",
                      "has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring has-[input:focus-visible]:ring-offset-1",
                      "has-[input:checked]:border-primary has-[input:checked]:bg-primary has-[input:checked]:text-primary-foreground",
                      field === "font" && FONT_CLASS[value],
                      field === "font" && value !== "default" && "font-semibold"
                    )}
                  >
                    <input
                      type="radio"
                      name={`name-${field}`}
                      value={value}
                      checked={f[field] === value}
                      onChange={() => setF((cur) => ({ ...cur, [field]: value }))}
                      className="sr-only"
                    />
                    {t(`${field}.${value}`)}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>

        <div className="grid content-start gap-3">
          <p className="text-sm font-medium" id="names-preview">
            {t("preview")}
          </p>
          {/* the same rules the store gets, scoped to this box and its own class (the saved ones can't leak in) */}
          <style dangerouslySetInnerHTML={{ __html: nameFormatCss(f, "[data-name-preview]", ".np-name") }} />
          <div data-name-preview aria-labelledby="names-preview" className="grid gap-4 rounded-lg border bg-[#101116] p-4 text-[#f4f4f5]">
            <div className="grid max-w-64 overflow-hidden rounded-xl border border-white/10 bg-[#17181d]">
              <div className="product-frame aspect-[4/3]" />
              <div className="p-4">
                <p className="text-[11px] font-bold tracking-[0.12em] text-white/55 uppercase">{sample.brand}</p>
                <p data-name="tile" dir="auto" className="np-name mt-1.5 line-clamp-2 min-h-[2.5em] font-heading text-[17px] leading-tight font-bold">
                  {sample.name}
                </p>
                <p className="mt-3 font-display text-[17px] font-extrabold">{sample.price}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-white/55">{t("pageTitle")}</p>
              <p dir="auto" className="np-name mt-1 font-display text-[1.6rem] leading-[1.15] font-extrabold text-balance">
                {sample.name}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" onClick={() => save(f, t("saved"))} disabled={busy || !dirty}>
              <Save aria-hidden="true" />
              {busy ? t("saving") : t("save")}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => save(DEFAULT_NAME_FORMAT, t("resetDone"))} disabled={busy || (isDefault && !dirty)}>
              <RotateCcw aria-hidden="true" />
              {t("reset")}
            </Button>
            {dirty ? (
              <p role="status" className="text-xs text-muted-foreground">
                {t("unsaved")}
              </p>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
