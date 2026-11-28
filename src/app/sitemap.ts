import type { MetadataRoute } from "next";
import { getCategories, listProducts } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const statics = ["", "/promos", "/idees", "/categories", "/comparateur", "/codes-promo", "/selection-du-jour"].map((p) => ({ url: `${base}${p}`, changeFrequency: "daily" as const, priority: p === "" ? 1 : 0.8 }));
  const cats = getCategories().map((c) => ({ url: `${base}/categorie/${c.id}`, changeFrequency: "daily" as const, priority: 0.7 }));
  // Les fiches de démonstration sont exclues du sitemap.
  const products = listProducts({ pageSize: 60 }).filter((p) => !p.isDemo).map((p) => ({ url: `${base}/produit/${p.id}`, changeFrequency: "daily" as const, priority: 0.6 }));
  return [...statics, ...cats, ...products];
}
