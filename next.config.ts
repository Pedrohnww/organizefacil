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
  // Fontes das artes do Instagram, lidas do disco na hora de gerar a imagem.
  outputFileTracingIncludes: { "/api/instagram/arte": ["./src/lib/instagram/fontes/*.ttf"] },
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
