import type { SearchFilters, SortKey } from "./types";

const SORTS: SortKey[] = ["deal", "discount", "price_asc", "price_desc", "recent", "new", "relevance"];

export function parseFilters(sp: URLSearchParams | Record<string, string | string[] | undefined>): SearchFilters {
  const get = (k: string): string | undefined => {
    if (sp instanceof URLSearchParams) return sp.get(k) ?? undefined;
    const v = sp[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const num = (k: string) => {
    const v = get(k);
    if (v === undefined || v === "") return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  };
  const sort = get("sort") as SortKey | undefined;
  const ids = get("ids");
  return {
    q: get("q")?.slice(0, 200) || undefined,
    audience: get("audience") || undefined,
    occasion: get("occasion") || undefined,
    style: get("style") || undefined,
    sub: get("sub") || undefined,
    store: get("store") || undefined,
    min: num("min"),
    max: num("max"),
    minDiscount: num("minDiscount"),
    onlyDeals: get("deals") === "1",
    newOnly: get("new") === "1",
    sort: sort && SORTS.includes(sort) ? sort : undefined,
    page: num("page"),
    pageSize: num("pageSize"),
    ids: ids ? ids.split(",").slice(0, 100) : undefined,
  };
}

export function filtersToQuery(f: SearchFilters): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.audience) p.set("audience", f.audience);
  if (f.occasion) p.set("occasion", f.occasion);
  if (f.style) p.set("style", f.style);
  if (f.sub) p.set("sub", f.sub);
  if (f.store) p.set("store", f.store);
  if (f.min !== undefined) p.set("min", String(f.min));
  if (f.max !== undefined) p.set("max", String(f.max));
  if (f.minDiscount) p.set("minDiscount", String(f.minDiscount));
  if (f.onlyDeals) p.set("deals", "1");
  if (f.newOnly) p.set("new", "1");
  if (f.sort) p.set("sort", f.sort);
  return p.toString();
}
