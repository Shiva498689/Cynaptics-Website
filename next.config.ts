import type { NextConfig } from "next";

const config: NextConfig = {
  outputFileTracingRoot: import.meta.dirname,
  turbopack: { root: import.meta.dirname },
  redirects: async () => [{ source: "/roadmaps", destination: "/roadmap", permanent: true }],
  // Photos are served at 90, above the usual 75, so that faces and screenshots stay sharp.
  images: { qualities: [75, 90], formats: ["image/avif", "image/webp"] },
};

export default config;
