"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";
import { cn } from "@/lib/utils";

type Props = Omit<ImageProps, "alt" | "className"> & {
  alt: string;
  /** sizes the frame (it fills its box: give it the box's size or `absolute inset-0`) */
  className?: string;
  imageClassName?: string;
};

/**
 * Every product photo on the site sits in this frame: a themed backdrop made only of CSS variables (a dark surface with
 * an orange glow in dark mode, navy with a blue and gold glow in light mode; `.product-frame` in globals.css), so
 * cut-out images float on it and opaque photos simply cover it. No JS reads the theme and nothing uses
 * filter: drop-shadow, so it costs nothing per card. Sizing, priority and lazy loading pass straight to next/image.
 *
 * A photo that fails to load (deleted, or a page cached before it was replaced) leaves just the backdrop: no broken-image
 * icon and no alt text spilling over the layout. Screen readers still get the alt text.
 */
export function ProductImage({ className, imageClassName, alt, fill, width, height, onError, ...props }: Props) {
  const src = typeof props.src === "string" ? props.src : "";
  const [failed, setFailed] = useState<string | null>(null);
  const broken = failed !== null && failed === src;
  const fail: ImageProps["onError"] = (e) => {
    setFailed(src);
    onError?.(e);
  };
  return (
    <span className={cn("product-frame relative block overflow-hidden", className)}>
      {broken ? (
        alt ? <span className="sr-only">{alt}</span> : null
      ) : fill || !width ? (
        <Image alt={alt} fill sizes={props.sizes ?? "100px"} onError={fail} className={cn("object-contain text-transparent", imageClassName)} {...props} />
      ) : (
        <Image alt={alt} width={width} height={height} onError={fail} className={cn("size-full object-contain text-transparent", imageClassName)} {...props} />
      )}
    </span>
  );
}
