import type { Metadata } from "next";
import Link from "next/link";
import { getCategories } from "@/lib/repo";
import type { Category } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Catégories de cadeaux", description: "Toutes les catégories de cadeaux : par personne, par occasion, par style et par univers." };

export default function CategoriesPage() {
  const cats = getCategories();
  const groups: [string, Category[]][] = [
    ["Pour qui ?", cats.filter((c) => c.kind === "audience")],
    ["Quelle occasion ?", cats.filter((c) => c.kind === "occasion")],
    ["Quel style ?", cats.filter((c) => c.kind === "style")],
    ["Par univers", cats.filter((c) => c.kind === "sub")],
  ];
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Catégories</h1>
      <p className="mt-2 text-brand-900/60">Explorez les idées cadeaux par personne, occasion, style ou univers.</p>
      {groups.map(([title, list]) => (
        <section key={title} className="mt-10">
          <h2 className="mb-4 text-xl font-bold">{title}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {list.map((c) => (
              <Link key={c.id} href={`/categorie/${c.id}`} className="group flex items-center gap-4 rounded-2xl bg-white p-4 shadow-card ring-1 ring-brand-900/5 transition hover:-translate-y-0.5 hover:shadow-card-hover hover:ring-brand-300">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-2xl transition group-hover:scale-110">{c.emoji}</span>
                <span className="text-sm font-semibold leading-tight">{c.name}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
