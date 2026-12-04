import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hosted on Vercel with a server (docs/adr/0002-move-to-vercel.md).
  // No static export. Pages without changing data still prerender as static.
  // Cache Components / Partial Prefetching stay off: see ADR-0001 and ADR-0002.
  // Image optimization stays off (ADR-0002).
  images: { unoptimized: true },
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
