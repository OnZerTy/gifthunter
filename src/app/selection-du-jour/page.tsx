import type { Metadata } from "next";
import { getDailySelection } from "@/lib/repo";
import { ProductGrid } from "@/components/ProductRail";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "La sélection du jour", description: "Chaque jour, notre sélection des meilleures offres vérifiées." };

export default function DailyPage() {
  const items = getDailySelection();
  const date = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <p className="text-sm font-bold uppercase tracking-wider text-rose-brand">{date}</p>
      <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">☀️ La sélection du jour</h1>
      <p className="mb-8 mt-2 text-brand-900/60">12 offres choisies parmi les meilleures réductions vérifiées. Renouvelée chaque jour.</p>
      <ProductGrid items={items} />
    </div>
  );
}
