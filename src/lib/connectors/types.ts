import type { ConnectorProduct, Store } from "../types";

/**
 * Interface commune à toutes les sources de catalogue.
 * Une source peut être une API officielle (Amazon PA-API, eBay Browse, AliExpress…),
 * un flux produits d'un réseau d'affiliation (Awin, Effiliation, Rakuten…) ou l'adaptateur de démonstration.
 */
export interface MerchantConnector {
  id: string;
  label: string;
  /** true si les identifiants nécessaires sont présents dans l'environnement. */
  isConfigured(): boolean;
  /** Variables d'environnement à renseigner pour activer le connecteur. */
  requiredEnv: string[];
  /** Récupère les produits de la boutique (ou de toutes les boutiques pour l'adaptateur démo). */
  fetchProducts(store: Store): Promise<ConnectorProduct[]>;
}

export class ConnectorNotConfiguredError extends Error {
  constructor(connector: string, missing: string[]) {
    super(`Connecteur « ${connector} » non configuré : variables manquantes ${missing.join(", ")}`);
  }
}

export function missingEnv(names: string[]): string[] {
  return names.filter((n) => !process.env[n]);
}
