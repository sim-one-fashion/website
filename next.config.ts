import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: { SITE_ORIGIN: process.env.SITE_ORIGIN ?? "" },
  webpack(config) {
    config.module.rules.push({
      test: /\.html$/,
      resourceQuery: /raw/,
      type: "asset/source",
    });
    return config;
  },
};

export default nextConfig;
