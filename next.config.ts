import type { NextConfig } from "next";

const config: NextConfig = {
  experimental: { turbopackPluginRuntimeStrategy: "workerThreads" },
};
export default config;
