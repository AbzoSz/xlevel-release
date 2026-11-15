import { readFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.STORAGE_PATH ?? "storage/product-images");
// Vercel demo: uploads made since the last cold start live in /tmp, checked before the bundled files
const ROOTS = process.env.VERCEL ? ["/tmp/product-images", ROOT] : [ROOT];
const TYPES: Record<string, string> = { ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".avif": "image/avif" };

/** Product photos from storage/product-images. File names never change once written, so they cache for a year. */
export async function GET(_req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await ctx.params;
  const type = TYPES[path.extname(parts.at(-1) ?? "").toLowerCase()];
  if (!type) return new Response(null, { status: 404 });
  for (const root of ROOTS) {
    const file = path.resolve(root, ...parts);
    if (!file.startsWith(root + path.sep)) return new Response(null, { status: 404 });
    try {
      const body = await readFile(file);
      return new Response(body, { headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" } });
    } catch {}
  }
  return new Response(null, { status: 404 });
}
