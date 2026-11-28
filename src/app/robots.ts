import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/go/", "/api/", "/recherche", "/coups-de-coeur", "/historique", "/alertes"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
