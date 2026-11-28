import type { Metadata } from "next";
import Link from "next/link";
import { getMultiStoreProducts, getOffersFor } from "@/lib/repo";
import { ProductVisual } from "@/components/ProductVisual";
import { formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Comparateur de prix", description: "Comparez le prix d'un même cadeau entre les boutiques, livraison comprise." };

export default async function ComparatorPage({ searchParams }: PageProps<"/comparateur">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const products = getMultiStoreProducts(30, q);
  const offers = getOffersFor(products.map((p) => p.id));
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-black tracking-tight sm:text-4xl">⚖️ Comparateur de prix</h1>
      <p className="mt-2 max-w-2xl text-brand-900/60">Le même produit, plusieurs boutiques : on classe au prix total livré et on vous signale le délai.</p>
      <form className="mt-6 flex gap-2 rounded-full bg-white p-1.5 shadow-card ring-1 ring-brand-900/5" action="/comparateur">
        <input name="q" defaultValue={q} placeholder="Quel produit voulez-vous comparer ?" aria-label="Produit à comparer" className="h-11 flex-1 bg-transparent px-4 text-sm outline-none" />
        <button className="rounded-full bg-brand-600 px-6 text-sm font-bold text-white hover:bg-brand-700">Comparer</button>
      </form>
      {products.length === 0 && <p className="mt-10 rounded-2xl bg-white p-10 text-center shadow-card">Aucun produit disponible dans plusieurs boutiques pour cette recherche.</p>}
      <div className="mt-8 space-y-4">
        {products.map((p) => {
          const os = offers[p.id] ?? [];
          const best = os[0];
          return (
            <div key={p.id} className="grid gap-4 rounded-3xl bg-white p-4 shadow-card ring-1 ring-brand-900/5 sm:grid-cols-[140px_1fr] sm:p-5">
              <Link href={`/produit/${p.id}`} className="group relative block aspect-square overflow-hidden rounded-2xl">
                <ProductVisual image={p.image} emoji={p.emoji} sub={p.sub} title={p.title} size="sm" />
              </Link>
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <Link href={`/produit/${p.id}`} className="font-bold hover:text-brand-700">{p.title}</Link>
                  {p.isDemo && <span className="rounded bg-ink/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white">Démo</span>}
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {os.slice(0, 6).map((o) => (
                    <a
                      key={o.id}
                      href={`/go/${o.id}`}
                      target="_blank"
                      rel="nofollow sponsored noopener"
                      className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm transition ${o.id === best?.id ? "bg-brand-600 text-white" : "bg-brand-50 hover:bg-brand-100"}`}
                    >
                      <span className="font-semibold">{o.storeName}</span>
                      <span className="text-right">
                        <span className="font-black">{formatPrice(o.total)}</span>
                        <span className={`block text-[11px] ${o.id === best?.id ? "text-white/80" : "text-brand-900/50"}`}>
                          {!o.shippingKnown ? "port à vérifier" : o.shipping === 0 ? "livré" : `dont ${formatPrice(o.shipping)} port`} · {o.deliveryDays} j
                        </span>
                      </span>
                    </a>
                  ))}
                </div>
                {best && os.length > 1 && (
                  <p className="mt-2 text-xs text-brand-900/60">
                    Économie jusqu&apos;à <strong className="text-rose-brand">{formatPrice(os[os.length - 1].total - best.total)}</strong> en choisissant {best.storeName}.
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
