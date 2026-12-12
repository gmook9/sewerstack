import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  devIndicators: false,
  agentRules: false,
  // Page re-renders daily on the server and reads the template folder
  outputFileTracingIncludes: {
    "/": ["../packages/create-sewer/package.json", "../packages/create-sewer/template/**/*"],
  },
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
