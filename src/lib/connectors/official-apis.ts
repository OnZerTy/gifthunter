import { type MerchantConnector, ConnectorNotConfiguredError, missingEnv } from "./types";

/**
 * Squelettes de connecteurs vers des API officielles qui exigent un compte validé.
 * Chacun refuse de tourner tant que ses identifiants ne sont pas fournis.
 * L'implémentation des appels (signature, pagination) se fait une fois l'accès obtenu,
 * en suivant la documentation fournie par le programme.
 */
function officialStub(id: string, label: string, requiredEnv: string[], doc: string): MerchantConnector {
  return {
    id,
    label,
    requiredEnv,
    isConfigured: () => missingEnv(requiredEnv).length === 0,
    async fetchProducts() {
      const missing = missingEnv(requiredEnv);
      if (missing.length) throw new ConnectorNotConfiguredError(id, missing);
      throw new Error(`Connecteur ${label} : identifiants présents, appels à implémenter selon ${doc}`);
    },
  };
}

export const amazonConnector = officialStub(
  "amazon-api",
  "Amazon Product Advertising API",
  ["AMAZON_ACCESS_KEY", "AMAZON_SECRET_KEY", "AMAZON_PARTNER_TAG"],
  "https://webservices.amazon.fr/paapi5/documentation/",
);

export const aliexpressConnector = officialStub(
  "aliexpress-api",
  "AliExpress Affiliate API",
  ["ALIEXPRESS_APP_KEY", "ALIEXPRESS_APP_SECRET", "ALIEXPRESS_TRACKING_ID"],
  "https://openservice.aliexpress.com/",
);

export const etsyConnector = officialStub(
  "etsy-api",
  "Etsy Open API v3",
  ["ETSY_API_KEY"],
  "https://developers.etsy.com/documentation/",
);

export const temuConnector = officialStub("temu-api", "Temu Affiliate", ["TEMU_AFFILIATE_KEY"], "la documentation du programme Temu Affiliate");
export const sheinConnector = officialStub("shein-api", "Shein Affiliate", ["SHEIN_AFFILIATE_KEY"], "la documentation du programme Shein Affiliate");
