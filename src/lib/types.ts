export type CategoryKind = "audience" | "occasion" | "style" | "sub";

export interface Category {
  id: string; // slug
  name: string;
  kind: CategoryKind;
  emoji: string;
  sort: number;
  enabled: boolean;
}

export interface Store {
  id: string;
  name: string;
  domain: string;
  color: string;
  enabled: boolean;
  connector: string; // identifiant du connecteur (demo, feed, ebay, amazon-paapi…)
  affiliateNetwork: string;
  affiliateParam: string; // ex. "tag=monid-21" ajouté aux liens sortants
  defaultShipping: number;
  freeShippingFrom: number | null;
  deliveryDays: number;
  notes: string;
}

/** Produit tel que renvoyé par un connecteur marchand, avant enregistrement. */
export interface ConnectorProduct {
  externalId: string;
  storeId: string;
  title: string;
  brand?: string;
  description?: string;
  image?: string | null;
  gtin?: string | null; // EAN / GTIN : permet le rapprochement multi-boutiques
  url: string;
  price: number;
  shipping?: number | null;
  deliveryDays?: number | null;
  inStock?: boolean;
  sub?: string; // sous-catégorie GiftHunter
  tags?: string[]; // audiences, occasions, styles
  emoji?: string;
  isDemo: boolean;
  /** Historique fourni par la source (optionnel). Sinon l'historique est construit à chaque synchro. */
  history?: { date: string; price: number }[];
}

export interface Offer {
  id: string;
  productId: string;
  storeId: string;
  storeName: string;
  storeColor: string;
  storeCountry: string; // "FR", "BE"…
  url: string;
  price: number;
  shipping: number;
  shippingKnown: boolean; // false : frais non fournis par la source → « Livraison à vérifier »
  total: number;
  deliveryDays: number;
  inStock: boolean;
  refPrice: number | null; // prix de référence vérifié (plus bas prix des 30 jours précédant la baisse)
  discountPct: number; // 0 si aucune réduction vérifiée
  priceSince: string;
  lastChecked: string;
  historyDays: number;
}

export interface ProductSummary {
  id: string;
  title: string;
  brand: string;
  image: string | null;
  emoji: string;
  sub: string;
  tags: string[];
  bestPrice: number;
  bestTotal: number;
  bestStoreId: string;
  bestStoreName: string;
  bestOfferId: string;
  refPrice: number | null;
  discountPct: number;
  dealSince: string;
  offersCount: number;
  createdAt: string;
  featured: boolean;
  popular: boolean;
  isDemo: boolean;
}

export interface ProductDetail extends ProductSummary {
  description: string;
  gtin: string | null;
  offers: Offer[];
  history: { date: string; price: number; storeId: string }[];
}

export type SortKey = "deal" | "discount" | "price_asc" | "price_desc" | "recent" | "new" | "relevance";

export interface SearchFilters {
  q?: string;
  audience?: string;
  occasion?: string;
  style?: string;
  sub?: string;
  store?: string;
  min?: number;
  max?: number;
  minDiscount?: number;
  onlyDeals?: boolean;
  newOnly?: boolean;
  sort?: SortKey;
  page?: number;
  pageSize?: number;
  ids?: string[];
  gtin?: string; // code EAN / GTIN exact
}

export interface Interpretation {
  audience?: string;
  occasion?: string;
  style?: string;
  sub?: string;
  max?: number;
  min?: number;
  keywords: string[];
  chips: string[];
}

export interface SearchResult {
  items: ProductSummary[];
  total: number;
  page: number;
  pageSize: number;
  interpretation?: Interpretation;
}

/** Aperçu d'une annonce à partir de son lien (voir src/lib/link-preview.ts). */
export interface LinkPreview {
  url: string;
  finalUrl: string;
  domain: string;
  store: { id: string; name: string } | null;
  title: string | null;
  image: string | null;
  description: string | null;
  brand: string | null;
  gtin: string | null;
  price: number | null; // null = prix non disponible (jamais deviné)
  currency: string | null;
  availability: "in_stock" | "out_of_stock" | "preorder" | null;
  seller: string | null;
  source: "json-ld" | "open-graph" | "html";
  fetchedAt: string;
  blocked: boolean;
  message?: string;
  catalog: { id: string; title: string; bestPrice: number; bestStoreName: string; offersCount: number } | null;
}

export interface PromoCode {
  id: string;
  storeId: string;
  storeName: string;
  code: string;
  description: string;
  discountLabel: string;
  expiresAt: string | null;
  verifiedAt: string | null;
  isDemo: boolean;
}
