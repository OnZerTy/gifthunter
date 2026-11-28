"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { ProductSummary, SearchResult } from "@/lib/types";
import { formatPrice } from "@/lib/format";

const isUrl = (s: string) => /^https?:\/\/\S+$/i.test(s);

const EXAMPLES =["Casque bluetooth", "Cadeau pour ma copine 30 €", "Gaming ado moins de 50 €", "Idée originale collègue 15 €"];

/**
 * Barre de recherche avec suggestions instantanées : nom, marque, référence, code EAN
 * ou description en langage naturel (« cadeau pour ma copine 30 € »).
 */
export function SmartSearch({ large = false }: { large?: boolean }) {
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<ProductSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // Suggestions avec un délai de 200 ms après la dernière frappe.
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2 || isUrl(term)) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setLoading(true);
      fetch(`/api/products?q=${encodeURIComponent(term)}&pageSize=6`, { signal: ctrl.signal })
        .then((r) => r.json() as Promise<SearchResult>)
        .then((res) => {
          setItems(res.items);
          setTotal(res.total);
          setActive(-1);
          setOpen(true);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 200);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  // Fermeture au clic en dehors.
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const go = (value: string) => {
    if (!value.trim()) return;
    setOpen(false);
    // Un lien de boutique collé ouvre directement son aperçu (prix, photo, dispo).
    if (isUrl(value.trim())) router.push(`/listes?url=${encodeURIComponent(value.trim())}`);
    else router.push(`/recherche?q=${encodeURIComponent(value.trim())}`);
  };
  const showList = open && q.trim().length >= 2 && !isUrl(q.trim());

  return (
    <div className="w-full" ref={boxRef}>
      <div className="relative">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (showList && active >= 0 && items[active]) {
              setOpen(false);
              router.push(`/produit/${items[active].id}`);
            } else go(q);
          }}
          className={`flex items-center gap-2 rounded-full bg-white p-2 shadow-2xl shadow-brand-950/30 ring-1 ring-white/40 ${large ? "sm:p-2.5" : ""}`}
        >
          <svg className="ml-3 h-5 w-5 shrink-0 text-brand-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <label className="flex-1">
            <span className="sr-only">Rechercher un produit, une marque, un code EAN ou une idée cadeau</span>
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                if (e.target.value.trim().length < 2) setOpen(false);
              }}
              onFocus={() => items.length && setOpen(true)}
              onKeyDown={(e) => {
                if (!showList) return;
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActive((a) => Math.min(items.length - 1, a + 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActive((a) => Math.max(-1, a - 1));
                } else if (e.key === "Escape") setOpen(false);
              }}
              role="combobox"
              aria-expanded={showList}
              aria-controls={listId}
              aria-autocomplete="list"
              autoComplete="off"
              placeholder="Produit, marque, EAN, lien d'une annonce ou « cadeau pour papa 40 € »"
              className={`w-full bg-transparent text-ink outline-none placeholder:text-brand-900/40 ${large ? "h-12 text-base sm:text-lg" : "h-10 text-sm"}`}
            />
          </label>
          {loading && <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" aria-hidden="true" />}
          <button className={`shrink-0 rounded-full bg-gradient-to-r from-brand-600 to-rose-brand font-bold text-white shadow-lg transition hover:brightness-110 active:scale-95 ${large ? "h-12 px-6 sm:px-8" : "h-10 px-5 text-sm"}`}>
            Comparer
          </button>
        </form>

        {showList && (
          <div id={listId} role="listbox" className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl bg-white text-left text-ink shadow-2xl ring-1 ring-brand-900/10">
            {items.length === 0 ? (
              <p className="px-4 py-5 text-sm text-brand-900/60">Aucun produit trouvé. Essayez un autre mot ou une description (« cadeau gaming ado »).</p>
            ) : (
              <>
                {items.map((p, i) => (
                  <Link
                    key={p.id}
                    href={`/produit/${p.id}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 transition ${i === active ? "bg-brand-50" : ""}`}
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-50">
                      {p.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.image} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-2xl">{p.emoji}</span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{p.title}</span>
                      <span className="block text-xs text-brand-900/55">
                        {p.offersCount > 1 ? `${p.offersCount} boutiques comparées` : `chez ${p.bestStoreName}`}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-[11px] text-brand-900/50">dès</span>
                      <span className={`block text-sm font-black ${p.discountPct > 0 ? "text-rose-brand" : ""}`}>{formatPrice(p.bestPrice)}</span>
                    </span>
                  </Link>
                ))}
                <button type="button" onClick={() => go(q)} className="block w-full border-t border-brand-900/5 bg-brand-50/60 px-4 py-3 text-left text-sm font-semibold text-brand-700 hover:bg-brand-50">
                  {total > 1 ? `Voir les ${total} résultats` : "Voir le résultat"} pour « {q.trim()} » →
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {large && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {EXAMPLES.map((ex) => (
            <button key={ex} type="button" onClick={() => go(ex)} className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white/90 ring-1 ring-white/20 backdrop-blur transition hover:bg-white/20 sm:text-sm">
              {ex}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
