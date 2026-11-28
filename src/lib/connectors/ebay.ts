import type { ConnectorProduct } from "../types";
import { type MerchantConnector, ConnectorNotConfiguredError, missingEnv } from "./types";
import { guessSub } from "../search";

/**
 * Connecteur eBay — API officielle « Browse » + eBay Partner Network (EPN).
 * Documentation : https://developer.ebay.com/api-docs/buy/browse/overview.html
 *
 *   EBAY_CLIENT_ID / EBAY_CLIENT_SECRET   identifiants d'application (developer.ebay.com)
 *   EBAY_CAMPAIGN_ID                      identifiant de campagne EPN (liens affiliés)
 *   EBAY_QUERIES                          (optionnel) requêtes séparées par « | »
 */
const REQUIRED = ["EBAY_CLIENT_ID", "EBAY_CLIENT_SECRET", "EBAY_CAMPAIGN_ID"];

let tokenCache: { token: string; exp: number } | null = null;

async function getToken(): Promise<string> {
  if (tokenCache && tokenCache.exp > Date.now() + 60_000) return tokenCache.token;
  const basic = Buffer.from(`${process.env.EBAY_CLIENT_ID}:${process.env.EBAY_CLIENT_SECRET}`).toString("base64");
  const res = await fetch("https://api.ebay.com/identity/v1/oauth2/token", {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope",
  });
  if (!res.ok) throw new Error(`eBay OAuth : HTTP ${res.status}`);
  const json = (await res.json()) as { access_token: string; expires_in: number };
  tokenCache = { token: json.access_token, exp: Date.now() + json.expires_in * 1000 };
  return json.access_token;
}

interface EbayItem {
  itemId: string;
  title: string;
  price?: { value: string; currency: string };
  image?: { imageUrl: string };
  itemAffiliateWebUrl?: string;
  itemWebUrl: string;
  shippingOptions?: { shippingCost?: { value: string } }[];
  epid?: string;
  gtin?: string;
}

export const ebayConnector: MerchantConnector = {
  id: "ebay",
  label: "eBay Browse API",
  requiredEnv: REQUIRED,
  isConfigured: () => missingEnv(REQUIRED).length === 0,
  async fetchProducts(store) {
    const missing = missingEnv(REQUIRED);
    if (missing.length) throw new ConnectorNotConfiguredError("ebay", missing);
    const token = await getToken();
    const queries = (process.env.EBAY_QUERIES ?? "idée cadeau|casque bluetooth|montre connectée|jeu de société").split("|");
    const out: ConnectorProduct[] = [];
    for (const q of queries) {
      const url = `https://api.ebay.com/buy/browse/v1/item_summary/search?q=${encodeURIComponent(q)}&limit=50&filter=buyingOptions:{FIXED_PRICE},itemLocationCountry:FR`;
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          "X-EBAY-C-MARKETPLACE-ID": "EBAY_FR",
          "X-EBAY-C-ENDUSERCTX": `affiliateCampaignId=${process.env.EBAY_CAMPAIGN_ID}`,
        },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`eBay Browse : HTTP ${res.status}`);
      const json = (await res.json()) as { itemSummaries?: EbayItem[] };
      for (const it of json.itemSummaries ?? []) {
        if (!it.price || it.price.currency !== "EUR") continue;
        out.push({
          externalId: `ebay-${it.itemId}`,
          storeId: store.id,
          title: it.title,
          image: it.image?.imageUrl ?? null,
          gtin: it.gtin ?? null,
          url: it.itemAffiliateWebUrl ?? it.itemWebUrl,
          price: parseFloat(it.price.value),
          shipping: it.shippingOptions?.[0]?.shippingCost ? parseFloat(it.shippingOptions[0].shippingCost.value) : null,
          sub: guessSub(it.title),
          tags: [],
          isDemo: false,
        });
      }
    }
    return out;
  },
};
