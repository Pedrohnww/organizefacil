import "server-only";
import { headers } from "next/headers";

/** URL pública do site: a variável de ambiente ou o host da requisição. */
export const siteUrl = async () => {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
};
