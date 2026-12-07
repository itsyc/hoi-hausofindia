import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/.well-known/mcp/server-card.json",
          destination: "/api/mcp/server-card",
        },
      ],
    };
  },
};

export default nextConfig;
