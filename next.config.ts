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
  images: {
    unoptimized: true,
  },
  experimental: {
    reactDebugChannel: false,
  },
};

export default nextConfig;
