"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { LinkPreview, SearchResult } from "@/lib/types";
import {
  addToList,
  createList,
  deleteList,
  ensureDefaultList,
  readLists,
  removeFromList,
  renameList,
  updateListItem,
  useLocal,
  type GiftList,
  type ListItem,
} from "@/lib/local-store";
import { formatPrice } from "@/lib/format";

const EMOJIS = ["💝", "🎁", "👩", "👨", "👵", "🧒", "🎄", "🎂", "💍", "⭐"];

function money(price: number | null, currency: string | null): string {
  if (price === null) return "Prix non disponible";
  if (!currency || currency === "EUR") return formatPrice(price);
  try {
    return new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(price);
  } catch {
    return `${price} ${currency}`;
  }
}

function when(iso: string): string {
  return new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function Availability({ value }: { value: LinkPreview["availability"] }) {
  if (!value) return null;
  const [label, cls] =
    value === "in_stock" ? ["En stock", "bg-emerald-50 text-emerald-800"] : value === "preorder" ? ["Précommande", "bg-amber-50 text-amber-800"] : ["Rupture de stock", "bg-stone-100 text-stone-700"];
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`}>{label}</span>;
}

async function fetchPreview(url: string, refresh = false): Promise<LinkPreview> {
  const res = await fetch("/api/link-preview", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url, refresh }) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Impossible de lire ce lien.");
  return data as LinkPreview;
}

function previewToItem(p: LinkPreview): Omit<ListItem, "id" | "addedAt"> {
  return {
    kind: "link",
    url: p.finalUrl || p.url,
    title: p.title ?? p.domain,
    image: p.image,
    storeName: p.store?.name ?? p.domain,
    price: p.price,
    currency: p.currency,
    availability: p.availability,
    gtin: p.gtin,
    checkedAt: p.fetchedAt,
  };
}

export function GiftLists({ initialUrl }: { initialUrl?: string }) {
  const lists = useLocal("lists");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [url, setUrl] = useState(initialUrl ?? "");
  const [loading, setLoading] = useState(!!initialUrl);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<LinkPreview | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const started = useRef(false);

  const analyze = async (value: string) => {
    if (!value.trim()) return;
    setLoading(true);
    setError(null);
    setPreview(null);
    try {
      setPreview(await fetchPreview(value.trim()));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  // Liste « Pour ma copine » créée au premier passage, et analyse du lien reçu dans l'adresse (?url=).
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    ensureDefaultList();
    if (!initialUrl) return;
    fetchPreview(initialUrl.trim())
      .then(setPreview)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [initialUrl]);

  const active = lists.find((l) => l.id === activeId) ?? lists[0] ?? null;

  const add = (listId: string) => {
    if (!preview) return;
    const ok = addToList(listId, previewToItem(preview));
    const list = readLists().find((l) => l.id === listId);
    setActiveId(listId);
    setFlash(ok ? `Ajouté à « ${list?.name} »` : `Déjà dans « ${list?.name} »`);
    setTimeout(() => setFlash(null), 2500);
  };

  return (
    <div className="mt-6 space-y-8">
      {/* Coller un lien */}
      <section className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-brand-900/5 sm:p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void analyze(url);
          }}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <label className="flex-1">
            <span className="mb-1.5 block text-sm font-bold">Collez le lien d&apos;un produit</span>
            <input
              type="url"
              inputMode="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.boutique.fr/produit/…"
              className="h-12 w-full rounded-2xl border border-brand-100 bg-brand-50/40 px-4 text-sm outline-none transition focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100"
            />
          </label>
          <button disabled={loading || !url.trim()} className="h-12 shrink-0 self-end rounded-2xl bg-gradient-to-r from-brand-600 to-rose-brand px-6 font-bold text-white shadow-lg transition hover:brightness-110 disabled:opacity-50">
            {loading ? "Lecture…" : "Voir l'annonce"}
          </button>
        </form>

        {loading && <div className="skeleton mt-5 h-44 rounded-2xl" />}
        {error && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-900">{error}</p>}
        {preview && <PreviewCard p={preview} lists={lists} defaultListId={active?.id ?? null} onAdd={add} />}
        {flash && <p className="mt-3 text-sm font-semibold text-emerald-700">✓ {flash}</p>}
      </section>

      {/* Listes */}
      <section>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6">
          {lists.map((l) => (
            <button
              key={l.id}
              onClick={() => setActiveId(l.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${
                active?.id === l.id ? "bg-brand-600 text-white ring-brand-600" : "bg-white text-brand-900 ring-brand-900/10 hover:ring-brand-300"
              }`}
            >
              {l.emoji} {l.name} <span className="opacity-70">({l.items.length})</span>
            </button>
          ))}
          <NewListButton onCreated={setActiveId} />
        </div>
        {active && <ListPanel key={active.id} list={active} onDeleted={() => setActiveId(null)} />}
      </section>

      <p className="text-xs leading-relaxed text-brand-900/50">
        Le prix et la disponibilité affichés pour un lien sont lus sur la page de la boutique au moment du relevé (date indiquée) : ils peuvent changer à tout moment. Vérifiez toujours sur le site
        du marchand avant d&apos;acheter. Certaines boutiques bloquent la lecture automatique de leurs pages : le prix n&apos;est alors pas affiché. Sans compte, vos listes restent dans ce navigateur ;{" "}
        <Link href="/connexion?next=/listes" className="underline">connectez-vous</Link> pour les retrouver sur tous vos appareils.
      </p>
    </div>
  );
}

function PreviewCard({ p, lists, defaultListId, onAdd }: { p: LinkPreview; lists: GiftList[]; defaultListId: string | null; onAdd: (listId: string) => void }) {
  const [listId, setListId] = useState(defaultListId ?? lists[0]?.id ?? "");
  const target = lists.some((l) => l.id === listId) ? listId : lists[0]?.id;
  return (
    <article className="mt-5 animate-fade-up overflow-hidden rounded-2xl ring-1 ring-brand-900/10">
      <div className="grid gap-0 sm:grid-cols-[220px_1fr]">
        <div className="flex aspect-square items-center justify-center bg-brand-50 sm:aspect-auto sm:min-h-56">
          {p.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.image} alt={p.title ?? ""} referrerPolicy="no-referrer" className="h-full max-h-72 w-full object-contain p-3" />
          ) : (
            <span className="text-5xl" aria-hidden="true">🛍️</span>
          )}
        </div>
        <div className="p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-brand-600">
            {p.store?.name ?? p.domain}
            {p.brand && <span className="text-brand-900/45"> · {p.brand}</span>}
          </p>
          <h2 className="mt-1 text-lg font-black leading-snug">{p.title ?? "Titre non disponible"}</h2>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span className={`text-3xl font-black ${p.price === null ? "text-xl text-brand-900/50" : ""}`}>{money(p.price, p.currency)}</span>
            <Availability value={p.availability} />
          </div>
          {p.seller && <p className="mt-1 text-xs text-brand-900/55">Vendu par {p.seller}</p>}
          {p.message && <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">{p.message}</p>}
          {p.description && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-brand-900/70">{p.description}</p>}
          <p className="mt-3 text-xs text-brand-900/50">
            Prix relevé le {when(p.fetchedAt)} sur {p.domain}
            {p.gtin && (
              <>
                {" "}· EAN <span className="font-mono">{p.gtin}</span>
              </>
            )}
          </p>

          {p.catalog && (
            <Link href={`/produit/${p.catalog.id}`} className="mt-4 block rounded-xl bg-gradient-to-r from-brand-50 to-rose-50 px-4 py-3 text-sm ring-1 ring-brand-200 transition hover:ring-brand-400">
              <strong>Ce produit est comparé sur GiftHunter</strong> : dès {formatPrice(p.catalog.bestPrice)} chez {p.catalog.bestStoreName}
              {p.catalog.offersCount > 1 ? ` (${p.catalog.offersCount} offres)` : ""}. Voir la comparaison →
            </Link>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <a href={p.finalUrl || p.url} target="_blank" rel="nofollow noopener noreferrer" className="rounded-full bg-brand-50 px-4 py-2.5 text-sm font-bold text-brand-800 transition hover:bg-brand-100">
              Voir l&apos;annonce ↗
            </a>
            {lists.length > 0 && target && (
              <div className="flex items-center gap-1 rounded-full bg-brand-600 p-1 pl-1">
                <select value={target} onChange={(e) => setListId(e.target.value)} aria-label="Liste" className="max-w-44 rounded-full bg-brand-700 px-3 py-1.5 text-sm font-semibold text-white outline-none">
                  {lists.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.emoji} {l.name}
                    </option>
                  ))}
                </select>
                <button onClick={() => onAdd(target)} className="rounded-full px-3 py-1.5 text-sm font-bold text-white hover:bg-brand-700">
                  Ajouter à la liste
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function NewListButton({ onCreated }: { onCreated: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🎁");
  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="shrink-0 rounded-full border border-dashed border-brand-300 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50">
        + Nouvelle liste
      </button>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onCreated(createList(name, emoji));
        setName("");
        setOpen(false);
      }}
      className="flex shrink-0 items-center gap-1 rounded-full bg-white p-1 ring-1 ring-brand-300"
    >
      <select value={emoji} onChange={(e) => setEmoji(e.target.value)} aria-label="Icône" className="rounded-full bg-brand-50 px-1.5 py-1 text-sm outline-none">
        {EMOJIS.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Pour maman…" maxLength={60} className="w-32 bg-transparent px-2 text-sm outline-none" />
      <button className="rounded-full bg-brand-600 px-3 py-1 text-sm font-bold text-white">Créer</button>
      <button type="button" onClick={() => setOpen(false)} className="px-2 text-sm text-brand-900/50" aria-label="Annuler">
        ✕
      </button>
    </form>
  );
}

function ListPanel({ list, onDeleted }: { list: GiftList; onDeleted: () => void }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(list.name);
  const [emoji, setEmoji] = useState(list.emoji);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [refreshing, setRefreshing] = useState<string | null>(null);

  const priced = list.items.filter((i) => i.price !== null && (!i.currency || i.currency === "EUR"));
  const total = priced.reduce((s, i) => s + (i.price ?? 0), 0);

  const refresh = async () => {
    const items = list.items;
    // Produits GiftHunter : un seul appel au catalogue.
    const productIds = items.filter((i) => i.kind === "product" && i.productId).map((i) => i.productId!);
    if (productIds.length) {
      setRefreshing("Catalogue GiftHunter…");
      try {
        const res = (await (await fetch(`/api/products?ids=${productIds.join(",")}&pageSize=60`)).json()) as SearchResult;
        const now = new Date().toISOString();
        for (const it of items.filter((i) => i.kind === "product")) {
          const p = res.items.find((x) => x.id === it.productId);
          if (p) updateListItem(list.id, it.id, { previousPrice: it.price, price: p.bestPrice, storeName: p.bestStoreName, checkedAt: now });
        }
      } catch {
        /* on continue avec les liens */
      }
    }
    // Liens de boutiques : relus un par un (le serveur limite le nombre de lectures par minute).
    const links = items.filter((i) => i.kind === "link");
    for (const [n, it] of links.entries()) {
      setRefreshing(`Lien ${n + 1}/${links.length}…`);
      try {
        const p = await fetchPreview(it.url, true);
        if (!p.blocked) {
          updateListItem(list.id, it.id, {
            previousPrice: it.price,
            price: p.price,
            currency: p.currency,
            availability: p.availability,
            image: it.image ?? p.image,
            checkedAt: p.fetchedAt,
          });
        }
      } catch {
        /* lien inaccessible : on garde le dernier relevé */
      }
    }
    setRefreshing(null);
  };

  return (
    <div className="mt-4 rounded-3xl bg-white p-5 shadow-card ring-1 ring-brand-900/5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              renameList(list.id, name, emoji);
              setEditing(false);
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <select value={emoji} onChange={(e) => setEmoji(e.target.value)} aria-label="Icône" className="h-10 rounded-xl border border-brand-100 px-2">
              {[...new Set([list.emoji, ...EMOJIS])].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="h-10 rounded-xl border border-brand-100 px-3 text-sm outline-none focus:border-brand-400" />
            <button className="h-10 rounded-xl bg-brand-600 px-4 text-sm font-bold text-white">Enregistrer</button>
          </form>
        ) : (
          <div>
            <h2 className="text-xl font-black">
              {list.emoji} {list.name}
            </h2>
            <p className="text-sm text-brand-900/60">
              {list.items.length} idée{list.items.length > 1 ? "s" : ""}
              {priced.length > 0 && (
                <>
                  {" "}· total <strong className="text-ink">{formatPrice(total)}</strong>
                  {priced.length < list.items.length && " (hors articles sans prix)"}
                </>
              )}
            </p>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {list.items.length > 0 && (
            <button onClick={refresh} disabled={!!refreshing} className="rounded-full bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-800 hover:bg-brand-100 disabled:opacity-60">
              {refreshing ?? "↻ Actualiser les prix"}
            </button>
          )}
          {!editing && (
            <button onClick={() => setEditing(true)} className="rounded-full px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50">
              Renommer
            </button>
          )}
          {confirmDelete ? (
            <span className="flex items-center gap-1 rounded-full bg-rose-50 px-2 py-1 text-sm">
              Supprimer la liste ?
              <button
                onClick={() => {
                  deleteList(list.id);
                  onDeleted();
                }}
                className="rounded-full bg-rose-brand px-3 py-1 font-bold text-white"
              >
                Oui
              </button>
              <button onClick={() => setConfirmDelete(false)} className="px-2 font-semibold">
                Non
              </button>
            </span>
          ) : (
            <button onClick={() => setConfirmDelete(true)} className="rounded-full px-3 py-2 text-sm font-semibold text-rose-brand hover:bg-rose-50">
              Supprimer
            </button>
          )}
        </div>
      </div>

      {list.items.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-brand-50/60 px-4 py-6 text-center text-sm text-brand-900/60">
          Cette liste est vide. Collez le lien d&apos;un produit ci-dessus, ou ajoutez un produit depuis sa fiche GiftHunter avec le bouton « Ajouter à une liste ».
        </p>
      ) : (
        <ul className="mt-5 divide-y divide-brand-900/5">
          {list.items.map((it) => {
            const diff = it.previousPrice != null && it.price != null ? Math.round((it.price - it.previousPrice) * 100) / 100 : 0;
            const href = it.kind === "product" ? `/produit/${it.productId}` : it.url;
            return (
              <li key={it.id} className="flex items-center gap-3 py-3">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-50">
                  {it.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={it.image} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-2xl" aria-hidden="true">🎁</span>
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  {it.kind === "product" ? (
                    <Link href={href} className="line-clamp-2 font-semibold hover:text-brand-700">{it.title}</Link>
                  ) : (
                    <a href={href} target="_blank" rel="nofollow noopener noreferrer" className="line-clamp-2 font-semibold hover:text-brand-700">
                      {it.title} <span className="text-brand-900/40">↗</span>
                    </a>
                  )}
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-brand-900/55">
                    <span>{it.kind === "product" ? `GiftHunter · meilleure offre chez ${it.storeName}` : it.storeName}</span>
                    <span>· relevé le {when(it.checkedAt)}</span>
                    <Availability value={it.availability} />
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className={`font-black ${it.price === null ? "text-xs font-semibold text-brand-900/45" : ""}`}>{money(it.price, it.currency)}</p>
                  {diff !== 0 && <p className={`text-xs font-bold ${diff < 0 ? "text-emerald-700" : "text-rose-brand"}`}>{diff < 0 ? `▼ ${formatPrice(-diff)}` : `▲ ${formatPrice(diff)}`}</p>}
                </div>
                <button onClick={() => removeFromList(list.id, it.id)} className="shrink-0 rounded-full p-2 text-brand-900/40 hover:bg-rose-50 hover:text-rose-brand" aria-label={`Retirer ${it.title}`}>
                  ✕
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
