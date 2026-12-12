import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
