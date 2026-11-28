import type { MerchantConnector } from "./types";
import { demoConnector } from "./demo";
import { feedConnector } from "./feed";
import { ebayConnector } from "./ebay";
import { amazonConnector, aliexpressConnector, etsyConnector, temuConnector, sheinConnector } from "./official-apis";

/** Registre des connecteurs. Pour une nouvelle source : implémentez MerchantConnector et ajoutez-la ici. */
export const CONNECTORS: MerchantConnector[] = [
  demoConnector,
  feedConnector,
  ebayConnector,
  amazonConnector,
  aliexpressConnector,
  etsyConnector,
  temuConnector,
  sheinConnector,
];

export function getConnector(id: string): MerchantConnector | undefined {
  return CONNECTORS.find((c) => c.id === id);
}
