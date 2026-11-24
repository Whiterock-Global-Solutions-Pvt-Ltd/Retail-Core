import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // Daily Reports moved into Sales Management, and daily summaries were replaced by daily reports.
  // Old links and bookmarks keep working.
  async redirects() {
    return [
      { source: "/daily-reports", destination: "/sales/daily-reports", permanent: true },
      { source: "/daily-reports/:path*", destination: "/sales/daily-reports/:path*", permanent: true },
      { source: "/sales/new", destination: "/sales/daily-reports/new", permanent: true },
    ];
  },
  partialPrefetching: true,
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
