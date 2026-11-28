import type { Metadata } from "next";
import { Explorer } from "@/components/Explorer";
import { redirect } from "next/navigation";
import { findProductIdByGtin, getCategories, getStores, searchProducts } from "@/lib/repo";
import { parseFilters } from "@/lib/filters";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: PageProps<"/recherche">): Promise<Metadata> {
  const q = (await searchParams).q;
  return { title: q ? `« ${q} » – idées cadeaux` : "Recherche de cadeaux", robots: { index: false } };
}

export default async function SearchPage({ searchParams }: PageProps<"/recherche">) {
  const filters = parseFilters(await searchParams);
  // Un code EAN à 13 chiffres mène directement à la fiche du produit.
  const code = filters.q?.replace(/\s+/g, "");
  if (code && /^\d{13}$/.test(code)) {
    const id = findProductIdByGtin(code);
    if (id) redirect(`/produit/${id}`);
  }
  const initial = searchProducts(filters);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="mb-1 text-3xl font-black tracking-tight">Trouver le cadeau idéal</h1>
      <p className="mb-6 text-brand-900/60">Décrivez la personne, l&apos;occasion et votre budget, en toutes lettres.</p>
      <Explorer
        initial={initial}
        initialFilters={filters}
        stores={getStores(true).map((s) => ({ id: s.id, name: s.name }))}
        categories={getCategories()}
        basePath="/recherche"
      />
    </div>
  );
}
