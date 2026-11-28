"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { addToList, createList, ensureDefaultList, pushHistory, removeAlert, removeFromList, upsertAlert, useLocal } from "@/lib/local-store";
import { formatPrice } from "@/lib/format";
import { FavoriteButton } from "./FavoriteButton";

export function ViewTracker({ id }: { id: string }) {
  useEffect(() => pushHistory(id), [id]);
  return null;
}

export function ProductActions({ id, title, price, image = null, storeName = "", gtin = null }: { id: string; title: string; price: number; image?: string | null; storeName?: string; gtin?: string | null }) {
  return (
    <div className="flex flex-wrap gap-2">
      <FavoriteButton id={id} price={price} withLabel />
      <AddToListButton id={id} title={title} price={price} image={image} storeName={storeName} gtin={gtin} />
      <AlertButton id={id} title={title} price={price} />
      <ShareButton title={title} />
    </div>
  );
}

function AddToListButton({ id, title, price, image, storeName, gtin }: { id: string; title: string; price: number; image: string | null; storeName: string; gtin: string | null }) {
  const lists = useLocal("lists");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const inLists = lists.filter((l) => l.items.some((x) => x.productId === id));

  const put = (listId: string) => {
    const now = new Date().toISOString();
    addToList(listId, { kind: "product", productId: id, url: `/produit/${id}`, title, image, storeName, price, currency: "EUR", availability: null, gtin, checkedAt: now });
  };

  return (
    <div className="relative">
      <button
        onClick={() => {
          if (!lists.length) ensureDefaultList();
          setOpen((o) => !o);
        }}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition ${inLists.length ? "border-brand-500 bg-brand-50 text-brand-700" : "border-brand-200 bg-white text-brand-800 hover:border-brand-400"}`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></svg>
        {inLists.length ? `Dans ${inLists.length > 1 ? `${inLists.length} listes` : "ma liste"}` : "Ajouter à une liste"}
      </button>
      {open && (
        <div className="absolute left-0 z-20 mt-2 w-72 animate-fade-up rounded-2xl bg-white p-3 shadow-card-hover ring-1 ring-brand-900/10">
          <p className="px-1 pb-2 text-sm font-semibold">Ajouter à…</p>
          <div className="space-y-1">
            {lists.map((l) => {
              const item = l.items.find((x) => x.productId === id);
              return (
                <button
                  key={l.id}
                  onClick={() => (item ? removeFromList(l.id, item.id) : put(l.id))}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-brand-50"
                >
                  <span>
                    {l.emoji} {l.name}
                  </span>
                  <span className={item ? "font-bold text-brand-600" : "text-brand-900/30"}>{item ? "✓" : "+"}</span>
                </button>
              );
            })}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              put(createList(name));
              setName("");
            }}
            className="mt-2 flex gap-1 border-t border-brand-900/5 pt-2"
          >
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nouvelle liste…" maxLength={60} className="h-9 min-w-0 flex-1 rounded-xl border border-brand-100 px-3 text-sm outline-none focus:border-brand-400" />
            <button className="h-9 rounded-xl bg-brand-600 px-3 text-sm font-bold text-white">Créer</button>
          </form>
          <Link href="/listes" className="mt-2 block px-1 text-xs font-semibold text-brand-700 hover:underline">
            Voir mes listes →
          </Link>
        </div>
      )}
    </div>
  );
}

function ShareButton({ title }: { title: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, text: `Regarde ce cadeau sur GiftHunter : ${title}`, url });
        return;
      } catch {
        /* annulé */
      }
    }
    setOpen((o) => !o);
  };
  const url = typeof window !== "undefined" ? encodeURIComponent(window.location.href) : "";
  const text = encodeURIComponent(`Regarde ce cadeau : ${title}`);
  return (
    <div className="relative">
      <button onClick={share} className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-4 py-2.5 text-sm font-semibold text-brand-800 transition hover:border-brand-400">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></svg>
        Partager
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-2 w-56 animate-fade-up rounded-2xl bg-white p-2 shadow-card-hover ring-1 ring-brand-900/10">
          {[
            ["WhatsApp", `https://wa.me/?text=${text}%20${url}`],
            ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${url}`],
            ["X", `https://x.com/intent/post?text=${text}&url=${url}`],
            ["E-mail", `mailto:?subject=${text}&body=${url}`],
          ].map(([l, href]) => (
            <a key={l} href={href} target="_blank" rel="noopener noreferrer" className="block rounded-xl px-3 py-2 text-sm hover:bg-brand-50">
              {l}
            </a>
          ))}
          <button
            onClick={async () => {
              await navigator.clipboard.writeText(window.location.href);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-brand-50"
          >
            {copied ? "✓ Lien copié" : "Copier le lien"}
          </button>
        </div>
      )}
    </div>
  );
}

function AlertButton({ id, title, price }: { id: string; title: string; price: number }) {
  const alerts = useLocal("alerts");
  const current = alerts.find((a) => a.id === id);
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<string>("");
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition ${current ? "border-brand-500 bg-brand-50 text-brand-700" : "border-brand-200 bg-white text-brand-800 hover:border-brand-400"}`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
        {current ? "Alerte active" : "Alerte prix"}
      </button>
      {open && (
        <div className="absolute left-0 z-20 mt-2 w-72 animate-fade-up rounded-2xl bg-white p-4 shadow-card-hover ring-1 ring-brand-900/10">
          {current ? (
            <>
              <p className="text-sm">
                Vous serez prévenu {current.targetPrice ? `sous ${formatPrice(current.targetPrice)}` : "à la prochaine baisse de prix"}.
              </p>
              <button onClick={() => { removeAlert(id); setOpen(false); }} className="mt-3 text-sm font-semibold text-rose-brand">
                Supprimer l&apos;alerte
              </button>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const t = target ? Number(target) : null;
                upsertAlert({ id, title, createdAt: new Date().toISOString(), priceAtCreation: price, targetPrice: t && t > 0 ? t : null });
                if (typeof Notification !== "undefined" && Notification.permission === "default") Notification.requestPermission();
                setOpen(false);
              }}
            >
              <p className="text-sm font-semibold">Me prévenir quand le prix baisse</p>
              <p className="mt-1 text-xs text-brand-900/60">Prix actuel : {formatPrice(price)}. Laissez vide pour être alerté à la moindre baisse.</p>
              <label className="mt-3 block">
                <span className="text-xs font-semibold text-brand-900/70">Prix cible (optionnel)</span>
                <input type="number" step="0.01" min="0" value={target} onChange={(e) => setTarget(e.target.value)} placeholder={`ex. ${Math.floor(price * 0.8)}`} className="mt-1 h-10 w-full rounded-xl border border-brand-100 px-3 text-sm outline-none focus:border-brand-400" />
              </label>
              <button className="mt-3 w-full rounded-full bg-brand-600 py-2.5 text-sm font-bold text-white hover:bg-brand-700">Créer l&apos;alerte</button>
              <p className="mt-2 text-[11px] text-brand-900/50">Alerte enregistrée sur cet appareil uniquement.</p>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
