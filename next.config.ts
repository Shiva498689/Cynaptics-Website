import type { NextConfig } from "next";

const config: NextConfig = {
  outputFileTracingRoot: import.meta.dirname,
  turbopack: { root: import.meta.dirname },
  redirects: async () => [{ source: "/roadmaps", destination: "/roadmap", permanent: true }],
  images: { formats: ["image/avif", "image/webp"] },
};

export default config;
