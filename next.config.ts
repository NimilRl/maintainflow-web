/**
 * @file next.config.ts
 * @description Next.js configuration with API proxy rewrites for local development
 * to route `/api/backend/:path*` directly to backend `/api/:path*`, avoiding browser CORS issues.
 */
import type { NextConfig } from "next";

const BACKEND_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://eliteserver.tail46b86c.ts.net:8443";

const nextConfig: NextConfig = {
  experimental: {
    // Rewrites buffer proxied request bodies (default 10MB, silently truncated). Attachments go up to 50MB
    // plus multipart overhead. Option name per node_modules/next/dist/docs (proxyClientMaxBodySize).
    proxyClientMaxBodySize: "55mb",
  },
  async rewrites() {
    return [
      {
        source: "/api/backend/:path*",
        destination: `${BACKEND_BASE_URL}/api/:path*`,
      },
      {
        // Local storage driver returns relative download URLs like /uploads/<file>, served by the API host
        source: "/uploads/:path*",
        destination: `${BACKEND_BASE_URL}/uploads/:path*`,
      },
    ];
  },
};

export default nextConfig;
