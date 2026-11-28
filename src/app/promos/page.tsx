import type { Metadata } from "next";
import { Explorer } from "@/components/Explorer";
import { getCategories, getStores, searchProducts } from "@/lib/repo";
import { parseFilters } from "@/lib/filters";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Les meilleures promos",
  description: "Toutes les promotions vérifiées du moment : triez par réduction, prix, boutique ou catégorie.",
};

export default async function PromosPage({ searchParams }: PageProps<"/promos">) {
  const filters = parseFilters(await searchParams);
  filters.sort ??= "discount";
  const locked = { onlyDeals: true };
  const initial = searchProducts({ ...filters, ...locked });
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <p className="text-sm font-bold uppercase tracking-wider text-rose-brand">🔥 Bons plans</p>
        <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">Les meilleures promos</h1>
        <p className="mt-2 max-w-2xl text-brand-900/60">
          Chaque réduction est comparée au prix le plus bas que nous avons relevé sur les 30 jours précédant la baisse. Pas d&apos;historique suffisant = pas de badge promo.
        </p>
      </div>
      <Explorer
        initial={initial}
        initialFilters={filters}
        locked={locked}
        stores={getStores(true).map((s) => ({ id: s.id, name: s.name }))}
        categories={getCategories()}
        showQuery={false}
        basePath="/promos"
      />
    </div>
  );
}
