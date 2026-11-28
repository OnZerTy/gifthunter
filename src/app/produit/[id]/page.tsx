import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategory, getProduct, getSimilar, recordView } from "@/lib/repo";
import { ProductVisual } from "@/components/ProductVisual";
import { DiscountBadge } from "@/components/ProductCard";
import { Comparator } from "@/components/Comparator";
import { PriceChart } from "@/components/PriceChart";
import { ProductRail } from "@/components/ProductRail";
import { ProductActions, ViewTracker } from "@/components/ProductActions";
import { formatDate, formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/produit/[id]">): Promise<Metadata> {
  const p = getProduct((await params).id);
  if (!p) return {};
  return {
    title: p.title,
    description: `${p.title} dès ${formatPrice(p.bestPrice)} chez ${p.bestStoreName}. Comparez ${p.offersCount} offre(s) et l'historique des prix.`,
    alternates: { canonical: `/produit/${p.id}` },
    // Les fiches de démonstration ne doivent pas être indexées.
    robots: p.isDemo ? { index: false, follow: true } : undefined,
    openGraph: p.image ? { images: [p.image] } : undefined,
  };
}

export default async function ProductPage({ params }: PageProps<"/produit/[id]">) {
  const { id } = await params;
  const p = getProduct(id);
  if (!p) notFound();
  recordView(p.id);
  const sub = getCategory(p.sub);
  const best = p.offers.find((o) => o.inStock) ?? p.offers[0];
  const similar = getSimilar(p);
  const lowest = p.history.length ? Math.min(...p.history.map((h) => h.price)) : p.bestPrice;

  const jsonLd = !p.isDemo && {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    image: p.image ?? undefined,
    gtin13: p.gtin ?? undefined,
    brand: p.brand ? { "@type": "Brand", name: p.brand } : undefined,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "EUR",
      lowPrice: Math.min(...p.offers.map((o) => o.price)),
      highPrice: Math.max(...p.offers.map((o) => o.price)),
      offerCount: p.offers.length,
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <ViewTracker id={p.id} />
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      <nav className="mb-5 text-sm text-brand-900/50" aria-label="Fil d'Ariane">
        <Link href="/" className="hover:text-brand-700">Accueil</Link>
        {sub && (
          <>
            {" / "}
            <Link href={`/categorie/${sub.id}`} className="hover:text-brand-700">{sub.name}</Link>
          </>
        )}
        {" / "}
        <span className="text-ink">{p.title}</span>
      </nav>

      {/* En-tête : photo + meilleur prix */}
      <div className="grid gap-6 md:grid-cols-[minmax(0,340px)_1fr] lg:gap-8">
        <div className="relative aspect-square overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-brand-900/5">
          <ProductVisual image={p.image} emoji={p.emoji} sub={p.sub} title={p.title} size="lg" priority />
          <DiscountBadge pct={p.discountPct} className="absolute left-4 top-4 px-3 py-1 text-sm" />
          {p.isDemo && <span className="absolute bottom-3 right-3 rounded-lg bg-ink/75 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">Produit de démonstration</span>}
        </div>

        <div>
          <p className="text-sm font-semibold text-brand-600">{p.brand}</p>
          <h1 className="mt-1 text-2xl font-black leading-tight tracking-tight sm:text-3xl">{p.title}</h1>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-brand-900/60">
            <span>
              <strong className="text-ink">{p.offers.length}</strong> offre{p.offers.length > 1 ? "s" : ""} comparée{p.offers.length > 1 ? "s" : ""}
            </span>
            {!p.isDemo && p.gtin && (
              <span>
                EAN : <span className="font-mono text-ink">{p.gtin}</span>
              </span>
            )}
          </p>

          <div className="mt-4 rounded-3xl bg-white p-5 shadow-card ring-1 ring-brand-900/5 sm:p-6">
            <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
              <span className={`text-4xl font-black tracking-tight ${p.discountPct > 0 ? "text-rose-brand" : ""}`}>{formatPrice(p.bestPrice)}</span>
              {p.refPrice && p.discountPct > 0 && (
                <span className="pb-1 text-lg text-brand-900/45 line-through">{formatPrice(p.refPrice)}</span>
              )}
              {p.discountPct > 0 && <span className="pb-1.5 text-sm font-bold text-rose-brand">Économie de {formatPrice((p.refPrice ?? 0) - p.bestPrice)}</span>}
            </div>
            <p className="mt-1 text-sm text-brand-900/60">
              chez <strong className="text-ink">{p.bestStoreName}</strong>
              {best && (!best.shippingKnown ? " · livraison à vérifier" : best.shipping === 0 ? " · livraison offerte" : ` · + ${formatPrice(best.shipping)} de livraison`)}
            </p>
            {p.discountPct > 0 && best && (
              <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                ✓ Réduction vérifiée : le prix le plus bas relevé chez {best.storeName} pendant les 30 jours précédant la baisse du {formatDate(best.priceSince)} était de {formatPrice(p.refPrice!)}.
              </p>
            )}
            {best && (
              <a href={`/go/${best.id}`} target="_blank" rel="nofollow sponsored noopener" className="mt-5 flex h-13 w-full items-center justify-center rounded-full bg-gradient-to-r from-brand-600 to-rose-brand py-3.5 text-base font-bold text-white shadow-lg shadow-brand-600/25 transition hover:brightness-110 active:scale-[0.99]">
                Voir l&apos;offre chez {best.storeName}
              </a>
            )}
            {p.isDemo && <p className="mt-2 text-center text-xs text-brand-900/50">Démo : le lien ouvre une recherche sur le site de la boutique, le prix affiché ici est fictif.</p>}
            <div className="mt-4">
              <ProductActions id={p.id} title={p.title} price={p.bestPrice} image={p.image} storeName={p.bestStoreName} gtin={p.isDemo ? null : p.gtin} />
            </div>
          </div>
        </div>
      </div>

      {/* Comparateur : toutes les offres, en tête de fiche */}
      <section className="mt-8" id="offres">
        <h2 className="mb-3 text-xl font-black tracking-tight">
          {p.offers.length > 1 ? `Comparer les ${p.offers.length} offres` : "L'offre disponible"}
        </h2>
        <Comparator offers={p.offers} />
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-brand-900/5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold">Historique des prix</h2>
            <p className="text-sm text-brand-900/60">Plus bas relevé : <strong className="text-ink">{formatPrice(lowest)}</strong></p>
          </div>
          <PriceChart history={p.history} />
        </section>

        {p.description && (
          <section className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-brand-900/5 sm:p-6">
            <h2 className="mb-2 text-lg font-bold">Description</h2>
            <p className="text-sm leading-relaxed text-brand-900/75">{p.description}</p>
          </section>
        )}
      </div>

      <ProductRail items={similar} title="Vous aimerez aussi" emoji="💡" href={`/categorie/${p.sub}`} />
    </div>
  );
}
