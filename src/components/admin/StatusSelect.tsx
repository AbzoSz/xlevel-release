"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** A status dropdown with a Save button, for orders and quote requests. */
export function StatusSelect({ id, value, options, action, label }: { id: number; value: string; options: readonly string[]; action: (id: number, s: string) => Promise<void | { ok: boolean; error?: string }>; label: string }) {
  const router = useRouter();
  const t = useTranslations();
  const [v, setV] = useState(value);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await action(id, v);
          if (r && !r.ok) {
            toast.error(r.error ?? t("statusSelect.failed"));
            setV(value);
            return;
          }
          toast.success(t("statusSelect.saved", { status: t(`status.${v}`) }));
          router.refresh();
        });
      }}
    >
      <select aria-label={label} value={v} onChange={(e) => setV(e.target.value)} className="h-8 rounded-lg border border-input bg-background px-2 text-sm">
        {options.map((s) => (
          <option key={s} value={s}>
            {t(`status.${s}`)}
          </option>
        ))}
      </select>
      <Button type="submit" size="sm" disabled={pending || v === value}>
        {pending ? t("statusSelect.saving") : t("statusSelect.save")}
      </Button>
    </form>
  );
}
