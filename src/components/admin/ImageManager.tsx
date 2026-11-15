"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, Star, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { compressImage } from "@/lib/image-client";
import { deleteImage, reorderImages, setPrimaryImage, updateImageAlt, uploadImage, type AdminImage } from "@/app/admin/actions";
import { ProductImage } from "@/components/shop/ProductImage";

export function ImageManager({ productId, images }: { productId: string; images: AdminImage[] }) {
  const router = useRouter();
  const t = useTranslations("images");
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);

  async function upload(files: File[]) {
    const list = files.filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    let ok = 0;
    const opaque: string[] = [];
    for (const [i, f] of list.entries()) {
      setProgress(t("progress", { n: i + 1, total: list.length }));
      try {
        const { file, transparent } = await compressImage(f);
        const form = new FormData();
        form.set("file", file);
        const r = await uploadImage(productId, form);
        if (r.ok) ok++;
        if (r.ok && !transparent) opaque.push(f.name);
        else toast.error(`${f.name}: ${r.error}`);
      } catch {
        toast.error(t("failed", { file: f.name }));
      }
    }
    setProgress(null);
    if (ok) toast.success(t("uploaded", { count: ok }));
    // not blocking: opaque photos still show, just on their own background instead of the themed one
    if (opaque.length) toast.warning(t("opaque", { files: opaque.join(", ") }), { duration: 8000 });
    router.refresh();
  }

  async function move(i: number, d: -1 | 1) {
    const ids = images.map((x) => x.id);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    await reorderImages(productId, ids);
    router.refresh();
  }

  return (
    <section className="grid max-w-4xl gap-4 rounded-lg border p-4" aria-labelledby="images-title">
      <h2 id="images-title" className="font-semibold">
        {t("title")}
      </h2>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void upload([...e.dataTransfer.files]);
        }}
        className={cn("grid place-items-center gap-2 rounded-lg border-2 border-dashed p-6 text-center text-sm text-muted-foreground", over && "border-primary bg-muted")}
      >
        <Upload className="size-6" aria-hidden="true" />
        <p>{t("drop")}</p>
        <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()} disabled={!!progress}>
          {t("choose")}
        </Button>
        <input ref={input} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => void upload([...(e.target.files ?? [])])} />
        <p className="text-xs">{t("hint")}</p>
        {progress ? (
          <p role="status" className="text-foreground">
            {progress}
          </p>
        ) : null}
      </div>

      {images.length ? (
        <ul className="grid gap-3">
          {images.map((img, i) => (
            <li key={img.id} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[96px_minmax(0,1fr)_auto] sm:items-center">
              <ProductImage src={img.url} alt={img.altEn} width={96} height={96} className="size-24 rounded" />
              <form
                className="grid gap-2 sm:grid-cols-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  await updateImageAlt(img.id, String(f.get("altEn")), String(f.get("altAr")));
                  toast.success(t("altSaved"));
                }}
              >
                <Input name="altEn" defaultValue={img.altEn} dir="ltr" lang="en" aria-label={t("altEn")} placeholder={t("altEn")} />
                <Input name="altAr" defaultValue={img.altAr} dir="rtl" lang="ar" aria-label={t("altAr")} placeholder={t("altAr")} />
                <Button type="submit" variant="outline" size="sm" className="justify-self-start">
                  {t("saveAlt")}
                </Button>
              </form>
              <div className="flex gap-1">
                <Button type="button" variant="ghost" size="icon" aria-label={t("moveUp")} disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp aria-hidden="true" />
                </Button>
                <Button type="button" variant="ghost" size="icon" aria-label={t("moveDown")} disabled={i === images.length - 1} onClick={() => move(i, 1)}>
                  <ArrowDown aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant={img.isPrimary ? "secondary" : "ghost"}
                  size="icon"
                  aria-label={img.isPrimary ? t("primary") : t("makePrimary")}
                  aria-pressed={img.isPrimary}
                  onClick={async () => {
                    await setPrimaryImage(productId, img.id);
                    router.refresh();
                  }}
                >
                  <Star aria-hidden="true" className={img.isPrimary ? "fill-current" : ""} />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("delete")}
                  onClick={async () => {
                    if (!confirm(t("confirmDelete"))) return;
                    await deleteImage(img.id);
                    router.refresh();
                  }}
                >
                  <Trash2 aria-hidden="true" className="text-destructive" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{t("none")}</p>
      )}
    </section>
  );
}
