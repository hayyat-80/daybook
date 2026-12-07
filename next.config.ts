import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: path.join(__dirname),
  async redirects() {
    return [
      { source: "/career/german", destination: "/german", permanent: true },
      { source: "/career/german/:path*", destination: "/german/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
