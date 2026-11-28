import Image from "next/image";
import Link from "next/link";
import { SmartSearch } from "@/components/SmartSearch";
import { ProductRail, SectionHeader } from "@/components/ProductRail";
import { ProductCard } from "@/components/ProductCard";
import { getCategories, getCategoryCovers, getHomeSections, countCatalog, getMultiStoreProducts, getStores } from "@/lib/repo";

export const dynamic = "force-dynamic";

const FAQ: [string, string][] = [
  [
    "Comment GiftHunter trouve-t-il le meilleur prix ?",
    "Nous relevons chaque jour les prix des boutiques partenaires via leurs API officielles et leurs flux produits. Un même produit vendu dans plusieurs boutiques est reconnu grâce à son code EAN, puis toutes ses offres sont comparées sur une seule page.",
  ],
  [
    "Les frais de livraison sont-ils inclus ?",
    "Oui. Les offres sont classées selon le prix total : prix du produit + frais de port. Quand une boutique ne communique pas ses frais, l'offre est marquée « Livraison à vérifier ».",
  ],
  [
    "Comment savoir si une promo est vraie ?",
    "Une réduction n'est affichée que si le prix actuel est inférieur au prix le plus bas que nous avons relevé pendant les 30 jours précédant la baisse. Les prix barrés des marchands ne sont jamais utilisés.",
  ],
  [
    "Puis-je chercher avec un code EAN ?",
    "Oui : tapez ou collez le code à 13 chiffres inscrit sous le code-barres. Si le produit est dans notre catalogue, vous arrivez directement sur sa fiche. Vous pouvez aussi chercher par nom, marque, ou décrire la personne et votre budget.",
  ],
  [
    "Le service est-il gratuit ?",
    "Entièrement, et sans compte. Certains liens sont des liens d'affiliation : la boutique peut nous verser une commission si vous achetez, sans aucun surcoût pour vous. Cela ne change jamais le classement des offres.",
  ],
  [
    "Où sont enregistrés mes favoris et mes alertes ?",
    "Uniquement dans votre navigateur. Nous ne vous demandons ni e-mail ni inscription pour les utiliser.",
  ],
];

const PERKS: [string, string, string][] = [
  ["⚖️", "Toutes les boutiques côte à côte", "Un produit, toutes ses offres réunies sur une seule page."],
  ["🚚", "Prix livraison comprise", "Classement au prix total, frais de port inclus."],
  ["✅", "Promos vérifiées sur 30 jours", "Jamais de faux prix barré : on compare aux prix réellement relevés."],
  ["🎁", "Gratuit et sans compte", "Favoris, historique et alertes restent dans votre navigateur."],
];

export default function Home() {
  const s = getHomeSections();
  const stats = countCatalog();
  const cats = getCategories();
  const subs = cats.filter((c) => c.kind === "sub");
  const audiences = cats.filter((c) => c.kind === "audience" || c.kind === "style");
  const covers = getCategoryCovers();
  const compared = getMultiStoreProducts(10);
  const stores = getStores(true);

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />

      {/* Hero compact centré sur la recherche */}
      <section className="bg-hero relative text-white">
        <div className="mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 sm:pb-14 sm:pt-14">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-5xl">
              Comparez les prix de vos cadeaux <span className="text-gradient">dans {stats.stores} boutiques</span>
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm text-white/75 sm:text-base">
              Cherchez un produit, une marque ou un code EAN, ou décrivez simplement la personne et votre budget.
            </p>
            <div className="relative z-20 mx-auto mt-6 max-w-2xl">
              <SmartSearch large />
            </div>
            <p className="mt-5 text-xs text-white/60 sm:text-sm">
              {stats.products} produits suivis · {stats.deals} promos vérifiées · prix mis à jour chaque jour
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Atouts */}
        <section aria-label="Pourquoi GiftHunter" className="relative z-10 -mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PERKS.map(([icon, title, text]) => (
            <div key={title} className="flex items-start gap-3 rounded-2xl bg-white p-4 shadow-card ring-1 ring-brand-900/5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-xl" aria-hidden="true">{icon}</span>
              <div>
                <p className="text-sm font-bold">{title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-brand-900/60">{text}</p>
              </div>
            </div>
          ))}
        </section>

        {/* Promotions */}
        <section className="mt-10 rounded-3xl bg-white p-5 shadow-card ring-1 ring-brand-900/5 sm:p-7">
          <SectionHeader emoji="🔥" title="Les meilleures promos du moment" subtitle="Réductions calculées sur le prix le plus bas des 30 derniers jours." href="/promos" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {s.bestDeals.slice(0, 8).map((p, i) => (
              <ProductCard key={p.id} p={p} priority={i < 4} />
            ))}
          </div>
        </section>

        {/* Listes cadeaux */}
        <Link href="/listes" className="group mt-6 flex flex-col items-start gap-4 rounded-3xl bg-gradient-to-r from-rose-50 via-white to-brand-50 p-5 shadow-card ring-1 ring-rose-200 transition hover:ring-rose-brand sm:flex-row sm:items-center sm:p-6">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-3xl shadow-card" aria-hidden="true">💝</span>
          <div className="flex-1">
            <p className="text-lg font-black">Une idée pour ta copine vue ailleurs ?</p>
            <p className="text-sm text-brand-900/65">Colle le lien de l&apos;annonce : photo, prix et disponibilité s&apos;affichent, et tu la ranges dans ta liste « Pour ma copine ».</p>
          </div>
          <span className="rounded-full bg-gradient-to-r from-brand-600 to-rose-brand px-5 py-2.5 text-sm font-bold text-white shadow-lg transition group-hover:brightness-110">Mes listes cadeaux →</span>
        </Link>

        {/* Catégories */}
        <section className="py-10">
          <SectionHeader title="Parcourir par catégorie" subtitle="Tous les rayons, comparés boutique par boutique." href="/categories" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {subs.map((c) => (
              <Link key={c.id} href={`/categorie/${c.id}`} className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-brand-100 shadow-card ring-1 ring-brand-900/5">
                {covers[c.id] && (
                  <Image src={covers[c.id]} alt="" fill sizes="(max-width: 640px) 50vw, 20vw" className="object-cover transition duration-500 group-hover:scale-105" />
                )}
                <span className="absolute inset-0 bg-gradient-to-t from-brand-950/80 via-brand-950/20 to-transparent" />
                <span className="absolute inset-x-3 bottom-3 text-sm font-bold text-white sm:text-base">{c.name}</span>
              </Link>
            ))}
          </div>
          <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6">
            {audiences.map((c) => (
              <Link key={c.id} href={`/categorie/${c.id}`} className="shrink-0 rounded-full bg-white px-4 py-2 text-sm font-semibold shadow-card ring-1 ring-brand-900/5 transition hover:ring-brand-300">
                {c.emoji} {c.name.replace("Cadeaux pour ", "Pour ").replace("Cadeaux ", "")}
              </Link>
            ))}
          </div>
        </section>

        <ProductRail items={compared} emoji="⚖️" title="Les produits les plus comparés" subtitle="Disponibles dans plusieurs boutiques : l'écart de prix peut être important." href="/comparateur" />
        <ProductRail items={s.under20} emoji="🎀" title="Cadeaux à moins de 20 €" subtitle="Parfait pour le Secret Santa et les collègues." href="/recherche?max=20&sort=discount" />

        {/* Comment on classe les offres */}
        <section className="my-10 rounded-3xl bg-gradient-to-br from-brand-950 via-brand-800 to-fuchsia-700 p-6 text-white sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-200">Transparence</p>
          <h2 className="mt-2 text-2xl font-black sm:text-3xl">Comment on classe les offres</h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["En stock d'abord", "Une offre indisponible passe toujours après celles que vous pouvez commander."],
              ["Puis le prix total", "Prix du produit + frais de port : c'est ce que vous payez vraiment."],
              ["Le délai en repère", "Le délai de livraison estimé est affiché, et l'offre la plus rapide est signalée."],
              ["Aucun classement payant", "Une boutique ne peut pas payer pour remonter. Les commissions n'influencent pas l'ordre."],
            ].map(([t, d], i) => (
              <li key={t} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm font-black text-brand-900">{i + 1}</span>
                <p className="mt-3 font-bold">{t}</p>
                <p className="mt-1 text-sm text-white/75">{d}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-24 py-6">
          <SectionHeader title="Questions fréquentes" />
          <div className="grid gap-3 lg:grid-cols-2">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group rounded-2xl bg-white p-4 shadow-card ring-1 ring-brand-900/5 open:ring-brand-300">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {q}
                  <span className="shrink-0 text-xl text-brand-500 transition group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-brand-900/70">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Boutiques */}
        <section className="py-10">
          <SectionHeader emoji="🛍️" title={`${stores.length} boutiques comparées`} subtitle="Données issues des API officielles et des flux d'affiliation des marchands." />
          <div className="flex flex-wrap gap-2">
            {stores.map((st) => (
              <Link key={st.id} href={`/promos?store=${st.id}`} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold shadow-card ring-1 ring-brand-900/5 transition hover:ring-brand-300">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: st.color }} />
                {st.name}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
