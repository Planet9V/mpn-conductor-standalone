import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: [
    "**.run.app",
    "*.run.app",
    "**.google.com",
    "**.googleusercontent.com",
    "localhost",
    "127.0.0.1",
  ],
  serverExternalPackages: ["mpg123-decoder", "@breezystack/lamejs"],
  images: {
    unoptimized: true,
  },
  experimental: {
    reactDebugChannel: false,
    preloadEntriesOnStart: false,
    turbopackSourceMaps: false,
    turbopackInputSourceMaps: false,
    turbopackFileSystemCacheForDev: false,
    optimizePackageImports: ["lucide-react"],
  },
};

export default nextConfig;
