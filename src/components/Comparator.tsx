import type { Offer } from "@/lib/types";
import { formatPrice, formatDate } from "@/lib/format";

// Noms en toutes lettres : les drapeaux emoji ne s'affichent pas sous Windows.
const COUNTRY: Record<string, string> = { FR: "France", BE: "Belgique", DE: "Allemagne", ES: "Espagne", IT: "Italie", NL: "Pays-Bas", LU: "Luxembourg", CH: "Suisse" };

/**
 * Tableau comparatif multi-boutiques.
 * Classement : offres en stock d'abord, puis prix total (prix + livraison) croissant.
 */
export function Comparator({ offers: raw }: { offers: Offer[] }) {
  if (!raw.length) return null;
  const offers = [...raw].sort((a, b) => Number(b.inStock) - Number(a.inStock) || a.total - b.total);
  const inStock = offers.filter((o) => o.inStock);
  const best = inStock[0] ?? offers[0];
  const fastest = [...inStock].sort((a, b) => a.deliveryDays - b.deliveryDays || a.total - b.total)[0];
  const worst = Math.max(...inStock.map((o) => o.total), best.total);
  const saving = worst - best.total;

  return (
    <div>
      {inStock.length > 1 && saving >= 0.5 && (
        <p className="mb-3 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
          Jusqu&apos;à <strong>{formatPrice(saving)}</strong> d&apos;écart entre les boutiques pour ce produit, livraison comprise.
        </p>
      )}
      <div className="overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-brand-900/5">
        {/* En-têtes (écrans larges) */}
        <div className="hidden grid-cols-[1.6fr_0.9fr_0.6fr_0.8fr_1fr_0.9fr_0.7fr_auto] gap-3 border-b border-brand-900/5 bg-brand-50/60 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-brand-900/55 lg:grid">
          <span>Boutique</span>
          <span>Pays</span>
          <span>État</span>
          <span className="text-right">Prix</span>
          <span className="text-right">Livraison</span>
          <span className="text-right">Total</span>
          <span className="text-right">Délai</span>
          <span className="w-28" />
        </div>
        <ul className="divide-y divide-brand-900/5">
          {offers.map((o) => {
            const isBest = o.id === best.id;
            const isFastest = fastest && o.id === fastest.id && !isBest && fastest.deliveryDays < best.deliveryDays;
            return (
              <li
                key={o.id}
                className={`grid grid-cols-2 items-center gap-x-3 gap-y-1.5 px-4 py-3.5 lg:grid-cols-[1.6fr_0.9fr_0.6fr_0.8fr_1fr_0.9fr_0.7fr_auto] ${
                  isBest ? "bg-gradient-to-r from-brand-50 to-rose-50" : ""
                } ${!o.inStock ? "opacity-55" : ""}`}
              >
                <div className="col-span-2 flex items-center gap-2.5 lg:col-span-1">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: o.storeColor }} />
                  <div className="min-w-0">
                    <p className="font-bold">{o.storeName}</p>
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      {isBest && <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white">Meilleur prix livré</span>}
                      {isFastest && <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">Le plus rapide</span>}
                      {o.discountPct > 0 && <span className="rounded-full bg-rose-brand px-2 py-0.5 text-[10px] font-bold text-white">-{o.discountPct} % vérifié</span>}
                      {!o.inStock && <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-semibold">Rupture de stock</span>}
                    </div>
                  </div>
                </div>
                <p className="text-sm text-brand-900/70">{COUNTRY[o.storeCountry] ?? o.storeCountry}</p>
                <p className="text-right text-sm text-brand-900/70 lg:text-left">Neuf</p>
                <p className="text-sm lg:text-right">
                  <span className="text-brand-900/50 lg:hidden">Prix : </span>
                  <span className="font-semibold">{formatPrice(o.price)}</span>
                  {o.refPrice && o.discountPct > 0 && <span className="ml-1 text-xs text-brand-900/40 line-through lg:ml-0 lg:block">{formatPrice(o.refPrice)}</span>}
                </p>
                <p className="text-right text-sm text-brand-900/70">
                  {!o.shippingKnown ? <span className="text-amber-700">Livraison à vérifier</span> : o.shipping === 0 ? <span className="text-emerald-700">Offerte</span> : `+ ${formatPrice(o.shipping)}`}
                </p>
                <p className="lg:text-right">
                  <span className="text-xs text-brand-900/50 lg:hidden">Total : </span>
                  <span className={`text-lg font-black ${isBest ? "text-brand-700" : ""}`}>{formatPrice(o.total)}</span>
                  {!o.shippingKnown && <span className="block text-[10px] text-brand-900/45">hors port</span>}
                </p>
                <p className="text-right text-sm text-brand-900/70">~{o.deliveryDays} j</p>
                <a
                  href={`/go/${o.id}`}
                  target="_blank"
                  rel="nofollow sponsored noopener"
                  className={`col-span-2 mt-1 rounded-full px-4 py-2 text-center text-sm font-bold transition lg:col-span-1 lg:mt-0 lg:w-28 ${
                    isBest ? "bg-gradient-to-r from-brand-600 to-rose-brand text-white shadow-lg hover:brightness-110" : "bg-brand-50 text-brand-800 hover:bg-brand-100"
                  }`}
                >
                  Voir l&apos;offre
                </a>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="pt-2 text-xs text-brand-900/50">
        En stock d&apos;abord, puis du moins cher au plus cher, livraison comprise. Prix relevés le {formatDate(best.lastChecked)} ; ils peuvent évoluer chez le marchand.
      </p>
    </div>
  );
}
