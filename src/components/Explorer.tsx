"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Category, SearchFilters, SearchResult, SortKey } from "@/lib/types";
import { filtersToQuery } from "@/lib/filters";
import { ProductCard, ProductCardSkeleton } from "./ProductCard";

type StoreLite = { id: string; name: string };

const SORT_LABELS: [SortKey, string][] = [
  ["deal", "Meilleures offres"],
  ["discount", "Plus grosse réduction"],
  ["price_asc", "Prix croissant"],
  ["price_desc", "Prix décroissant"],
  ["recent", "Promos les plus récentes"],
  ["new", "Nouveautés"],
  ["relevance", "Pertinence"],
];
const BUDGETS: [string, number | undefined, number | undefined][] = [
  ["< 10 €", undefined, 10],
  ["< 20 €", undefined, 20],
  ["20–50 €", 20, 50],
  ["50–100 €", 50, 100],
  ["> 100 €", 100, undefined],
];
const DISCOUNTS = [10, 20, 30, 50];

export function Explorer({
  initial,
  initialFilters,
  locked = {},
  stores,
  categories,
  showQuery = true,
  basePath,
}: {
  initial: SearchResult;
  initialFilters: SearchFilters;
  locked?: Partial<SearchFilters>;
  stores: StoreLite[];
  categories: Category[];
  showQuery?: boolean;
  basePath: string;
}) {
  const [filters, setFilters] = useState<SearchFilters>(initialFilters);
  const [qInput, setQInput] = useState(initialFilters.q ?? "");
  const [data, setData] = useState(initial);
  const [items, setItems] = useState(initial.items);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const first = useRef(true);
  const abort = useRef<AbortController | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  const lockedKey = JSON.stringify(locked);
  const query = useCallback(
    (f: SearchFilters, page: number) => {
      const qs = filtersToQuery({ ...f, ...(JSON.parse(lockedKey) as Partial<SearchFilters>) });
      return `/api/products?${qs}${qs ? "&" : ""}page=${page}`;
    },
    [lockedKey],
  );

  // Recherche sans rechargement : debounce + annulation des requêtes obsolètes + URL synchronisée.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(async () => {
      abort.current?.abort();
      const ctrl = new AbortController();
      abort.current = ctrl;
      setLoading(true);
      try {
        const res = await fetch(query(filters, 1), { signal: ctrl.signal });
        const json = (await res.json()) as SearchResult;
        setData(json);
        setItems(json.items);
        const qs = filtersToQuery(filters);
        window.history.replaceState(null, "", qs ? `${basePath}?${qs}` : basePath);
      } catch (e) {
        if ((e as Error).name !== "AbortError") console.error(e);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 220);
    return () => clearTimeout(t);
  }, [filters, query, basePath]);

  const hasMore = items.length < data.total;

  // Chargement progressif (scroll infini).
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting || loadingMore || loading) return;
        setLoadingMore(true);
        try {
          const next = Math.floor(items.length / data.pageSize) + 1;
          const res = await fetch(query(filters, next));
          const json = (await res.json()) as SearchResult;
          setItems((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            return [...prev, ...json.items.filter((p) => !seen.has(p.id))];
          });
        } finally {
          setLoadingMore(false);
        }
      },
      { rootMargin: "600px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, items.length, data.pageSize, filters, loading, loadingMore, query]);

  const set = (patch: Partial<SearchFilters>) => setFilters((f) => ({ ...f, ...patch, page: undefined }));
  const audiences = categories.filter((c) => c.kind === "audience");
  const occasions = categories.filter((c) => c.kind === "occasion" || c.kind === "style");
  const subs = categories.filter((c) => c.kind === "sub");
  const activeCount = [filters.min, filters.max, filters.store, filters.minDiscount, filters.audience, filters.occasion, filters.style, filters.sub, filters.onlyDeals || undefined, filters.newOnly || undefined].filter((v) => v !== undefined && v !== "").length;

  const panel = (
    <div className="space-y-6">
      <FilterBlock title="Budget">
        <div className="flex flex-wrap gap-2">
          {BUDGETS.map(([label, min, max]) => {
            const on = filters.min === min && filters.max === max;
            return (
              <Chip key={label} on={on} onClick={() => set(on ? { min: undefined, max: undefined } : { min, max })}>
                {label}
              </Chip>
            );
          })}
        </div>
        <div className="mt-3 flex items-center gap-2">
          <NumberInput label="Min" value={filters.min} onChange={(v) => set({ min: v })} />
          <span className="text-brand-900/40">–</span>
          <NumberInput label="Max" value={filters.max} onChange={(v) => set({ max: v })} />
        </div>
      </FilterBlock>

      {!locked.onlyDeals && (
        <FilterBlock title="Offres">
          <div className="flex flex-wrap gap-2">
            <Chip on={!!filters.onlyDeals} onClick={() => set({ onlyDeals: !filters.onlyDeals })}>🔥 En promo</Chip>
            <Chip on={!!filters.newOnly} onClick={() => set({ newOnly: !filters.newOnly })}>✨ Nouveautés</Chip>
          </div>
        </FilterBlock>
      )}

      <FilterBlock title="Réduction minimale">
        <div className="flex flex-wrap gap-2">
          {DISCOUNTS.map((d) => (
            <Chip key={d} on={filters.minDiscount === d} onClick={() => set({ minDiscount: filters.minDiscount === d ? undefined : d })}>
              -{d} % et +
            </Chip>
          ))}
        </div>
      </FilterBlock>

      <FilterBlock title="Boutique">
        <Select value={filters.store ?? ""} onChange={(v) => set({ store: v || undefined })} options={[["", "Toutes les boutiques"], ...stores.map((s) => [s.id, s.name] as [string, string])]} />
      </FilterBlock>

      {!locked.audience && (
        <FilterBlock title="Pour qui ?">
          <Select value={filters.audience ?? ""} onChange={(v) => set({ audience: v || undefined })} options={[["", "Tout le monde"], ...audiences.map((c) => [c.id, `${c.emoji} ${c.name.replace("Cadeaux pour ", "")}`] as [string, string])]} />
        </FilterBlock>
      )}
      {!locked.occasion && !locked.style && (
        <FilterBlock title="Occasion & style">
          <Select
            value={filters.occasion ?? filters.style ?? ""}
            onChange={(v) => {
              const c = occasions.find((o) => o.id === v);
              set(c?.kind === "style" ? { style: v, occasion: undefined } : { occasion: v || undefined, style: undefined });
            }}
            options={[["", "Toutes"], ...occasions.map((c) => [c.id, `${c.emoji} ${c.name.replace("Cadeaux ", "")}`] as [string, string])]}
          />
        </FilterBlock>
      )}
      {!locked.sub && (
        <FilterBlock title="Catégorie">
          <Select value={filters.sub ?? ""} onChange={(v) => set({ sub: v || undefined })} options={[["", "Toutes les catégories"], ...subs.map((c) => [c.id, `${c.emoji} ${c.name}`] as [string, string])]} />
        </FilterBlock>
      )}

      {activeCount > 0 && (
        <button
          onClick={() => setFilters({ q: filters.q, sort: filters.sort })}
          className="w-full rounded-full border border-brand-200 py-2 text-sm font-semibold text-brand-700 transition hover:bg-brand-50"
        >
          Réinitialiser les filtres
        </button>
      )}
    </div>
  );

  return (
    <div>
      {showQuery && (
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            set({ q: qInput.trim() || undefined, audience: undefined, occasion: undefined, style: undefined, sub: undefined, min: undefined, max: undefined, sort: undefined });
          }}
          className="mb-4 flex items-center gap-2 rounded-full bg-white p-1.5 shadow-card ring-1 ring-brand-900/5"
        >
          <svg className="ml-3 h-5 w-5 shrink-0 text-brand-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            placeholder="Ex. : un cadeau pour ma copine avec un budget de 30 €"
            aria-label="Rechercher un cadeau"
            className="h-11 flex-1 bg-transparent text-sm outline-none placeholder:text-brand-900/40 sm:text-base"
          />
          <button className="h-11 rounded-full bg-gradient-to-r from-brand-600 to-rose-brand px-6 text-sm font-bold text-white transition hover:brightness-110">Chercher</button>
        </form>
      )}

      {data.interpretation && data.interpretation.chips.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold text-brand-900/70">J&apos;ai compris :</span>
          {data.interpretation.chips.map((c) => (
            <span key={c} className="rounded-full bg-brand-100 px-3 py-1 font-medium text-brand-800">{c}</span>
          ))}
        </div>
      )}

      <div className="flex gap-8">
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl bg-white p-5 shadow-card ring-1 ring-brand-900/5">{panel}</div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-brand-900/60" aria-live="polite">
              {loading ? "Recherche…" : <><strong className="text-ink">{data.total}</strong> produit{data.total > 1 ? "s" : ""}</>}
            </p>
            <div className="flex items-center gap-2">
              <button onClick={() => setDrawer(true)} className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-4 py-2 text-sm font-semibold text-brand-800 lg:hidden">
                Filtres{activeCount > 0 && <span className="rounded-full bg-brand-600 px-1.5 text-xs text-white">{activeCount}</span>}
              </button>
              <label className="flex items-center gap-2 text-sm">
                <span className="hidden text-brand-900/60 sm:inline">Trier par</span>
                <select
                  value={filters.sort ?? (filters.q ? "relevance" : "deal")}
                  onChange={(e) => set({ sort: e.target.value as SortKey })}
                  className="h-10 rounded-full border border-brand-200 bg-white px-4 text-sm font-semibold text-brand-900 outline-none focus:border-brand-400"
                >
                  {SORT_LABELS.filter(([k]) => k !== "relevance" || filters.q).map(([k, l]) => (
                    <option key={k} value={k}>{l}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className={`transition-opacity duration-200 ${loading ? "opacity-50" : ""}`}>
            {items.length === 0 && !loading ? (
              <div className="rounded-2xl bg-white p-12 text-center shadow-card">
                <p className="text-4xl">🔍</p>
                <p className="mt-3 font-semibold">Aucun produit ne correspond.</p>
                <p className="mt-1 text-sm text-brand-900/60">Essayez d&apos;élargir le budget ou de retirer un filtre.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
                {items.map((p, i) => (
                  <div key={p.id} className="animate-fade-up" style={{ animationDelay: `${(i % 24) * 18}ms` }}>
                    <ProductCard p={p} priority={i < 4} />
                  </div>
                ))}
                {loadingMore && Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={`s${i}`} />)}
              </div>
            )}
            {hasMore && <div ref={sentinel} className="h-10" />}
          </div>
        </div>
      </div>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filtres">
          <div className="absolute inset-0 bg-brand-950/40 backdrop-blur-sm" onClick={() => setDrawer(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] animate-fade-up overflow-y-auto rounded-t-3xl bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-lg font-bold">Filtres</p>
              <button onClick={() => setDrawer(false)} className="rounded-full bg-brand-600 px-5 py-2 text-sm font-bold text-white">
                Voir {data.total} produits
              </button>
            </div>
            {panel}
          </div>
        </div>
      )}
    </div>
  );
}

function FilterBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-brand-900/50">{title}</p>
      {children}
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${on ? "bg-brand-600 text-white shadow-sm" : "bg-brand-50 text-brand-800 hover:bg-brand-100"}`}
    >
      {children}
    </button>
  );
}

function NumberInput({ label, value, onChange }: { label: string; value?: number; onChange: (v: number | undefined) => void }) {
  return (
    <label className="relative flex-1">
      <span className="sr-only">{label}</span>
      <input
        type="number"
        min={0}
        inputMode="decimal"
        placeholder={label}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
        className="h-10 w-full rounded-xl border border-brand-100 bg-brand-50/40 px-3 pr-7 text-sm outline-none focus:border-brand-400 focus:bg-white"
      />
      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-brand-900/40">€</span>
    </label>
  );
}

function Select({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 w-full rounded-xl border border-brand-100 bg-brand-50/40 px-3 text-sm outline-none focus:border-brand-400 focus:bg-white"
    >
      {options.map(([v, l]) => (
        <option key={v} value={v}>{l}</option>
      ))}
    </select>
  );
}
