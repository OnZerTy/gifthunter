"use client";
import { useSyncExternalStore } from "react";

/**
 * Données personnelles : favoris, historique, alertes, listes cadeaux.
 * Toujours conservées dans le navigateur (localStorage). Si l'utilisateur est connecté à son compte,
 * CloudSync (src/components/CloudSync.tsx) les sauvegarde aussi sur le serveur et les synchronise.
 */
export interface FavoriteItem { id: string; addedAt: string; priceAtAdd: number }
export interface HistoryItem { id: string; viewedAt: string }
export interface AlertItem { id: string; title: string; createdAt: string; priceAtCreation: number; targetPrice: number | null; notifiedPrice?: number }

/** Élément d'une liste cadeaux : un lien de boutique collé, ou un produit du catalogue GiftHunter. */
export interface ListItem {
  id: string;
  kind: "link" | "product";
  url: string; // lien de l'annonce (ou fiche GiftHunter pour un produit du catalogue)
  productId?: string;
  title: string;
  image: string | null;
  storeName: string;
  price: number | null;
  currency: string | null;
  availability: "in_stock" | "out_of_stock" | "preorder" | null;
  gtin: string | null;
  addedAt: string;
  checkedAt: string; // date du dernier relevé de prix
  previousPrice?: number | null; // prix au relevé précédent, pour signaler une baisse ou une hausse
  note?: string;
}
export interface GiftList { id: string; name: string; emoji: string; createdAt: string; items: ListItem[] }

type Keys = { favorites: FavoriteItem[]; history: HistoryItem[]; alerts: AlertItem[]; lists: GiftList[] };
/** Ensemble des données personnelles, tel qu'il est sauvegardé dans le compte. */
export type UserData = Keys;
export const DATA_KEYS: (keyof Keys)[] = ["lists", "favorites", "history", "alerts"];
const PREFIX = "gifthunter:";
const EMPTY: never[] = [];
const cache = new Map<string, { raw: string | null; value: unknown }>();
const listeners = new Set<() => void>();
/** Écouteurs des modifications faites par l'utilisateur (pas celles venant du serveur). */
const changeListeners = new Set<() => void>();

function read<K extends keyof Keys>(key: K): Keys[K] {
  if (typeof window === "undefined") return EMPTY as Keys[K];
  const raw = window.localStorage.getItem(PREFIX + key);
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as Keys[K];
  let value: Keys[K];
  try {
    value = raw ? JSON.parse(raw) : (EMPTY as Keys[K]);
  } catch {
    value = EMPTY as Keys[K];
  }
  cache.set(key, { raw, value });
  return value;
}

export function write<K extends keyof Keys>(key: K, value: Keys[K], { fromServer = false } = {}) {
  window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  listeners.forEach((l) => l());
  if (!fromServer) changeListeners.forEach((l) => l());
}

export function onLocalChange(cb: () => void): () => void {
  changeListeners.add(cb);
  return () => changeListeners.delete(cb);
}

export function readAll(): UserData {
  return { lists: read("lists"), favorites: read("favorites"), history: read("history"), alerts: read("alerts") };
}

/** Remplace les données locales par celles du compte (sans déclencher de nouvel envoi). */
export function applyAll(data: UserData) {
  for (const k of DATA_KEYS) write(k, (data[k] ?? []) as never, { fromServer: true });
}

/** Efface les données personnelles de ce navigateur (déconnexion, suppression du compte). */
export function clearAll() {
  for (const k of DATA_KEYS) window.localStorage.removeItem(PREFIX + k);
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key?.startsWith(PREFIX) && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useLocal<K extends keyof Keys>(key: K): Keys[K] {
  return useSyncExternalStore(subscribe, () => read(key), () => EMPTY as Keys[K]);
}

export function toggleFavorite(id: string, price: number) {
  const list = read("favorites");
  if (list.some((f) => f.id === id)) write("favorites", list.filter((f) => f.id !== id));
  else write("favorites", [{ id, addedAt: new Date().toISOString(), priceAtAdd: price }, ...list]);
}

export function pushHistory(id: string) {
  const list = read("history").filter((h) => h.id !== id);
  write("history", [{ id, viewedAt: new Date().toISOString() }, ...list].slice(0, 60));
}

export function clearHistory() {
  write("history", []);
}

export function upsertAlert(a: AlertItem) {
  write("alerts", [a, ...read("alerts").filter((x) => x.id !== a.id)]);
}

export function removeAlert(id: string) {
  write("alerts", read("alerts").filter((x) => x.id !== id));
}

export function markAlertNotified(id: string, price: number) {
  write("alerts", read("alerts").map((x) => (x.id === id ? { ...x, notifiedPrice: price } : x)));
}

// ---------- Listes cadeaux ----------
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function readLists(): GiftList[] {
  return read("lists");
}

/** Crée la liste « Pour ma copine » si l'utilisateur n'a encore aucune liste. */
export function ensureDefaultList(): GiftList[] {
  const lists = read("lists");
  if (lists.length) return lists;
  const def: GiftList = { id: uid(), name: "Pour ma copine", emoji: "💝", createdAt: new Date().toISOString(), items: [] };
  write("lists", [def]);
  return [def];
}

export function createList(name: string, emoji = "🎁"): string {
  const list: GiftList = { id: uid(), name: name.trim().slice(0, 60) || "Ma liste", emoji, createdAt: new Date().toISOString(), items: [] };
  write("lists", [...read("lists"), list]);
  return list.id;
}

export function renameList(id: string, name: string, emoji?: string) {
  write("lists", read("lists").map((l) => (l.id === id ? { ...l, name: name.trim().slice(0, 60) || l.name, emoji: emoji ?? l.emoji } : l)));
}

export function deleteList(id: string) {
  write("lists", read("lists").filter((l) => l.id !== id));
}

export function addToList(listId: string, item: Omit<ListItem, "id" | "addedAt">): boolean {
  let added = false;
  write(
    "lists",
    read("lists").map((l) => {
      if (l.id !== listId) return l;
      // Pas de doublon : même produit GiftHunter ou même lien.
      if (l.items.some((x) => (item.productId ? x.productId === item.productId : x.url === item.url))) return l;
      added = true;
      return { ...l, items: [{ ...item, id: uid(), addedAt: new Date().toISOString() }, ...l.items] };
    }),
  );
  return added;
}

export function removeFromList(listId: string, itemId: string) {
  write("lists", read("lists").map((l) => (l.id === listId ? { ...l, items: l.items.filter((x) => x.id !== itemId) } : l)));
}

export function updateListItem(listId: string, itemId: string, patch: Partial<ListItem>) {
  write("lists", read("lists").map((l) => (l.id === listId ? { ...l, items: l.items.map((x) => (x.id === itemId ? { ...x, ...patch } : x)) } : l)));
}
