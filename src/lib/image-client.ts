"use client";

import imageCompression from "browser-image-compression";

const MAX = 1600;

/** True when some pixels are see-through (alpha < 250), sampled on a small copy so it stays quick. */
export async function hasTransparency(file: Blob): Promise<boolean> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 256 / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const data = ctx.getImageData(0, 0, w, h).data;
  let clear = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) clear++;
  // a handful of soft edge pixels doesn't make a cut-out; ask for at least 1% of the image
  return clear > (w * h) / 100;
}

/** Resizes and encodes on a canvas that keeps the alpha channel. */
async function canvasWebp(file: Blob) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
  const canvas = new OffscreenCanvas(Math.round(bmp.width * scale), Math.round(bmp.height * scale));
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return canvas.convertToBlob({ type: "image/webp", quality: 0.82 });
}

export type Compressed = { file: File; transparent: boolean };

/**
 * WebP at most ~1600px on the long side, made in the browser before upload. Transparency is kept: if the library's
 * output lost the alpha channel of a see-through original, the canvas encoder (which keeps it) is used instead.
 * `transparent` says whether the result has real transparency, for the "no transparency" upload warning.
 */
export async function compressImage(file: File): Promise<Compressed> {
  const transparent = await hasTransparency(file).catch(() => false);
  let out: Blob = await imageCompression(file, { maxWidthOrHeight: MAX, fileType: "image/webp", initialQuality: 0.82, maxSizeMB: 1.5, useWebWorker: true });
  if (transparent && !(await hasTransparency(out).catch(() => false))) out = await canvasWebp(file);
  return { file: new File([out], file.name.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" }), transparent };
}
