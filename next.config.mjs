import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** @type {import("next").NextConfig} */
const nextConfig = {
  // self-contained server in .next/standalone: what Hostinger's Web Apps deploy (scripts/hostinger/)
  output: "standalone",
  cacheComponents: true,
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
