import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@channel92/shared",
    "@channel92/db",
    "@channel92/ai",
    "@channel92/api-client",
    "@channel92/ui-tokens",
  ],
};

export default nextConfig;
