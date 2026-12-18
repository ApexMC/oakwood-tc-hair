import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page here shows live, password-protected data, so the app renders on
  // each request instead of using Cache Components / partial prefetching.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
