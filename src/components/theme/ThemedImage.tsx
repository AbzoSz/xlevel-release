import Image, { type ImageProps } from "next/image";
import { cn } from "cn";

/**
 * An image with an optional light-theme version. Both are in the markup and CSS shows the right one,
 * so the first paint matches the theme without waiting for hydration. It keys off the theme class on <html>,
 * so it also works inside .force-dark surfaces (where the light: variant deliberately stops).
 */
export function ThemedImage({ src, srcLight, className, ...props }: ImageProps & { src: string; srcLight?: string }) {
  if (!srcLight) return <Image src={src} className={className} {...props} />;
  return (
    <>
      <Image src={src} className={cn(className, "[.light_&]:hidden")} {...props} />
      <Image src={srcLight} className={cn(className, "hidden [.light_&]:block")} {...props} />
    </>
  );
}
