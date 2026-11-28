import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Modèle de rendu classique : pages dynamiques côté serveur, données lues en base SQLite.
  images: {
    // Les images produits proviennent des CDN des marchands (flux d'affiliation / API).
    remotePatterns: [{ protocol: "https", hostname: "**" }],
    // Les images sont chargées directement depuis les CDN par le navigateur : le serveur ne sert pas
    // de relais vers n'importe quel site (et certains CDN refusent les serveurs d'hébergement, ex. Wikimedia).
    unoptimized: true,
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
