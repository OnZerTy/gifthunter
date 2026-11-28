import type { DatabaseSync } from "node:sqlite";
import type { ConnectorProduct } from "./types";
import { computeDiscount, dealScore, todayISO } from "./pricing";
import { normalize } from "./format";
import { getConnector } from "./connectors/registry";
import { generateDemoCatalog } from "./connectors/demo";
import { rowToStore } from "./mappers";

function hash(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

/**
 * Enregistre les produits renvoyés par les connecteurs.
 * Rapprochement multi-boutiques par GTIN/EAN (fiable) : c'est ce qui alimente le comparateur.
 * Chaque passage ajoute un point d'historique de prix par offre et par jour.
 */
export function ingest(db: DatabaseSync, items: ConnectorProduct[]) {
  const today = todayISO();
  const now = new Date().toISOString();
  const byGtin = db.prepare("SELECT id FROM products WHERE gtin = ? LIMIT 1");
  const byOffer = db.prepare("SELECT product_id FROM offers WHERE id = ?");
  const insProduct = db.prepare(
    "INSERT INTO products (id,title,brand,description,image,emoji,gtin,sub,tags,search_text,created_at,is_demo) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
  );
  const updProduct = db.prepare("UPDATE products SET image = COALESCE(image, ?) WHERE id = ?");
  const upsertOffer = db.prepare(`INSERT INTO offers (id,product_id,store_id,url,price,shipping,shipping_known,delivery_days,in_stock,last_checked,is_demo)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET url=excluded.url, price=excluded.price, shipping=excluded.shipping, shipping_known=excluded.shipping_known,
      delivery_days=excluded.delivery_days, in_stock=excluded.in_stock, last_checked=excluded.last_checked`);
  const insHistory = db.prepare("INSERT OR REPLACE INTO price_history (offer_id,date,price) VALUES (?,?,?)");
  const storeRow = db.prepare("SELECT * FROM stores WHERE id = ?");

  db.exec("BEGIN");
  try {
    for (const it of items) {
      const store = storeRow.get(it.storeId) as Record<string, unknown> | undefined;
      if (!store) continue;
      let productId: string | undefined = (byOffer.get(it.externalId) as { product_id: string } | undefined)?.product_id;
      if (!productId && it.gtin) productId = (byGtin.get(it.gtin) as { id: string } | undefined)?.id;
      if (!productId) {
        productId = "p" + hash(it.gtin ?? it.externalId);
        const tags = "|" + [...new Set(it.tags ?? [])].join("|") + "|";
        const searchText = normalize([it.title, it.brand, it.sub, ...(it.tags ?? [])].filter(Boolean).join(" "));
        const createdAt = it.history?.length ? it.history.reduce((m, h) => (h.date < m ? h.date : m), today) : now;
        // Un produit peut être créé à l'identique par une autre boutique (même hash) : on ignore le doublon.
        try {
          insProduct.run(productId, it.title, it.brand ?? "", it.description ?? "", it.image ?? null, it.emoji ?? "🎁", it.gtin ?? null, it.sub ?? "gadgets", tags, searchText, createdAt, it.isDemo ? 1 : 0);
        } catch {
          /* déjà existant */
        }
      } else if (it.image) updProduct.run(it.image, productId);

      const shipping = it.shipping ?? (store.free_shipping_from !== null && it.price >= (store.free_shipping_from as number) ? 0 : (store.default_shipping as number));
      // Frais de port connus si la source les fournit (le catalogue démo les calcule lui-même).
      const shippingKnown = it.shipping != null || it.isDemo ? 1 : 0;
      upsertOffer.run(it.externalId, productId, it.storeId, it.url, it.price, shipping, shippingKnown, it.deliveryDays ?? (store.delivery_days as number), it.inStock === false ? 0 : 1, now, it.isDemo ? 1 : 0);
      for (const h of it.history ?? []) insHistory.run(it.externalId, h.date, h.price);
      insHistory.run(it.externalId, today, it.price);
    }
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

/** Recalcule réductions vérifiées et agrégats produits (meilleur prix, nombre d'offres, score). */
export function recomputeAll(db: DatabaseSync, productIds?: string[]) {
  const today = todayISO();
  const offers = (
    productIds
      ? db.prepare(`SELECT id, price, promo_status FROM offers WHERE product_id IN (${productIds.map(() => "?").join(",")})`).all(...productIds)
      : db.prepare("SELECT id, price, promo_status FROM offers").all()
  ) as { id: string; price: number; promo_status: string }[];
  const hist = db.prepare("SELECT date, price FROM price_history WHERE offer_id = ? ORDER BY date");
  const upd = db.prepare("UPDATE offers SET ref_price=?, discount_pct=?, price_since=?, history_days=? WHERE id=?");

  db.exec("BEGIN");
  try {
    for (const o of offers) {
      const h = hist.all(o.id) as { date: string; price: number }[];
      const d = computeDiscount(h, o.price, today);
      const rejected = o.promo_status === "rejected";
      upd.run(rejected ? null : d.refPrice, rejected ? 0 : d.discountPct, d.priceSince, d.historyDays, o.id);
    }
    const products = (
      productIds
        ? db.prepare(`SELECT id, popular FROM products WHERE id IN (${productIds.map(() => "?").join(",")})`).all(...productIds)
        : db.prepare("SELECT id, popular FROM products").all()
    ) as { id: string; popular: number }[];
    const prodOffers = db.prepare(
      "SELECT o.* FROM offers o JOIN stores s ON s.id = o.store_id WHERE o.product_id = ? AND s.enabled = 1 ORDER BY o.in_stock DESC, (o.price + o.shipping) ASC",
    );
    const updP = db.prepare(
      "UPDATE products SET best_price=?, best_total=?, best_store_id=?, best_offer_id=?, ref_price=?, discount_pct=?, deal_since=?, deal_score=?, offers_count=? WHERE id=?",
    );
    for (const p of products) {
      const os = prodOffers.all(p.id) as Record<string, number & string>[];
      if (os.length === 0) {
        updP.run(null, null, null, null, null, 0, null, 0, 0, p.id);
        continue;
      }
      const best = os[0];
      const score = dealScore(best.discount_pct, best.price_since, today, !!p.popular, os.length);
      updP.run(best.price, best.price + best.shipping, best.store_id, best.id, best.ref_price, best.discount_pct, best.price_since, score, os.length, p.id);
    }
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

export interface SyncReport {
  storeId: string;
  connector: string;
  ok: boolean;
  items: number;
  message: string;
}

/** Lance la synchronisation de toutes les boutiques actives (ou d'une seule). */
export async function runSync(db: DatabaseSync, onlyStore?: string): Promise<SyncReport[]> {
  const stores = (db.prepare("SELECT * FROM stores WHERE enabled = 1").all() as Record<string, unknown>[])
    .map(rowToStore)
    .filter((s) => !onlyStore || s.id === onlyStore);
  const reports: SyncReport[] = [];
  const log = db.prepare("INSERT INTO sync_runs (at,store_id,connector,ok,message,items) VALUES (?,?,?,?,?,?)");

  const demoStores = stores.filter((s) => s.connector === "demo");
  if (demoStores.length && process.env.DEMO_MODE !== "false") {
    const items = generateDemoCatalog(demoStores);
    // Les prix démo ne bougent pas d'un jour à l'autre : on ne réécrit pas l'historique simulé.
    ingest(db, items.map((i) => ({ ...i, history: undefined })));
    for (const s of demoStores) {
      const n = items.filter((i) => i.storeId === s.id).length;
      reports.push({ storeId: s.id, connector: "demo", ok: true, items: n, message: "Données de démonstration" });
    }
  }

  for (const store of stores.filter((s) => s.connector !== "demo")) {
    const connector = getConnector(store.connector);
    if (!connector) {
      reports.push({ storeId: store.id, connector: store.connector, ok: false, items: 0, message: "Connecteur inconnu" });
      continue;
    }
    try {
      const items = await connector.fetchProducts(store);
      ingest(db, items);
      reports.push({ storeId: store.id, connector: connector.id, ok: true, items: items.length, message: "OK" });
    } catch (e) {
      reports.push({ storeId: store.id, connector: connector.id, ok: false, items: 0, message: (e as Error).message });
    }
  }
  recomputeAll(db);
  const at = new Date().toISOString();
  for (const r of reports) log.run(at, r.storeId, r.connector, r.ok ? 1 : 0, r.message, r.items);
  return reports;
}
