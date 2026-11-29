import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  // Habilita instrumentation.ts para inicializar o scheduler de lembretes
  experimental: {
    instrumentationHook: true,
  },
};

export default nextConfig;
