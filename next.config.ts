import type { NextConfig } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
// GitHub Pages needs static export + basePath; Vercel runs normal Next.js.
const isGithubPages = Boolean(basePath);

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  ...(isGithubPages
    ? {
        output: "export" as const,
        assetPrefix: `${basePath}/`,
      }
    : {}),
  basePath: basePath || undefined,
  trailingSlash: true,
  images: { unoptimized: true },
  devIndicators: false,
};

export default nextConfig;
