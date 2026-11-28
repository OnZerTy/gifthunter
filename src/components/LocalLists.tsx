"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ProductSummary, SearchResult } from "@/lib/types";
import { clearHistory, removeAlert, useLocal } from "@/lib/local-store";
import { formatPrice } from "@/lib/format";
import { ProductCard, ProductCardSkeleton } from "./ProductCard";

function useProducts(ids: string[]) {
  const key = ids.join(",");
  const [data, setData] = useState<{ key: string; items: ProductSummary[] } | null>(null);
  useEffect(() => {
    if (!key) return;
    let cancel = false;
    fetch(`/api/products?ids=${key}&pageSize=60`)
      .then((r) => r.json() as Promise<SearchResult>)
      .then((res) => {
        if (cancel) return;
        const map = new Map(res.items.map((p) => [p.id, p]));
        setData({ key, items: key.split(",").map((id) => map.get(id)).filter((p): p is ProductSummary => !!p) });
      });
    return () => {
      cancel = true;
    };
  }, [key]);
  if (!key) return { items: [] as ProductSummary[], loading: false };
  return { items: data?.key === key ? data.items : [], loading: data?.key !== key };
}

function Empty({ emoji, text, cta = "Découvrir les promos", href = "/promos" }: { emoji: string; text: string; cta?: string; href?: string }) {
  return (
    <div className="rounded-3xl bg-white p-12 text-center shadow-card">
      <p className="text-5xl">{emoji}</p>
      <p className="mt-4 text-brand-900/70">{text}</p>
      <Link href={href} className="mt-6 inline-block rounded-full bg-brand-600 px-6 py-3 text-sm font-bold text-white hover:bg-brand-700">{cta}</Link>
    </div>
  );
}

function Grid({ items, loading, count }: { items: ProductSummary[]; loading: boolean; count: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {loading ? Array.from({ length: Math.min(count, 10) }).map((_, i) => <ProductCardSkeleton key={i} />) : items.map((p) => <ProductCard key={p.id} p={p} />)}
    </div>
  );
}

export function FavoritesList() {
  const favs = useLocal("favorites");
  const { items, loading } = useProducts(favs.map((f) => f.id));
  if (!favs.length) return <Empty emoji="💜" text="Aucun coup de cœur pour l'instant. Touchez le ♡ sur un produit pour le retrouver ici." />;
  const drops = items.filter((p) => {
    const f = favs.find((x) => x.id === p.id);
    return f && p.bestPrice < f.priceAtAdd - 0.009;
  });
  return (
    <>
      {drops.length > 0 && (
        <div className="mb-6 rounded-2xl bg-rose-50 p-4 text-sm text-rose-900">
          🔔 <strong>{drops.length}</strong> de vos coups de cœur {drops.length > 1 ? "ont baissé" : "a baissé"} depuis que vous l&apos;avez ajouté.
        </div>
      )}
      <Grid items={items} loading={loading} count={favs.length} />
    </>
  );
}

export function HistoryList() {
  const hist = useLocal("history");
  const { items, loading } = useProducts(hist.map((h) => h.id));
  if (!hist.length) return <Empty emoji="🕘" text="Vous n'avez consulté aucun produit récemment." cta="Trouver une idée" href="/idees" />;
  return (
    <>
      <div className="mb-4 flex justify-end">
        <button onClick={clearHistory} className="rounded-full px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50">Effacer l&apos;historique</button>
      </div>
      <Grid items={items} loading={loading} count={hist.length} />
    </>
  );
}

export function AlertsList() {
  const alerts = useLocal("alerts");
  const { items, loading } = useProducts(alerts.map((a) => a.id));
  if (!alerts.length)
    return <Empty emoji="🔔" text="Aucune alerte. Sur une fiche produit, cliquez sur « Alerte prix » pour être prévenu d'une baisse ou d'un passage en promo." />;
  return (
    <div className="space-y-3">
      {loading && <div className="skeleton h-24 rounded-2xl" />}
      {alerts.map((a) => {
        const p = items.find((x) => x.id === a.id);
        const hit = p && (a.targetPrice ? p.bestPrice <= a.targetPrice : p.bestPrice < a.priceAtCreation - 0.009);
        return (
          <div key={a.id} className={`flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 shadow-card ring-1 ${hit ? "ring-2 ring-rose-brand" : "ring-brand-900/5"}`}>
            {p?.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.image} alt={p.title} className="h-14 w-14 rounded-xl object-cover" />
            ) : (
              <span className="text-3xl">{p?.emoji ?? "🎁"}</span>
            )}
            <div className="min-w-0 flex-1">
              <Link href={`/produit/${a.id}`} className="font-semibold hover:text-brand-700">{a.title}</Link>
              <p className="text-sm text-brand-900/60">
                {a.targetPrice ? `Prix cible : ${formatPrice(a.targetPrice)}` : "Toute baisse de prix"} · prix à la création : {formatPrice(a.priceAtCreation)}
              </p>
            </div>
            {p && (
              <div className="text-right">
                <p className={`text-lg font-black ${hit ? "text-rose-brand" : ""}`}>{formatPrice(p.bestPrice)}</p>
                {hit ? <p className="text-xs font-bold text-rose-brand">🎉 Objectif atteint</p> : <p className="text-xs text-brand-900/50">En attente</p>}
              </div>
            )}
            <button onClick={() => removeAlert(a.id)} className="rounded-full px-3 py-2 text-sm text-brand-900/50 hover:bg-brand-50 hover:text-rose-brand" aria-label="Supprimer l'alerte">✕</button>
          </div>
        );
      })}
    </div>
  );
}
