import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hosted on Vercel with a server (docs/adr/0002-move-to-vercel.md).
  // No static export. Pages without changing data still prerender as static.
  // Cache Components / Partial Prefetching stay off: see ADR-0001 and ADR-0002.
  // Image optimization stays off (ADR-0002).
  images: { unoptimized: true },
  // The old /skip page is /details now. A config redirect is answered before
  // any page is rendered (it is not middleware and not a Route Handler, and it
  // does not touch the static prerender of /details). Temporary (307), so a
  // browser does not cache it for ever. A #hash in the old link is kept by the browser.
  async redirects() {
    return [{ source: "/skip", destination: "/details", permanent: false }];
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
