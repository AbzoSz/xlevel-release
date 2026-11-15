"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { cn } from "cn";
import { ProductImage } from "@/components/shop/ProductImage";

/** The product's photos: the main one large, others as thumbnails that swap in with a short crossfade. */
export function Gallery({ images, name, alts }: { images: string[]; name: string; alts?: string[] }) {
  const [i, setI] = useState(0);
  const t = useTranslations("shop");
  return (
    <div>
      <div className="force-dark relative aspect-square overflow-hidden rounded-3xl border border-surface-3 bg-void shadow-[0_30px_70px_-40px_rgb(0_0_0/0.9)]">
        <AnimatePresence initial={false}>
          <motion.div key={images[i]} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="absolute inset-0">
            <ProductImage
              src={images[i]}
              alt={alts?.[i] && alts[i] !== name ? alts[i] : images.length > 1 ? t("photoOf", { name, n: i + 1, total: images.length }) : name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="absolute inset-0"
            />
          </motion.div>
        </AnimatePresence>
      </div>
      {images.length > 1 ? (
        <ul className="mt-3 flex gap-2" aria-label={t("photos")}>
          {images.map((src, n) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setI(n)}
                aria-label={t("showPhoto", { n: n + 1 })}
                aria-current={n === i || undefined}
                className={cn(
                  "force-dark relative block size-20 overflow-hidden rounded-xl bg-void ring-2 transition-[box-shadow] focus-visible:ring-brand-2 focus-visible:outline-none",
                  n === i ? "ring-brand" : "ring-transparent hover:ring-line/20"
                )}
              >
                <ProductImage src={src} alt="" fill sizes="80px" className="absolute inset-0" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
