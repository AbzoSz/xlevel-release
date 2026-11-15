import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** @type {import("next").NextConfig} */
const nextConfig = {
  // self-contained server in .next/standalone: what Hostinger's Web Apps deploy (scripts/hostinger/)
  output: "standalone",
  cacheComponents: true,
  // Version skew: after a deploy, a tab still running the old build hard-reloads on its next navigation instead of
  // asking for JS chunks and server actions that no longer exist ("This page couldn't load"). Set per build.
  deploymentId: process.env.NEXT_DEPLOYMENT_ID || undefined,
  /*
   * Hostinger puts its CDN (hcdn) in front of the app, and it obeys the s-maxage Next.js sends with prerendered pages
   * (30 days). It kept serving pages from earlier deploys: pictures that had since been replaced (blank product
   * tiles), old backdrops, and JS chunks that no longer exist. Pages and their RSC payloads are cheap to serve from
   * Next's own cache, so the CDN is told not to keep them; browsers revalidate with the ETag (a 304 when unchanged).
   * Hashed files (/_next/static), optimised images and product photos keep their long immutable caching.
   */
  async headers() {
    return [
      {
        source: "/:path((?!_next/static|_next/image|media/|favicon\\.ico|.*\\.(?:png|jpe?g|webp|avif|gif|svg|ico|woff2?|txt|xml|webmanifest)$).*)",
        headers: [{ key: "Cache-Control", value: "private, no-cache, max-age=0, must-revalidate" }],
      },
    ];
  },
  partialPrefetching: true,
  // admin image uploads (one compressed WebP per request, well under this)
  experimental: { serverActions: { bodySizeLimit: "8mb" } },
  // the database and product photos are read from disk at runtime, so ship them with the server functions
  outputFileTracingIncludes: {
    "/*": ["db/xlevel.sqlite", "db/migrations/**/*"],
    "/media/product-images/*": ["storage/product-images/**/*"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
