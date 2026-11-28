import "server-only";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_CATEGORIES, DEFAULT_STORES } from "./catalog";
import { generateDemoCatalog } from "./connectors/demo";
import { ingest, recomputeAll } from "./sync";
import { rowToStore } from "./mappers";
import { addDays, todayISO } from "./pricing";

/**
 * Base de données SQLite (module natif node:sqlite, sans dépendance).
 * Le schéma est volontairement portable vers PostgreSQL pour la production
 * (voir README) : index sur les colonnes de tri/filtre, agrégats précalculés.
 */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS stores (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, domain TEXT NOT NULL, color TEXT NOT NULL DEFAULT '#7c3aed',
  enabled INTEGER NOT NULL DEFAULT 1, connector TEXT NOT NULL DEFAULT 'demo',
  affiliate_network TEXT NOT NULL DEFAULT '', affiliate_param TEXT NOT NULL DEFAULT '',
  default_shipping REAL NOT NULL DEFAULT 0, free_shipping_from REAL, delivery_days INTEGER NOT NULL DEFAULT 3,
  notes TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, emoji TEXT NOT NULL DEFAULT '🎁',
  sort INTEGER NOT NULL DEFAULT 100, enabled INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, brand TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '',
  image TEXT, emoji TEXT NOT NULL DEFAULT '🎁', gtin TEXT, sub TEXT NOT NULL DEFAULT 'gadgets', tags TEXT NOT NULL DEFAULT '|',
  search_text TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL,
  featured INTEGER NOT NULL DEFAULT 0, popular INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, is_demo INTEGER NOT NULL DEFAULT 0,
  best_price REAL, best_total REAL, best_store_id TEXT, best_offer_id TEXT, ref_price REAL,
  discount_pct INTEGER NOT NULL DEFAULT 0, deal_since TEXT, deal_score REAL NOT NULL DEFAULT 0, offers_count INTEGER NOT NULL DEFAULT 0,
  views INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_products_gtin ON products(gtin);
CREATE INDEX IF NOT EXISTS idx_products_sub ON products(sub);
CREATE INDEX IF NOT EXISTS idx_products_price ON products(best_price);
CREATE INDEX IF NOT EXISTS idx_products_discount ON products(discount_pct);
CREATE INDEX IF NOT EXISTS idx_products_score ON products(deal_score);
CREATE TABLE IF NOT EXISTS offers (
  id TEXT PRIMARY KEY, product_id TEXT NOT NULL, store_id TEXT NOT NULL, url TEXT NOT NULL,
  price REAL NOT NULL, shipping REAL NOT NULL DEFAULT 0, delivery_days INTEGER NOT NULL DEFAULT 3, in_stock INTEGER NOT NULL DEFAULT 1,
  ref_price REAL, discount_pct INTEGER NOT NULL DEFAULT 0, price_since TEXT, history_days INTEGER NOT NULL DEFAULT 0,
  promo_status TEXT NOT NULL DEFAULT 'auto', last_checked TEXT NOT NULL, is_demo INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_offers_product ON offers(product_id);
CREATE INDEX IF NOT EXISTS idx_offers_store ON offers(store_id);
CREATE TABLE IF NOT EXISTS price_history (
  offer_id TEXT NOT NULL, date TEXT NOT NULL, price REAL NOT NULL, PRIMARY KEY (offer_id, date)
);
CREATE TABLE IF NOT EXISTS promo_codes (
  id TEXT PRIMARY KEY, store_id TEXT NOT NULL, code TEXT NOT NULL, description TEXT NOT NULL,
  discount_label TEXT NOT NULL, expires_at TEXT, verified_at TEXT, is_demo INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS clicks (id INTEGER PRIMARY KEY AUTOINCREMENT, offer_id TEXT NOT NULL, store_id TEXT NOT NULL, product_id TEXT NOT NULL, at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_clicks_at ON clicks(at);
CREATE TABLE IF NOT EXISTS price_alerts (
  id TEXT PRIMARY KEY, product_id TEXT NOT NULL, email TEXT NOT NULL, target_price REAL, created_at TEXT NOT NULL,
  triggered_at TEXT, unsubscribed INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sync_runs (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, store_id TEXT, connector TEXT, ok INTEGER, message TEXT, items INTEGER);
`;

const g = globalThis as unknown as { __giftDb?: DatabaseSync };

export function getDb(): DatabaseSync {
  if (g.__giftDb) return g.__giftDb;
  const file = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "gifthunter.db");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = OFF;");
  db.exec(SCHEMA);
  migrate(db);
  g.__giftDb = db;
  seed(db);
  return db;
}

/** Migrations légères pour les bases créées avec une version antérieure du schéma. */
function migrate(db: DatabaseSync) {
  const cols = (db.prepare("PRAGMA table_info(offers)").all() as { name: string }[]).map((c) => c.name);
  // 0 = frais de port non fournis par la source (estimation boutique) → affiché « Livraison à vérifier ».
  if (!cols.includes("shipping_known")) db.exec("ALTER TABLE offers ADD COLUMN shipping_known INTEGER NOT NULL DEFAULT 1");
}

function seed(db: DatabaseSync) {
  const nStores = (db.prepare("SELECT COUNT(*) AS n FROM stores").get() as { n: number }).n;
  if (nStores === 0) {
    const ins = db.prepare(
      "INSERT INTO stores (id,name,domain,color,enabled,connector,affiliate_network,affiliate_param,default_shipping,free_shipping_from,delivery_days,notes) VALUES (?,?,?,?,1,?,?,'',?,?,?,?)",
    );
    for (const s of DEFAULT_STORES)
      ins.run(s.id, s.name, s.domain, s.color, s.connector, s.affiliateNetwork, s.defaultShipping, s.freeShippingFrom, s.deliveryDays, s.notes);
  }
  const nCats = (db.prepare("SELECT COUNT(*) AS n FROM categories").get() as { n: number }).n;
  if (nCats === 0) {
    const ins = db.prepare("INSERT INTO categories (id,name,kind,emoji,sort,enabled) VALUES (?,?,?,?,?,1)");
    for (const c of DEFAULT_CATEGORIES) ins.run(c.id, c.name, c.kind, c.emoji, c.sort);
  }
  const nProducts = (db.prepare("SELECT COUNT(*) AS n FROM products").get() as { n: number }).n;
  if (nProducts === 0 && process.env.DEMO_MODE !== "false") {
    seedDemo(db);
  }
}

export function seedDemo(db: DatabaseSync) {
  const stores = (db.prepare("SELECT * FROM stores").all() as Record<string, unknown>[]).map(rowToStore);
  const items = generateDemoCatalog(stores);
  ingest(db, items);
  recomputeAll(db);
  // Mises en avant initiales (modifiables depuis l'admin)
  db.exec("UPDATE products SET popular = 1 WHERE id IN (SELECT id FROM products ORDER BY offers_count DESC, deal_score DESC LIMIT 16)");
  db.exec("UPDATE products SET featured = 1 WHERE id IN (SELECT id FROM products WHERE discount_pct >= 20 ORDER BY deal_score DESC LIMIT 6)");
  recomputeAll(db);
  // Codes promo de démonstration (FICTIFS — signalés comme tels dans l'interface)
  const today = todayISO();
  const ins = db.prepare("INSERT OR REPLACE INTO promo_codes (id,store_id,code,description,discount_label,expires_at,verified_at,is_demo) VALUES (?,?,?,?,?,?,?,1)");
  const demoCodes: [string, string, string, string, number, number][] = [
    ["amazon", "DEMO-NOEL10", "Exemple : 10 € dès 50 € d'achat sur une sélection", "-10 €", 20, 1],
    ["fnac", "DEMO-FNAC5", "Exemple : 5 % sur les jeux de société", "-5 %", 12, 2],
    ["zalando", "DEMO-ZAL15", "Exemple : 15 % sur la première commande", "-15 %", 30, 0],
    ["etsy", "DEMO-ETSY", "Exemple : livraison offerte chez des créateurs participants", "Livraison offerte", 9, 3],
    ["cdiscount", "DEMO-CD20", "Exemple : 20 € dès 199 € en high-tech", "-20 €", 6, 1],
    ["aliexpress", "DEMO-ALI3", "Exemple : 3 € dès 25 €", "-3 €", 15, 5],
    ["laredoute", "DEMO-LR25", "Exemple : 25 % sur la déco", "-25 %", 4, 1],
    ["darty", "DEMO-DARTY", "Exemple : reprise de l'ancien appareil", "Reprise", 25, 10],
  ];
  demoCodes.forEach(([store, code, desc, label, exp, ver], i) =>
    ins.run(`demo-${i}`, store, code, desc, label, addDays(today, exp), addDays(today, -ver)),
  );
}
