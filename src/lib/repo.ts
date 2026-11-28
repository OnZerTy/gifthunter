import "server-only";
import { getDb } from "./db";
import { rowToCategory, rowToOffer, rowToPromo, rowToStore, rowToSummary } from "./mappers";
import { interpretQuery } from "./search";
import { addDays, todayISO } from "./pricing";
import type { Category, ProductDetail, ProductSummary, PromoCode, SearchFilters, SearchResult, Store } from "./types";

const BASE_SELECT = `SELECT p.*, s.name AS store_name FROM products p LEFT JOIN stores s ON s.id = p.best_store_id`;
const VISIBLE = `p.hidden = 0 AND p.offers_count > 0`;

export function getStores(onlyEnabled = false): Store[] {
  const rows = getDb()
    .prepare(`SELECT * FROM stores ${onlyEnabled ? "WHERE enabled = 1" : ""} ORDER BY name`)
    .all() as Record<string, unknown>[];
  return rows.map(rowToStore);
}

export function getCategories(onlyEnabled = true): Category[] {
  const rows = getDb()
    .prepare(`SELECT * FROM categories ${onlyEnabled ? "WHERE enabled = 1" : ""} ORDER BY sort, name`)
    .all() as Record<string, unknown>[];
  return rows.map(rowToCategory);
}

export function getCategory(id: string): Category | undefined {
  const r = getDb().prepare("SELECT * FROM categories WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  return r ? rowToCategory(r) : undefined;
}

// ---------- Tolérance aux fautes de frappe ----------
// Vocabulaire de tous les mots du catalogue (titres, marques, catégories), recalculé toutes les 5 minutes.
let vocab: { at: number; words: string[] } | null = null;

function getVocabulary(): string[] {
  if (vocab && Date.now() - vocab.at < 5 * 60_000) return vocab.words;
  const rows = getDb().prepare(`SELECT p.search_text FROM products p WHERE ${VISIBLE}`).all() as { search_text: string }[];
  const set = new Set<string>();
  for (const r of rows) for (const w of r.search_text.split(/[^a-z0-9-]+/)) if (w.length >= 4) set.add(w);
  vocab = { at: Date.now(), words: [...set] };
  return vocab.words;
}

/** Distance de Levenshtein bornée : renvoie true si a et b diffèrent d'au plus une opération. */
function withinOneEdit(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (a.length < b.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

/**
 * Pour chaque mot-clé absent du catalogue (et d'au moins 5 lettres), ajoute les mots du catalogue
 * à une faute près (lettre en trop, en moins ou remplacée) : « enceite » → « enceinte », « tellescope » → « telescope ».
 * Les mots-clés sont combinés en OU dans la requête, donc les variantes élargissent la recherche.
 */
function expandKeywords(keywords: string[]): string[] {
  if (!keywords.length) return keywords;
  const words = getVocabulary();
  const out = new Set<string>();
  for (const k of keywords) {
    if (words.some((w) => w.includes(k))) {
      out.add(k);
      continue;
    }
    const near = k.length >= 5 ? words.filter((w) => withinOneEdit(k, w)) : [];
    if (near.length) near.slice(0, 5).forEach((w) => out.add(w));
    else out.add(k);
  }
  return [...out];
}

/** Produit correspondant exactement à un code EAN / GTIN (hors produits masqués). */
export function findProductIdByGtin(code: string): string | null {
  const r = getDb().prepare(`SELECT p.id FROM products p WHERE ${VISIBLE} AND p.gtin = ? LIMIT 1`).get(code) as { id: string } | undefined;
  return r?.id ?? null;
}

/** Une photo par catégorie (celle du produit le mieux noté qui en a une) pour la grille de l'accueil. */
export function getCategoryCovers(): Record<string, string> {
  const rows = getDb()
    .prepare(
      `SELECT p.sub, p.image FROM products p WHERE ${VISIBLE} AND p.image IS NOT NULL
       ORDER BY p.deal_score DESC`,
    )
    .all() as { sub: string; image: string }[];
  const out: Record<string, string> = {};
  for (const r of rows) out[r.sub] ??= r.image;
  return out;
}

function buildWhere(f: SearchFilters, keywords: string[]) {
  const where: string[] = [VISIBLE];
  const params: (string | number)[] = [];
  for (const tag of [f.audience, f.occasion, f.style]) {
    if (tag) {
      where.push("p.tags LIKE ?");
      params.push(`%|${tag}|%`);
    }
  }
  if (f.sub) {
    where.push("p.sub = ?");
    params.push(f.sub);
  }
  if (f.store) {
    where.push("EXISTS (SELECT 1 FROM offers o WHERE o.product_id = p.id AND o.store_id = ?)");
    params.push(f.store);
  }
  if (f.min !== undefined && !Number.isNaN(f.min)) {
    where.push("p.best_price >= ?");
    params.push(f.min);
  }
  if (f.max !== undefined && !Number.isNaN(f.max)) {
    where.push("p.best_price <= ?");
    params.push(f.max);
  }
  if (f.minDiscount) {
    where.push("p.discount_pct >= ?");
    params.push(f.minDiscount);
  }
  if (f.onlyDeals) where.push("p.discount_pct > 0");
  if (f.newOnly) {
    where.push("p.created_at >= ?");
    params.push(addDays(todayISO(), -14));
  }
  if (f.gtin) {
    where.push("p.gtin = ?");
    params.push(f.gtin);
  }
  if (f.ids?.length) {
    where.push(`p.id IN (${f.ids.map(() => "?").join(",")})`);
    params.push(...f.ids);
  }
  if (keywords.length) {
    where.push("(" + keywords.map(() => "p.search_text LIKE ?").join(" OR ") + ")");
    params.push(...keywords.map((k) => `%${k}%`));
  }
  return { where: where.join(" AND "), params };
}

function orderBy(sort: SearchFilters["sort"], keywords: string[]): { sql: string; params: string[] } {
  switch (sort) {
    case "discount":
      return { sql: "p.discount_pct DESC, p.deal_score DESC", params: [] };
    case "price_asc":
      return { sql: "p.best_price ASC", params: [] };
    case "price_desc":
      return { sql: "p.best_price DESC", params: [] };
    case "recent":
      return { sql: "(p.discount_pct > 0) DESC, p.deal_since DESC, p.discount_pct DESC", params: [] };
    case "new":
      return { sql: "p.created_at DESC, p.deal_score DESC", params: [] };
    case "relevance":
      if (keywords.length)
        return {
          sql: "(" + keywords.map(() => "(p.search_text LIKE ?)").join(" + ") + ") DESC, p.deal_score DESC",
          params: keywords.map((k) => `%${k}%`),
        };
      return { sql: "p.deal_score DESC, p.views DESC", params: [] };
    default:
      return { sql: "p.deal_score DESC, p.discount_pct DESC", params: [] };
  }
}

export function searchProducts(filters: SearchFilters): SearchResult {
  const db = getDb();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(60, filters.pageSize ?? 24);
  let f = { ...filters };
  let keywords: string[] = [];
  let interpretation: SearchResult["interpretation"];

  if (filters.q && filters.q.trim()) {
    const it = interpretQuery(filters.q);
    interpretation = it;
    f = {
      ...f,
      audience: f.audience ?? it.audience,
      occasion: f.occasion ?? it.occasion,
      style: f.style ?? it.style,
      sub: f.sub ?? it.sub,
      max: f.max ?? it.max,
      min: f.min ?? it.min,
    };
    keywords = expandKeywords(it.keywords);
    if (!f.sort || f.sort === "deal") f.sort = keywords.length ? "relevance" : f.sort;
    // Code EAN / GTIN saisi tel quel : recherche exacte sur le code.
    const code = filters.q.replace(/\s+/g, "");
    if (/^\d{8,14}$/.test(code)) {
      keywords = [];
      f = { ...filters, q: undefined, gtin: code };
      interpretation = undefined;
    }
  }

  const run = (kw: string[]) => {
    const { where, params } = buildWhere(f, kw);
    const total = (db.prepare(`SELECT COUNT(*) AS n FROM products p WHERE ${where}`).get(...params) as { n: number }).n;
    return { where, params, total };
  };
  let q = run(keywords);
  // Si les mots-clés libres ne donnent rien mais que les critères compris suffisent, on les relâche.
  if (q.total === 0 && keywords.length) {
    const relaxed = run([]);
    if (relaxed.total > 0 && (f.audience || f.occasion || f.style || f.sub || f.max)) {
      keywords = [];
      q = relaxed;
      if (interpretation) interpretation.keywords = [];
    }
  }
  const ord = orderBy(f.sort, keywords);
  const rows = db
    .prepare(`${BASE_SELECT} WHERE ${q.where} ORDER BY ${ord.sql} LIMIT ? OFFSET ?`)
    .all(...q.params, ...ord.params, pageSize, (page - 1) * pageSize) as Record<string, unknown>[];

  if (interpretation) {
    const cats = new Map(getCategories(false).map((c) => [c.id, c.name]));
    const chips: string[] = [];
    if (f.audience) chips.push(cats.get(f.audience) ?? f.audience);
    if (f.style) chips.push(cats.get(f.style) ?? f.style);
    if (f.occasion) chips.push(cats.get(f.occasion) ?? f.occasion);
    if (f.sub) chips.push(cats.get(f.sub) ?? f.sub);
    if (f.min !== undefined && f.max !== undefined) chips.push(`Entre ${f.min} € et ${f.max} €`);
    else if (f.max !== undefined) chips.push(`Jusqu'à ${f.max} €`);
    else if (f.min !== undefined) chips.push(`À partir de ${f.min} €`);
    for (const k of keywords) chips.push(`« ${k} »`);
    interpretation.chips = chips;
  }

  return { items: rows.map(rowToSummary), total: q.total, page, pageSize, interpretation };
}

export function listProducts(f: SearchFilters): ProductSummary[] {
  return searchProducts(f).items;
}

export function getProduct(id: string): ProductDetail | null {
  const db = getDb();
  const r = db.prepare(`${BASE_SELECT} WHERE p.id = ? AND p.hidden = 0`).get(id) as Record<string, unknown> | undefined;
  if (!r) return null;
  const offers = (
    db
      .prepare(
        `SELECT o.*, s.name AS store_name, s.color AS store_color, s.domain AS store_domain FROM offers o JOIN stores s ON s.id = o.store_id
         WHERE o.product_id = ? AND s.enabled = 1 ORDER BY o.in_stock DESC, (o.price + o.shipping) ASC`,
      )
      .all(id) as Record<string, unknown>[]
  ).map(rowToOffer);
  const history = db
    .prepare(
      `SELECT h.date, h.price, o.store_id AS storeId FROM price_history h JOIN offers o ON o.id = h.offer_id
       WHERE o.product_id = ? ORDER BY h.date`,
    )
    .all(id) as { date: string; price: number; storeId: string }[];
  return {
    ...rowToSummary(r),
    description: r.description as string,
    gtin: (r.gtin as string | null) ?? null,
    offers,
    history,
  };
}

export function getOffer(id: string) {
  return getDb()
    .prepare("SELECT o.*, s.affiliate_param, s.enabled FROM offers o JOIN stores s ON s.id = o.store_id WHERE o.id = ?")
    .get(id) as { id: string; url: string; store_id: string; product_id: string; affiliate_param: string; enabled: number } | undefined;
}

export function recordClick(offer: { id: string; store_id: string; product_id: string }) {
  getDb().prepare("INSERT INTO clicks (offer_id, store_id, product_id, at) VALUES (?,?,?,?)").run(offer.id, offer.store_id, offer.product_id, new Date().toISOString());
}

export function recordView(productId: string) {
  getDb().prepare("UPDATE products SET views = views + 1 WHERE id = ?").run(productId);
}

export function getSimilar(p: ProductSummary, limit = 8): ProductSummary[] {
  const rows = getDb()
    .prepare(`${BASE_SELECT} WHERE ${VISIBLE} AND p.sub = ? AND p.id != ? ORDER BY p.deal_score DESC LIMIT ?`)
    .all(p.sub, p.id, limit) as Record<string, unknown>[];
  return rows.map(rowToSummary);
}

export function getHomeSections() {
  const db = getDb();
  const q = (where: string, order: string, limit = 10, ...params: (string | number)[]) =>
    (db.prepare(`${BASE_SELECT} WHERE ${VISIBLE} AND ${where} ORDER BY ${order} LIMIT ?`).all(...params, limit) as Record<string, unknown>[]).map(rowToSummary);
  return {
    featured: q("p.featured = 1", "p.deal_score DESC", 6),
    bestDeals: q("p.discount_pct > 0", "p.deal_score DESC", 12),
    popular: q("1=1", "p.popular DESC, p.views DESC, p.offers_count DESC, p.deal_score DESC", 10),
    under10: q("p.best_price < 10", "p.discount_pct DESC, p.deal_score DESC", 10),
    under20: q("p.best_price < 20 AND p.best_price >= 10", "p.discount_pct DESC, p.deal_score DESC", 10),
    trending: q("p.tags LIKE '%|tendance|%'", "p.views DESC, p.deal_score DESC", 10),
    exceptional: q("p.discount_pct >= 35", "p.discount_pct DESC", 8),
    newest: q("1=1", "p.created_at DESC, p.deal_score DESC", 10),
  };
}

export function getDailySelection(limit = 12): ProductSummary[] {
  const today = todayISO();
  const rows = getDb()
    .prepare(`${BASE_SELECT} WHERE ${VISIBLE} AND p.discount_pct > 0 ORDER BY p.deal_score DESC LIMIT 60`)
    .all() as Record<string, unknown>[];
  // Rotation quotidienne déterministe parmi les 60 meilleures offres.
  const seed = parseInt(today.replace(/-/g, ""), 10);
  return rows
    .map((r, i) => ({ r, k: ((seed * (i + 7)) % 97) - i * 0.8 }))
    .sort((a, b) => b.k - a.k)
    .slice(0, limit)
    .map((x) => rowToSummary(x.r));
}

export function getMultiStoreProducts(limit = 24, q?: string): ProductSummary[] {
  if (q) return searchProducts({ q, pageSize: limit, sort: "relevance" }).items.filter((p) => p.offersCount > 1);
  const rows = getDb()
    .prepare(`${BASE_SELECT} WHERE ${VISIBLE} AND p.offers_count > 1 ORDER BY p.offers_count DESC, p.deal_score DESC LIMIT ?`)
    .all(limit) as Record<string, unknown>[];
  return rows.map(rowToSummary);
}

export function getOffersFor(productIds: string[]) {
  if (!productIds.length) return {};
  const rows = getDb()
    .prepare(
      `SELECT o.*, s.name AS store_name, s.color AS store_color, s.domain AS store_domain FROM offers o JOIN stores s ON s.id = o.store_id
       WHERE s.enabled = 1 AND o.product_id IN (${productIds.map(() => "?").join(",")}) ORDER BY (o.price + o.shipping) ASC`,
    )
    .all(...productIds) as Record<string, unknown>[];
  const out: Record<string, ReturnType<typeof rowToOffer>[]> = {};
  for (const r of rows) (out[r.product_id as string] ??= []).push(rowToOffer(r));
  return out;
}

export function getPromoCodes(includeUnverified = false): PromoCode[] {
  const rows = getDb()
    .prepare(
      `SELECT c.*, s.name AS store_name FROM promo_codes c LEFT JOIN stores s ON s.id = c.store_id
       WHERE (c.expires_at IS NULL OR c.expires_at >= ?) ${includeUnverified ? "" : "AND c.verified_at IS NOT NULL"}
       ORDER BY c.verified_at DESC`,
    )
    .all(todayISO()) as Record<string, unknown>[];
  return rows.map(rowToPromo);
}

export function countCatalog() {
  const db = getDb();
  const one = (sql: string) => (db.prepare(sql).get() as { n: number }).n;
  return {
    products: one("SELECT COUNT(*) AS n FROM products WHERE hidden = 0 AND offers_count > 0"),
    deals: one("SELECT COUNT(*) AS n FROM products WHERE hidden = 0 AND discount_pct > 0"),
    stores: one("SELECT COUNT(*) AS n FROM stores WHERE enabled = 1"),
    demo: one("SELECT COUNT(*) AS n FROM products WHERE is_demo = 1 AND hidden = 0") > 0,
  };
}
