import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { createHash } from "node:crypto";
import dns from "node:dns";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import https from "node:https";
import net from "node:net";
import path from "node:path";
import sharp from "sharp";
import { db, schema } from "@/db";

const I = schema.productImages;
// Vercel demo: the deployment is read-only, so new uploads go to /tmp (the media route falls back to the bundled files)
export const STORAGE = process.env.VERCEL ? "/tmp/product-images" : path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.STORAGE_PATH ?? "storage/product-images");
const MAX_BYTES = 10 * 1024 * 1024;
const TIMEOUT_MS = 15_000;

/* ---------- processing ---------- */

/** WebP, at most 1600px on the long side, alpha kept (the same result the browser's compressor gives). */
export async function toWebp(input: Buffer) {
  const img = sharp(input, { failOn: "error" }).rotate();
  const meta = await img.metadata();
  if (!meta.width || !meta.height) throw new Error("not an image");
  const out = await img.resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 82, alphaQuality: 90 }).toBuffer();
  return { buffer: out, transparent: await isTransparent(out) };
}

/** Real transparency: an alpha channel that isn't fully opaque. */
export async function isTransparent(buffer: Buffer) {
  const meta = await sharp(buffer).metadata();
  if (!meta.hasAlpha) return false;
  return !(await sharp(buffer).stats()).isOpaque;
}

/**
 * Stores one image for a product. Files are named by their SHA-256, so an image already stored (for any product)
 * is reused instead of written again; the same image twice on one product is skipped.
 */
export async function storeImage(productId: string, buffer: Buffer, alt: { en: string; ar: string }) {
  const sha = createHash("sha256").update(buffer).digest("hex");
  if (db.select({ id: I.id }).from(I).where(and(eq(I.productId, productId), eq(I.sha256, sha))).get()) return { added: false, reused: true };
  const existing = db.select({ storagePath: I.storagePath }).from(I).where(eq(I.sha256, sha)).get();
  const rel = existing?.storagePath ?? `h/${sha.slice(0, 2)}/${sha}.webp`;
  if (!existing) {
    await mkdir(path.join(STORAGE, path.dirname(rel)), { recursive: true });
    await writeFile(path.join(STORAGE, rel), buffer);
  }
  const counts = db.select({ n: sql<number>`count(*)`, max: sql<number>`coalesce(max(sort_order), -1)` }).from(I).where(eq(I.productId, productId)).get()!;
  db.insert(I)
    .values({ productId, storagePath: rel, sha256: sha, altEn: alt.en, altAr: alt.ar, sortOrder: counts.max + 1, isPrimary: counts.n === 0 })
    .run();
  return { added: true, reused: !!existing };
}

/** Deletes a stored file only when no product_images row uses it any more. */
export async function removeFileIfUnused(storagePath: string) {
  const used = db.select({ id: I.id }).from(I).where(eq(I.storagePath, storagePath)).get();
  if (!used) await unlink(path.join(STORAGE, storagePath)).catch(() => {});
}

/* ---------- product backdrops (/admin/appearance) ---------- */

/** Stores a backdrop under backdrops/<sha>.webp (an identical upload reuses the file) and returns its path. */
export async function storeBackdrop(buffer: Buffer) {
  const sha = createHash("sha256").update(buffer).digest("hex");
  const rel = `backdrops/${sha}.webp`;
  await mkdir(path.join(STORAGE, "backdrops"), { recursive: true });
  await writeFile(path.join(STORAGE, rel), buffer);
  return rel;
}

/** Deletes a backdrop file unless a theme still uses it (the same picture can be both). */
export async function removeBackdropIfUnused(storagePath: string, stillUsed: (string | null)[]) {
  if (!storagePath.startsWith("backdrops/") || stillUsed.includes(storagePath)) return;
  await unlink(path.join(STORAGE, storagePath)).catch(() => {});
}

/** The first product photo URL (/media/product-images/…) that is a real cut-out, for the backdrop preview. */
export async function firstTransparent(urls: string[]) {
  const roots = [STORAGE, path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.STORAGE_PATH ?? "storage/product-images")];
  for (const url of urls) {
    const rel = url.replace(/^\/media\/product-images\//, "");
    if (rel === url) continue;
    for (const root of roots) {
      const buffer = await readFile(path.join(root, rel)).catch(() => null);
      if (!buffer) continue;
      if (await isTransparent(buffer).catch(() => false)) return url;
      break;
    }
  }
  return null;
}

/* ---------- downloading (SSRF-safe) ---------- */

/** Loopback, private, link-local, carrier-grade NAT, multicast and other addresses a public image can't live on. */
export function isPrivateAddress(ip: string) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19));
  }
  const v6 = ip.toLowerCase();
  if (v6.startsWith("::ffff:")) return isPrivateAddress(v6.slice(7));
  return v6 === "::" || v6 === "::1" || v6.startsWith("fc") || v6.startsWith("fd") || v6.startsWith("fe8") || v6.startsWith("fe9") || v6.startsWith("fea") || v6.startsWith("feb") || v6.startsWith("ff");
}

/** The DNS lookup the connection itself uses, so the address checked is the address connected to (no rebinding). */
const safeLookup: net.LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "", 4);
    const list = addresses as dns.LookupAddress[];
    const bad = list.find((a) => isPrivateAddress(a.address));
    if (!list.length || bad) return callback(Object.assign(new Error("blocked address"), { code: "EBLOCKED" }), "", 4);
    if ((options as dns.LookupOptions).all) return (callback as unknown as (e: null, a: dns.LookupAddress[]) => void)(null, list);
    callback(null, list[0].address, list[0].family);
  });
};

function get(url: URL, redirects: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    if (url.protocol !== "https:") return reject(new Error("only https URLs are allowed"));
    if (url.hostname === "localhost" || url.hostname.endsWith(".localhost") || isPrivateAddress(url.hostname.replace(/^\[|\]$/g, ""))) return reject(new Error("private or local address"));
    const req = https.get(url, { lookup: safeLookup, timeout: TIMEOUT_MS, headers: { "User-Agent": "XLevel-Importer/1.0", Accept: "image/*" } }, (res) => {
      const status = res.statusCode ?? 0;
      if (status >= 300 && status < 400 && res.headers.location) {
        res.resume();
        if (redirects <= 0) return reject(new Error("too many redirects"));
        return get(new URL(res.headers.location, url), redirects - 1).then(resolve, reject);
      }
      if (status !== 200) {
        res.resume();
        return reject(new Error(`HTTP ${status}`));
      }
      const type = String(res.headers["content-type"] ?? "").split(";")[0].trim();
      if (!/^image\/(png|jpeg|webp|avif|gif)$/.test(type)) {
        res.resume();
        return reject(new Error(`not an image (${type || "no content type"})`));
      }
      if (Number(res.headers["content-length"] ?? 0) > MAX_BYTES) {
        res.destroy();
        return reject(new Error("larger than 10 MB"));
      }
      const chunks: Buffer[] = [];
      let size = 0;
      res.on("data", (c: Buffer) => {
        size += c.length;
        if (size > MAX_BYTES) {
          res.destroy();
          reject(new Error("larger than 10 MB"));
        } else chunks.push(c);
      });
      res.on("end", () => resolve(Buffer.concat(chunks)));
      res.on("error", reject);
    });
    req.on("timeout", () => req.destroy(new Error("timed out")));
    req.on("error", (e: NodeJS.ErrnoException) => reject(e.code === "EBLOCKED" ? new Error("private or local address") : e));
  });
}

/** Downloads an image over https from a public address: image types only, 10 MB at most, 15 s timeout. */
export async function downloadImage(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("not a valid URL");
  }
  return get(url, 3);
}
