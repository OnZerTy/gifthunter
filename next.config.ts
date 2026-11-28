import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Modèle de rendu classique : pages dynamiques côté serveur, données lues en base SQLite.
  images: {
    // Les images produits proviennent des CDN des marchands (flux d'affiliation / API).
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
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
