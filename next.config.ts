import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: [
      "stripe",
      "@notionhq/client",
    ],
  },
  images: {
    remotePatterns: [],
  },
};

export default nextConfig;
