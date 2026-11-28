import type { Metadata } from "next";
import { FavoritesList } from "@/components/LocalLists";

export const metadata: Metadata = { title: "Mes coups de cœur", robots: { index: false } };

export default function FavoritesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-black tracking-tight">💜 Mes coups de cœur</h1>
      <p className="mb-8 mt-2 text-brand-900/60">Votre liste de favoris, enregistrée sur cet appareil. Les prix sont mis à jour à chaque visite.</p>
      <FavoritesList />
    </div>
  );
}
