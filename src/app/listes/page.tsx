import type { Metadata } from "next";
import { GiftLists } from "@/components/GiftLists";

export const metadata: Metadata = {
  title: "Mes listes cadeaux",
  description: "Collez le lien d'un produit de n'importe quelle boutique pour voir l'annonce, le prix et la disponibilité, puis rangez vos idées dans des listes (pour ma copine, pour maman…).",
  robots: { index: false },
};

export default async function ListsPage({ searchParams }: PageProps<"/listes">) {
  const url = (await searchParams).url;
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-black tracking-tight">Mes listes cadeaux</h1>
      <p className="mt-1 text-brand-900/60">
        Collez le lien d&apos;un produit vu sur n&apos;importe quelle boutique : on affiche l&apos;annonce, le prix et la disponibilité, et vous la rangez dans une liste.
      </p>
      <GiftLists initialUrl={typeof url === "string" ? url : undefined} />
    </div>
  );
}
