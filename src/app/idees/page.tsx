import type { Metadata } from "next";
import Link from "next/link";
import { getCategories, listProducts } from "@/lib/repo";
import { ProductRail } from "@/components/ProductRail";
import { SmartSearch } from "@/components/SmartSearch";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Idées cadeaux", description: "Des idées de cadeaux pour chaque personne et chaque occasion, au meilleur prix." };

export default function IdeasPage() {
  const cats = getCategories();
  const audiences = cats.filter((c) => c.kind === "audience");
  const featuredGroups = ["femme", "homme", "enfants", "ados", "couples", "collegues"]
    .map((id) => cats.find((c) => c.id === id))
    .filter((c) => !!c);
  return (
    <div>
      <section className="bg-hero text-white">
        <div className="mx-auto max-w-4xl px-4 py-14 text-center sm:px-6">
          <h1 className="text-3xl font-black tracking-tight sm:text-5xl">Des idées pour tout le monde</h1>
          <p className="mt-3 text-white/75">Pour qui cherchez-vous ? Décrivez la personne, on trouve.</p>
          <div className="mx-auto mt-8 max-w-2xl"><SmartSearch large /></div>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="-mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {audiences.map((c) => (
            <Link key={c.id} href={`/categorie/${c.id}`} className="flex flex-col items-center gap-2 rounded-2xl bg-white p-4 text-center shadow-card ring-1 ring-brand-900/5 transition hover:-translate-y-1 hover:shadow-card-hover">
              <span className="text-3xl">{c.emoji}</span>
              <span className="text-xs font-semibold">{c.name.replace("Cadeaux pour ", "")}</span>
            </Link>
          ))}
        </div>
        {featuredGroups.map((c) => (
          <ProductRail key={c.id} items={listProducts({ audience: c.id, pageSize: 10 })} emoji={c.emoji} title={c.name} href={`/categorie/${c.id}`} />
        ))}
        <ProductRail items={listProducts({ style: "originaux", pageSize: 10 })} emoji="✨" title="Cadeaux originaux" href="/categorie/originaux" />
        <ProductRail items={listProducts({ style: "personnalises", pageSize: 10 })} emoji="✍️" title="Cadeaux personnalisés" href="/categorie/personnalises" />
      </div>
    </div>
  );
}
