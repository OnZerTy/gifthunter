import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Explorer } from "@/components/Explorer";
import { getCategories, getCategory, getStores, searchProducts } from "@/lib/repo";
import { parseFilters } from "@/lib/filters";
import type { SearchFilters } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/categorie/[slug]">): Promise<Metadata> {
  const c = getCategory((await params).slug);
  if (!c) return {};
  return { title: c.name, description: `${c.name} : les meilleures idées et promotions vérifiées, comparées entre boutiques.`, alternates: { canonical: `/categorie/${c.id}` } };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/categorie/[slug]">) {
  const { slug } = await params;
  const cat = getCategory(slug);
  if (!cat || !cat.enabled) notFound();
  const lockKey = cat.kind === "sub" ? "sub" : cat.kind;
  const locked: Partial<SearchFilters> = { [lockKey]: cat.id };
  const filters = parseFilters(await searchParams);
  const initial = searchProducts({ ...filters, ...locked });
  const subs = getCategories().filter((c) => c.kind === "sub");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav className="mb-4 text-sm text-brand-900/50" aria-label="Fil d'Ariane">
        <Link href="/" className="hover:text-brand-700">Accueil</Link> / <Link href="/categories" className="hover:text-brand-700">Catégories</Link> / <span className="text-ink">{cat.name}</span>
      </nav>
      <div className="mb-6 flex items-center gap-4">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-4xl shadow-card">{cat.emoji}</span>
        <div>
          <h1 className="text-3xl font-black tracking-tight">{cat.name}</h1>
          <p className="text-brand-900/60">{initial.total} idées, triées par meilleure offre.</p>
        </div>
      </div>
      {cat.kind !== "sub" && (
        <div className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4">
          {subs.map((s) => (
            <Link key={s.id} href={`/categorie/${cat.id}?sub=${s.id}`} className="shrink-0 rounded-full bg-white px-3.5 py-2 text-sm font-medium shadow-card ring-1 ring-brand-900/5 hover:ring-brand-300">
              {s.emoji} {s.name}
            </Link>
          ))}
        </div>
      )}
      <Explorer
        key={cat.id + JSON.stringify(filters)}
        initial={initial}
        initialFilters={filters}
        locked={locked}
        stores={getStores(true).map((s) => ({ id: s.id, name: s.name }))}
        categories={getCategories()}
        showQuery={false}
        basePath={`/categorie/${cat.id}`}
      />
    </div>
  );
}
