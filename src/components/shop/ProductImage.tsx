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
 */
export function ProductImage({ className, imageClassName, alt, fill, width, height, ...props }: Props) {
  return (
    <span className={cn("product-frame relative block overflow-hidden", className)}>
      {fill || !width ? (
        <Image alt={alt} fill sizes={props.sizes ?? "100px"} className={cn("object-contain", imageClassName)} {...props} />
      ) : (
        <Image alt={alt} width={width} height={height} className={cn("size-full object-contain", imageClassName)} {...props} />
      )}
    </span>
  );
}
