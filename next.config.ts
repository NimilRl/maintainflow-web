/**
 * @file next.config.ts
 * @description Next.js configuration with API proxy rewrites for local development
 * to route `/api/backend/:path*` directly to backend `/api/:path*`, avoiding browser CORS issues.
 */
import type { NextConfig } from "next";

const BACKEND_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://eliteserver.tail46b86c.ts.net:8443";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "eliteserver.tail46b86c.ts.net",
    "eliteserver.tail46b86c.ts.net:4000",
  ],
  async rewrites() {
    return [
      {
        source: "/cmms/:path*",
        destination: "http://127.0.0.1:9000/cmms/:path*",
      },
      {
        source: "/api/backend/:path*",
        destination: `${BACKEND_BASE_URL}/api/:path*`,
      },
      {
        source: "/api/:path*",
        destination: `${BACKEND_BASE_URL}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
