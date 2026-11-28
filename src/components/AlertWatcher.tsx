"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { markAlertNotified, useLocal } from "@/lib/local-store";
import type { SearchResult } from "@/lib/types";
import { formatPrice } from "@/lib/format";

/**
 * Vérifie, à l'ouverture du site, si un produit suivi est passé en promo ou sous le prix cible.
 * Fonctionne entièrement côté navigateur (alertes stockées localement).
 */
export function AlertWatcher() {
  const alerts = useLocal("alerts");
  const [toast, setToast] = useState<{ id: string; title: string; price: number } | null>(null);

  useEffect(() => {
    if (!alerts.length) return;
    const ids = alerts.map((a) => a.id).join(",");
    let cancelled = false;
    fetch(`/api/products?ids=${ids}&pageSize=60`)
      .then((r) => r.json() as Promise<SearchResult>)
      .then((res) => {
        if (cancelled) return;
        for (const p of res.items) {
          const a = alerts.find((x) => x.id === p.id);
          if (!a) continue;
          const hit = a.targetPrice ? p.bestPrice <= a.targetPrice : p.bestPrice < a.priceAtCreation - 0.009;
          if (hit && a.notifiedPrice !== p.bestPrice) {
            markAlertNotified(p.id, p.bestPrice);
            setToast({ id: p.id, title: p.title, price: p.bestPrice });
            if (typeof Notification !== "undefined" && Notification.permission === "granted") {
              new Notification("Baisse de prix 🎁", { body: `${p.title} : ${formatPrice(p.bestPrice)}` });
            }
            break;
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // On ne vérifie qu'au chargement et quand la liste change de taille.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alerts.length]);

  if (!toast) return null;
  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm animate-fade-up rounded-2xl bg-white p-4 shadow-card-hover ring-1 ring-brand-900/10" role="status">
      <p className="text-sm font-bold text-rose-brand">🔔 Baisse de prix détectée</p>
      <p className="mt-1 line-clamp-2 text-sm">{toast.title}</p>
      <p className="mt-1 text-lg font-extrabold">{formatPrice(toast.price)}</p>
      <div className="mt-3 flex gap-2">
        <Link href={`/produit/${toast.id}`} onClick={() => setToast(null)} className="rounded-full bg-brand-600 px-4 py-2 text-xs font-bold text-white">
          Voir le produit
        </Link>
        <button onClick={() => setToast(null)} className="rounded-full px-3 py-2 text-xs font-semibold text-brand-800 hover:bg-brand-50">
          Fermer
        </button>
      </div>
    </div>
  );
}
