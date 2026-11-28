import type { Category, Offer, ProductSummary, PromoCode, Store } from "./types";

type Row = Record<string, unknown>;

/** Pays de livraison de la boutique, déduit de son domaine (coolblue.be → BE). */
export function countryFromDomain(domain: string): string {
  const tld = domain.toLowerCase().split(".").pop() ?? "";
  return ["be", "de", "es", "it", "nl", "lu", "ch"].includes(tld) ? tld.toUpperCase() : "FR";
}

export function rowToStore(r: Row): Store {
  return {
    id: r.id as string,
    name: r.name as string,
    domain: r.domain as string,
    color: r.color as string,
    enabled: !!r.enabled,
    connector: r.connector as string,
    affiliateNetwork: r.affiliate_network as string,
    affiliateParam: r.affiliate_param as string,
    defaultShipping: r.default_shipping as number,
    freeShippingFrom: (r.free_shipping_from as number | null) ?? null,
    deliveryDays: r.delivery_days as number,
    notes: r.notes as string,
  };
}

export function rowToCategory(r: Row): Category {
  return { id: r.id as string, name: r.name as string, kind: r.kind as Category["kind"], emoji: r.emoji as string, sort: r.sort as number, enabled: !!r.enabled };
}

export function rowToSummary(r: Row): ProductSummary {
  return {
    id: r.id as string,
    title: r.title as string,
    brand: r.brand as string,
    image: (r.image as string | null) ?? null,
    emoji: r.emoji as string,
    sub: r.sub as string,
    tags: (r.tags as string).split("|").filter(Boolean),
    bestPrice: r.best_price as number,
    bestTotal: r.best_total as number,
    bestStoreId: r.best_store_id as string,
    bestStoreName: (r.store_name as string) ?? (r.best_store_id as string),
    bestOfferId: r.best_offer_id as string,
    refPrice: (r.ref_price as number | null) ?? null,
    discountPct: r.discount_pct as number,
    dealSince: (r.deal_since as string) ?? "",
    offersCount: r.offers_count as number,
    createdAt: r.created_at as string,
    featured: !!r.featured,
    popular: !!r.popular,
    isDemo: !!r.is_demo,
  };
}

export function rowToOffer(r: Row): Offer {
  return {
    id: r.id as string,
    productId: r.product_id as string,
    storeId: r.store_id as string,
    storeName: r.store_name as string,
    storeColor: r.store_color as string,
    storeCountry: countryFromDomain((r.store_domain as string | undefined) ?? ""),
    url: r.url as string,
    price: r.price as number,
    shipping: r.shipping as number,
    shippingKnown: r.shipping_known === undefined ? true : !!r.shipping_known,
    // Frais de port inconnus : total = prix seul (affiché « hors port »).
    total: Math.round(((r.price as number) + (r.shipping_known === 0 ? 0 : (r.shipping as number))) * 100) / 100,
    deliveryDays: r.delivery_days as number,
    inStock: !!r.in_stock,
    refPrice: (r.ref_price as number | null) ?? null,
    discountPct: r.discount_pct as number,
    priceSince: (r.price_since as string) ?? "",
    lastChecked: r.last_checked as string,
    historyDays: r.history_days as number,
  };
}

export function rowToPromo(r: Row): PromoCode {
  return {
    id: r.id as string,
    storeId: r.store_id as string,
    storeName: (r.store_name as string) ?? (r.store_id as string),
    code: r.code as string,
    description: r.description as string,
    discountLabel: r.discount_label as string,
    expiresAt: (r.expires_at as string | null) ?? null,
    verifiedAt: (r.verified_at as string | null) ?? null,
    isDemo: !!r.is_demo,
  };
}
