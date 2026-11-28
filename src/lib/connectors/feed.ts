import type { ConnectorProduct, Store } from "../types";
import { type MerchantConnector, ConnectorNotConfiguredError } from "./types";
import { guessSub } from "../search";

/**
 * Connecteur générique de FLUX PRODUITS (CSV) fournis par les réseaux d'affiliation
 * (Awin, Effiliation, Rakuten Advertising, TradeTracker, Daisycon…).
 *
 * Configuration par boutique via variables d'environnement :
 *   FEED_URL_<BOUTIQUE>        URL du flux CSV (fournie par le réseau, contient votre clé)
 *   FEED_MAPPING_<BOUTIQUE>    (optionnel) JSON de correspondance des colonnes
 *   FEED_DELIMITER_<BOUTIQUE>  (optionnel) séparateur, "," par défaut
 *
 * Mapping par défaut = noms de colonnes des flux Awin.
 * Important : on lit le prix de vente actuel (search_price). Le « prix barré » du marchand
 * (rrp_price) n'est PAS utilisé pour afficher une réduction : seules les baisses constatées
 * dans notre propre historique comptent.
 */
const DEFAULT_MAPPING = {
  id: "aw_product_id",
  title: "product_name",
  url: "aw_deep_link",
  image: "merchant_image_url",
  price: "search_price",
  shipping: "delivery_cost",
  gtin: "ean",
  brand: "brand_name",
  description: "description",
  category: "merchant_category",
  inStock: "in_stock",
};

export function parseCsv(text: string, delimiter = ","): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === delimiter) {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function num(v: string | undefined): number | null {
  if (!v) return null;
  const n = parseFloat(v.replace(",", ".").replace(/[^\d.]/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function feedRowsToProducts(rows: string[][], store: Store, mapping = DEFAULT_MAPPING): ConnectorProduct[] {
  const [header, ...data] = rows;
  if (!header) return [];
  const idx = (col: string) => header.indexOf(col);
  const get = (r: string[], key: keyof typeof DEFAULT_MAPPING) => {
    const i = idx(mapping[key]);
    return i >= 0 ? r[i]?.trim() : undefined;
  };
  const out: ConnectorProduct[] = [];
  for (const r of data) {
    const price = num(get(r, "price"));
    const title = get(r, "title");
    const url = get(r, "url");
    if (!price || !title || !url) continue; // on ignore toute ligne sans prix réel
    const stock = get(r, "inStock");
    out.push({
      externalId: `${store.id}-${get(r, "id") ?? url}`,
      storeId: store.id,
      title,
      brand: get(r, "brand"),
      description: get(r, "description"),
      image: get(r, "image") || null,
      gtin: get(r, "gtin") || null,
      url,
      price,
      shipping: num(get(r, "shipping")),
      inStock: stock === undefined ? true : !["0", "false", "no", "non"].includes(stock.toLowerCase()),
      sub: guessSub(`${title} ${get(r, "category") ?? ""}`),
      tags: [],
      isDemo: false,
    });
  }
  return out;
}

export const feedConnector: MerchantConnector = {
  id: "feed",
  label: "Flux produits CSV (réseau d'affiliation)",
  requiredEnv: ["FEED_URL_<BOUTIQUE>"],
  isConfigured: () => Object.keys(process.env).some((k) => k.startsWith("FEED_URL_")),
  async fetchProducts(store) {
    const key = store.id.toUpperCase().replace(/[^A-Z0-9]/g, "_");
    const url = process.env[`FEED_URL_${key}`];
    if (!url) throw new ConnectorNotConfiguredError("feed", [`FEED_URL_${key}`]);
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`Flux ${store.name} : HTTP ${res.status}`);
    const text = await res.text();
    const mappingEnv = process.env[`FEED_MAPPING_${key}`];
    const mapping = mappingEnv ? { ...DEFAULT_MAPPING, ...JSON.parse(mappingEnv) } : DEFAULT_MAPPING;
    return feedRowsToProducts(parseCsv(text, process.env[`FEED_DELIMITER_${key}`] ?? ","), store, mapping);
  },
};
