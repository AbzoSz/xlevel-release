"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { adjustStock } from "@/app/admin/actions";

/** A signed amount (+5 received, −1 damaged) and a required note. */
export function StockAdjustForm({ productId }: { productId: string }) {
  const router = useRouter();
  const t = useTranslations("history");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        start(async () => {
          const r = await adjustStock(productId, Number(f.get("amount")), String(f.get("note") ?? ""));
          if (!r.ok) return setError(r.error ?? t("notSaved"));
          setError(null);
          form.reset();
          toast.success(t("adjusted"));
          router.refresh();
        });
      }}
    >
      <div className="grid gap-1.5">
        <Label htmlFor="adj-amount">{t("amount")}</Label>
        <Input id="adj-amount" name="amount" type="number" step={1} required placeholder={t("amountPlaceholder")} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="adj-note">{t("noteRequired")}</Label>
        <Textarea id="adj-note" name="note" required minLength={3} maxLength={300} rows={3} placeholder={t("notePlaceholder")} />
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? t("saving") : t("adjust")}
      </Button>
    </form>
  );
}
