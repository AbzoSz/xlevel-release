"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { deleteBuild } from "@/lib/store-actions";

export function DeleteBuildButton({ id, name }: { id: number; name: string }) {
  const t = useTranslations("account");
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      variant="steel"
      size="lg"
      aria-label={t("delete", { name })}
      disabled={pending}
      onClick={() =>
        window.confirm(t("confirmDelete", { name })) &&
        start(async () => {
          await deleteBuild(id);
          router.refresh();
        })
      }
    >
      <Trash2 aria-hidden="true" className="text-ember" />
    </Button>
  );
}
