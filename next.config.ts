import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Large data files read from disk at runtime (lib/fichier-donnees.ts):
  // file tracing cannot see them, so they are added to the standalone
  // output by hand.
  outputFileTracingIncludes: {
    "/**": ["./lib/data/scrutins.json", "./lib/data/amendements.json"],
  },
};

export default nextConfig;
