import type { MetadataRoute } from "next";
import { publicSiteUrl } from "@/lib/public-site-url";

const site = publicSiteUrl();

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/depoimentos", "/teste", "/login", "/termos", "/privacidade"].map((path) => ({
    url: `${site}${path}`,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.5,
  }));
}
