/**
 * Endereço público fixo do site, para metadados, sitemap e robots (sem depender da requisição).
 * Usa NEXT_PUBLIC_SITE_URL; na Vercel, sem ela, usa o domínio de produção do projeto.
 */
export const publicSiteUrl = () => {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
};
