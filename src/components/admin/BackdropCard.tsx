"use client";

import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ImageUp, Moon, RotateCcw, Sun } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { compressImage } from "@/lib/image-client";
import { resetBackdrop, uploadBackdrop } from "@/app/admin/actions";

type Props = {
  theme: "dark" | "light";
  /** what the store shows now: the upload, the built-in picture, or null for the stylesheet's own backdrop */
  url: string | null;
  custom: boolean;
  /** a product cut-out to float on the preview, or null when the catalogue has no photos yet */
  product: { src: string; name: string } | null;
};

/** One theme's product backdrop: a preview with a real product on it, upload (button or drop) and reset. */
export function BackdropCard({ theme, url, custom, product }: Props) {
  const t = useTranslations("appearance");
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, start] = useTransition();
  // the picked file shows at once, before the upload finishes
  const [local, setLocal] = useState<string | null>(null);
  const shown = local ?? url;
  const Icon = theme === "dark" ? Moon : Sun;

  function upload(f: File | undefined) {
    if (!f || !f.type.startsWith("image/")) {
      if (f) toast.error(t("notImage"));
      return;
    }
    const preview = URL.createObjectURL(f);
    setLocal(preview);
    start(async () => {
      try {
        const { file } = await compressImage(f);
        const form = new FormData();
        form.set("file", file);
        const r = await uploadBackdrop(theme, form);
        if (r.ok) toast.success(t("saved", { theme: t(`${theme}.name`) }));
        else toast.error(r.error ?? t("failed"));
      } catch {
        toast.error(t("failed"));
      }
      router.refresh();
      setLocal(null);
      URL.revokeObjectURL(preview);
    });
  }

  function reset() {
    if (!confirm(t("confirmReset", { theme: t(`${theme}.name`) }))) return;
    start(async () => {
      await resetBackdrop(theme);
      toast.success(t("resetDone", { theme: t(`${theme}.name`) }));
      router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className="size-4" aria-hidden="true" />
          {t(`${theme}.name`)}
          <Badge variant={custom ? "default" : "secondary"} className="ms-auto">
            {custom ? t("custom") : t("default")}
          </Badge>
        </CardTitle>
        <CardDescription>{t(`${theme}.lead`)}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {/* the same crop the store uses: cover, anchored to the bottom, in a square tile and a wide frame */}
        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3" aria-busy={busy}>
          {(["aspect-square", "aspect-[3/2]"] as const).map((ratio, i) => (
            <figure key={ratio} className="grid gap-1.5">
              <div
                data-backdrop-preview
                className={cn("relative overflow-hidden rounded-md border bg-cover bg-bottom bg-no-repeat transition-opacity", ratio, !shown && "product-frame", busy && "opacity-60")}
                style={shown ? { backgroundImage: `url("${shown}")`, backgroundColor: theme === "dark" ? "#0d0e12" : "#f6dcc0" } : undefined}
              >
                {product ? <Image src={product.src} alt="" fill sizes="(min-width: 1280px) 20vw, 50vw" className="object-contain p-[10%]" /> : null}
              </div>
              <figcaption className="text-xs text-muted-foreground">{i === 0 ? t("previewTile") : t("previewWide")}</figcaption>
            </figure>
          ))}
        </div>
        {product ? <p className="sr-only">{t("previewWith", { name: product.name })}</p> : null}

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            upload(e.dataTransfer.files[0]);
          }}
          className={cn("grid gap-3 rounded-lg border-2 border-dashed p-4 text-sm text-muted-foreground transition-colors", over && "border-primary bg-muted")}
        >
          <p>{t("drop")}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={() => input.current?.click()} disabled={busy}>
              <ImageUp aria-hidden="true" />
              {busy && local ? t("uploading") : custom ? t("replace") : t("upload")}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={reset} disabled={busy || !custom}>
              <RotateCcw aria-hidden="true" />
              {t("reset")}
            </Button>
          </div>
          <input
            ref={input}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/avif"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <p className="text-xs">{t("hint")}</p>
        </div>
      </CardContent>
    </Card>
  );
}
