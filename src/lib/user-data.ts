import "server-only";
import type { InStatement } from "@libsql/client";
import type { AlertItem, FavoriteItem, GiftList, HistoryItem, ListItem, UserData } from "./local-store";
import { ensureDataSchema, getUserDb } from "./user-db";

/**
 * Données personnelles d'un compte : listes cadeaux, coups de cœur, historique, alertes.
 * Toutes les requêtes sont filtrées par user_id (jamais fourni par le client : il vient de la session).
 */

const LIMITS = { lists: 50, itemsPerList: 300, favorites: 500, history: 60, alerts: 200 };

const str = (v: unknown, max: number): string | null => (typeof v === "string" ? v.slice(0, max) : null);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const iso = (v: unknown): string => {
  const s = str(v, 40);
  return s && !Number.isNaN(Date.parse(s)) ? s : new Date().toISOString();
};
const id = (v: unknown): string | null => {
  const s = str(v, 64);
  return s && /^[\w-]+$/.test(s) ? s : null;
};
const safeUrl = (v: unknown): string | null => {
  const s = str(v, 2048);
  if (!s) return null;
  if (s.startsWith("/produit/")) return s;
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
};

function cleanItem(v: unknown): ListItem | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const itemId = id(o.id);
  const url = safeUrl(o.url);
  if (!itemId || !url) return null;
  const availability = ["in_stock", "out_of_stock", "preorder"].includes(o.availability as string) ? (o.availability as ListItem["availability"]) : null;
  return {
    id: itemId,
    kind: o.kind === "product" ? "product" : "link",
    url,
    productId: id(o.productId) ?? undefined,
    title: str(o.title, 300) ?? "Sans titre",
    image: safeUrl(o.image),
    storeName: str(o.storeName, 100) ?? "",
    price: num(o.price),
    currency: str(o.currency, 3),
    availability,
    gtin: str(o.gtin, 14),
    addedAt: iso(o.addedAt),
    checkedAt: iso(o.checkedAt),
    previousPrice: num(o.previousPrice),
    note: str(o.note, 500) ?? undefined,
  };
}

/** Valide et borne les données envoyées par le navigateur. */
export function sanitizeUserData(raw: unknown): UserData {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const arr = (v: unknown) => (Array.isArray(v) ? v : []);
  const lists: GiftList[] = arr(o.lists)
    .slice(0, LIMITS.lists)
    .flatMap((l) => {
      const x = l as Record<string, unknown>;
      const listId = id(x?.id);
      if (!listId) return [];
      return [{
        id: listId,
        name: str(x.name, 60) || "Ma liste",
        emoji: str(x.emoji, 8) || "🎁",
        createdAt: iso(x.createdAt),
        items: arr(x.items).slice(0, LIMITS.itemsPerList).map(cleanItem).filter((i): i is ListItem => !!i),
      }];
    });
  const favorites: FavoriteItem[] = arr(o.favorites)
    .slice(0, LIMITS.favorites)
    .flatMap((f) => {
      const x = f as Record<string, unknown>;
      const pid = id(x?.id);
      return pid ? [{ id: pid, addedAt: iso(x.addedAt), priceAtAdd: num(x.priceAtAdd) ?? 0 }] : [];
    });
  const history: HistoryItem[] = arr(o.history)
    .slice(0, LIMITS.history)
    .flatMap((h) => {
      const x = h as Record<string, unknown>;
      const pid = id(x?.id);
      return pid ? [{ id: pid, viewedAt: iso(x.viewedAt) }] : [];
    });
  const alerts: AlertItem[] = arr(o.alerts)
    .slice(0, LIMITS.alerts)
    .flatMap((a) => {
      const x = a as Record<string, unknown>;
      const pid = id(x?.id);
      if (!pid) return [];
      const notified = num(x.notifiedPrice);
      return [{
        id: pid,
        title: str(x.title, 300) ?? "",
        createdAt: iso(x.createdAt),
        priceAtCreation: num(x.priceAtCreation) ?? 0,
        targetPrice: num(x.targetPrice),
        ...(notified !== null ? { notifiedPrice: notified } : {}),
      }];
    });
  // Pas de doublons d'identifiants.
  const uniq = <T extends { id: string }>(xs: T[]) => [...new Map(xs.map((x) => [x.id, x])).values()];
  return { lists: uniq(lists).map((l) => ({ ...l, items: uniq(l.items) })), favorites: uniq(favorites), history: uniq(history), alerts: uniq(alerts) };
}

export async function loadUserData(userId: string): Promise<UserData> {
  await ensureDataSchema();
  const db = getUserDb();
  const [lists, items, favs, hist, alerts] = await db.batch(
    [
      { sql: "SELECT id, name, emoji, created_at FROM user_lists WHERE user_id = ? ORDER BY position", args: [userId] },
      { sql: "SELECT list_id, data FROM list_items WHERE user_id = ? ORDER BY position", args: [userId] },
      { sql: "SELECT product_id, added_at, price_at_add FROM favorites WHERE user_id = ? ORDER BY added_at DESC", args: [userId] },
      { sql: "SELECT product_id, viewed_at FROM history WHERE user_id = ? ORDER BY viewed_at DESC", args: [userId] },
      { sql: "SELECT data FROM alerts WHERE user_id = ?", args: [userId] },
    ],
    "read",
  );
  const byList = new Map<string, ListItem[]>();
  for (const r of items.rows) {
    try {
      const it = JSON.parse(String(r.data)) as ListItem;
      const k = String(r.list_id);
      byList.set(k, [...(byList.get(k) ?? []), it]);
    } catch {
      /* ligne illisible ignorée */
    }
  }
  return {
    lists: lists.rows.map((r) => ({ id: String(r.id), name: String(r.name), emoji: String(r.emoji), createdAt: String(r.created_at), items: byList.get(String(r.id)) ?? [] })),
    favorites: favs.rows.map((r) => ({ id: String(r.product_id), addedAt: String(r.added_at), priceAtAdd: Number(r.price_at_add) })),
    history: hist.rows.map((r) => ({ id: String(r.product_id), viewedAt: String(r.viewed_at) })),
    alerts: alerts.rows.flatMap((r) => {
      try {
        return [JSON.parse(String(r.data)) as AlertItem];
      } catch {
        return [];
      }
    }),
  };
}

/** Remplace toutes les données du compte par celles fournies (en une seule transaction). */
export async function saveUserData(userId: string, data: UserData): Promise<void> {
  await ensureDataSchema();
  const stmts: InStatement[] = [
    { sql: "DELETE FROM list_items WHERE user_id = ?", args: [userId] },
    { sql: "DELETE FROM user_lists WHERE user_id = ?", args: [userId] },
    { sql: "DELETE FROM favorites WHERE user_id = ?", args: [userId] },
    { sql: "DELETE FROM history WHERE user_id = ?", args: [userId] },
    { sql: "DELETE FROM alerts WHERE user_id = ?", args: [userId] },
  ];
  data.lists.forEach((l, li) => {
    stmts.push({ sql: "INSERT INTO user_lists (user_id,id,name,emoji,created_at,position) VALUES (?,?,?,?,?,?)", args: [userId, l.id, l.name, l.emoji, l.createdAt, li] });
    l.items.forEach((it, ii) =>
      stmts.push({ sql: "INSERT INTO list_items (user_id,list_id,id,data,added_at,position) VALUES (?,?,?,?,?,?)", args: [userId, l.id, it.id, JSON.stringify(it), it.addedAt, ii] }),
    );
  });
  for (const f of data.favorites) stmts.push({ sql: "INSERT INTO favorites (user_id,product_id,added_at,price_at_add) VALUES (?,?,?,?)", args: [userId, f.id, f.addedAt, f.priceAtAdd] });
  for (const h of data.history) stmts.push({ sql: "INSERT INTO history (user_id,product_id,viewed_at) VALUES (?,?,?)", args: [userId, h.id, h.viewedAt] });
  for (const a of data.alerts) stmts.push({ sql: "INSERT INTO alerts (user_id,product_id,data) VALUES (?,?,?)", args: [userId, a.id, JSON.stringify(a)] });
  await getUserDb().batch(stmts, "write");
}

export async function deleteUserData(userId: string): Promise<void> {
  await ensureDataSchema();
  await getUserDb().batch(
    ["list_items", "user_lists", "favorites", "history", "alerts"].map((t) => ({ sql: `DELETE FROM ${t} WHERE user_id = ?`, args: [userId] })),
    "write",
  );
}
