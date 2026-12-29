import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Dopóki INDEXING nie jest ustawione na "on", wyszukiwarki nie pokażą strony. Na dev nie ustawiaj tego nigdy.
  headers: async () =>
    process.env.INDEXING === "on"
      ? []
      : [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }],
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
