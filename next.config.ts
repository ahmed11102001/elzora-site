import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  experimental: {
    // The root layout lives under the top-level [lang] segment, so the 404 page for unknown URLs
    // is app/global-not-found.tsx (it cannot know the locale, so it is bilingual).
    globalNotFound: true,
  },
  // The destinations pages were replaced by the Explore Egypt journey.
  async redirects() {
    return [
      { source: "/:lang(en)/destinations/:path*", destination: "/:lang/explore", permanent: true },
      { source: "/:lang(de)/reiseziele/:path*", destination: "/:lang/entdecken", permanent: true },
    ];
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

export default nextConfig;
