/**
 * Calcul des réductions VÉRIFIÉES.
 *
 * Règle (alignée sur la directive Omnibus / article L112-1-1 du Code de la consommation) :
 * le prix de référence d'une réduction est le prix le plus bas pratiqué par la boutique
 * pendant les 30 jours qui précèdent la baisse. On ne s'appuie JAMAIS sur le « prix barré »
 * annoncé par le marchand : uniquement sur l'historique de prix que GiftHunter a relevé.
 *
 * Sans historique suffisant (au moins MIN_HISTORY_DAYS jours relevés avant la baisse),
 * aucune réduction n'est affichée.
 */
export const REFERENCE_WINDOW_DAYS = 30;
export const MIN_HISTORY_DAYS = 14;
export const MIN_DISCOUNT_PCT = 3; // en dessous, on n'affiche pas de badge promo

export interface PricePoint {
  date: string; // YYYY-MM-DD
  price: number;
}

export interface DiscountResult {
  refPrice: number | null;
  discountPct: number;
  priceSince: string; // date depuis laquelle le prix actuel est en vigueur
  historyDays: number;
}

export function computeDiscount(history: PricePoint[], currentPrice: number, today: string): DiscountResult {
  const pts = [...history].filter((p) => p.date <= today).sort((a, b) => a.date.localeCompare(b.date));
  if (pts.length === 0 || pts[pts.length - 1].date !== today) pts.push({ date: today, price: currentPrice });

  // Début de la période au prix actuel (on remonte tant que le prix est identique au prix actuel).
  let i = pts.length - 1;
  while (i > 0 && Math.abs(pts[i - 1].price - currentPrice) < 0.005) i--;
  const priceSince = pts[i].date;

  const historyDays = pts.length ? diffDays(pts[0].date, today) : 0;
  const before = pts.slice(0, i);
  if (before.length === 0) return { refPrice: null, discountPct: 0, priceSince, historyDays };

  const windowStart = addDays(priceSince, -REFERENCE_WINDOW_DAYS);
  const window = before.filter((p) => p.date >= windowStart);
  const coveredDays = diffDays(before[0].date, priceSince);
  if (window.length === 0 || coveredDays < MIN_HISTORY_DAYS) {
    return { refPrice: null, discountPct: 0, priceSince, historyDays };
  }

  const refPrice = Math.min(...window.map((p) => p.price));
  if (refPrice <= currentPrice) return { refPrice: null, discountPct: 0, priceSince, historyDays };

  const pct = Math.round(((refPrice - currentPrice) / refPrice) * 100);
  if (pct < MIN_DISCOUNT_PCT) return { refPrice: null, discountPct: 0, priceSince, historyDays };
  return { refPrice, discountPct: pct, priceSince, historyDays };
}

export function todayISO(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function diffDays(a: string, b: string): number {
  return Math.round((new Date(b + "T00:00:00Z").getTime() - new Date(a + "T00:00:00Z").getTime()) / 86_400_000);
}

/** Score « meilleure offre » : réduction vérifiée, fraîcheur, popularité. */
export function dealScore(discountPct: number, priceSince: string, today: string, popular: boolean, offersCount: number): number {
  if (discountPct <= 0) return popular ? 5 : 0;
  const freshness = Math.max(0, 14 - diffDays(priceSince, today)) / 14; // 1 si baisse du jour
  return discountPct * (1 + 0.5 * freshness) + (popular ? 8 : 0) + Math.min(offersCount, 4) * 2;
}
