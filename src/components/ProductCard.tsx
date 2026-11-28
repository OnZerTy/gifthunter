import Link from "next/link";
import type { ProductSummary } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { ProductVisual } from "./ProductVisual";
import { FavoriteButton } from "./FavoriteButton";

export function DiscountBadge({ pct, className = "" }: { pct: number; className?: string }) {
  if (pct <= 0) return null;
  const hot = pct >= 35;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold tracking-tight text-white shadow-sm ${
        hot ? "bg-gradient-to-r from-rose-brand to-fuchsia-600" : "bg-brand-600"
      } ${className}`}
    >
      -{pct} %
    </span>
  );
}

export function ProductCard({ p, priority = false }: { p: ProductSummary; priority?: boolean }) {
  return (
    <Link
      href={`/produit/${p.id}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-brand-900/5 transition duration-300 hover:-translate-y-1 hover:shadow-card-hover"
    >
      <div className="relative aspect-square overflow-hidden">
        <ProductVisual image={p.image} emoji={p.emoji} sub={p.sub} title={p.title} priority={priority} />
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          <DiscountBadge pct={p.discountPct} />
          {p.discountPct >= 35 && <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-brand">Exceptionnel</span>}
        </div>
        <div className="absolute right-3 top-3">
          <FavoriteButton id={p.id} price={p.bestPrice} />
        </div>
        {p.isDemo && (
          <span className="absolute bottom-2 right-2 rounded-md bg-ink/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white" title="Produit et prix fictifs (données de démonstration)">
            Démo
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-brand-900/55">
          <span className="truncate">{p.bestStoreName}</span>
          {p.offersCount > 1 && <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-brand-700">{p.offersCount} boutiques</span>}
        </div>
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-ink">{p.title}</h3>
        <div className="mt-auto flex items-end gap-2 pt-1">
          <span className={`text-lg font-extrabold tracking-tight ${p.discountPct > 0 ? "text-rose-brand" : "text-ink"}`}>{formatPrice(p.bestPrice)}</span>
          {p.refPrice && p.discountPct > 0 && (
            <span className="pb-0.5 text-xs text-brand-900/45 line-through" title="Prix le plus bas relevé sur les 30 jours précédant la baisse">
              {formatPrice(p.refPrice)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-brand-900/5">
      <div className="skeleton aspect-square" />
      <div className="space-y-2 p-4">
        <div className="skeleton h-3 w-1/3 rounded" />
        <div className="skeleton h-4 w-5/6 rounded" />
        <div className="skeleton h-5 w-1/3 rounded" />
      </div>
    </div>
  );
}
