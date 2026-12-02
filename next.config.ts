import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Links antigos e e-mails apontam para /assinar.
  redirects: async () => [{ source: "/assinar", destination: "/app/assinatura", permanent: false }],
  experimental: {
    // Comprovantes de até 4 MB (a Vercel limita o corpo da requisição a 4,5 MB).
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  partialPrefetching: true,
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
