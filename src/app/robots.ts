import type { MetadataRoute } from "next";
import { publicSiteUrl } from "@/lib/public-site-url";

const site = publicSiteUrl();

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/app/", "/api/", "/auth/"] },
    sitemap: `${site}/sitemap.xml`,
  };
}
