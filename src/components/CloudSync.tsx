"use client";
import { useEffect, useSyncExternalStore } from "react";
import { useSession } from "@/lib/auth-client";
import { applyAll, clearAll, onLocalChange, readAll, type UserData } from "@/lib/local-store";
import { mergeUserData } from "@/lib/merge-data";

/**
 * Synchronisation des données personnelles avec le compte connecté.
 * Le SERVEUR est la source de vérité ; le navigateur n'en garde qu'une copie (cache).
 * - Première connexion sur cet appareil : fusion unique navigateur + compte (sans doublons).
 * - Chaque modification est envoyée au serveur presque aussitôt, avec nouvelles tentatives en cas d'échec.
 * - La version du compte est rechargée à l'ouverture, au retour sur l'onglet et toutes les 30 secondes :
 *   un ajout fait sur le téléphone apparaît sur l'ordinateur sans rien faire.
 * - Déconnecté : tout reste dans le navigateur, comme avant.
 */

const SYNC_KEY = "gifthunter:sync";
const PULL_EVERY_MS = 30_000;
const PUSH_DELAY_MS = 600;
const RETRY_MS = [3_000, 10_000, 30_000, 60_000];
type SyncState = { userId: string; dirty: boolean };

function readSync(): SyncState | null {
  try {
    return JSON.parse(localStorage.getItem(SYNC_KEY) ?? "null");
  } catch {
    return null;
  }
}
function writeSync(s: SyncState | null) {
  if (s) localStorage.setItem(SYNC_KEY, JSON.stringify(s));
  else localStorage.removeItem(SYNC_KEY);
}

// ---------- État affiché (« Synchronisé à 14:32 ») ----------
export type SyncStatus = { state: "idle" | "saving" | "saved" | "error"; at?: string };
let status: SyncStatus = { state: "idle" };
const statusListeners = new Set<() => void>();
function setStatus(s: SyncStatus) {
  status = s;
  statusListeners.forEach((l) => l());
}
export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (cb) => {
      statusListeners.add(cb);
      return () => statusListeners.delete(cb);
    },
    () => status,
    () => status,
  );
}

// ---------- Moteur de synchronisation (un seul par onglet) ----------
let currentUser: string | null = null;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let retryCount = 0;
let pushing: Promise<boolean> | null = null;

async function sendNow(): Promise<boolean> {
  const userId = currentUser;
  if (!userId) return false;
  if (pushing) return pushing;
  pushing = (async () => {
    setStatus({ state: "saving" });
    const data = readAll();
    try {
      const res = await fetch("/api/me/data", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error(String(res.status));
      // N'efface le marqueur que si rien n'a changé pendant l'envoi.
      if (currentUser === userId && JSON.stringify(readAll()) === JSON.stringify(data)) writeSync({ userId, dirty: false });
      retryCount = 0;
      setStatus({ state: "saved", at: new Date().toISOString() });
      return true;
    } catch {
      setStatus({ state: "error" });
      const wait = RETRY_MS[Math.min(retryCount++, RETRY_MS.length - 1)];
      schedulePush(wait);
      return false;
    } finally {
      pushing = null;
    }
  })();
  return pushing;
}

function schedulePush(delay = PUSH_DELAY_MS) {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushTimer = null;
    void sendNow().then((ok) => {
      // Une modification arrivée pendant l'envoi repart aussitôt.
      if (ok && readSync()?.dirty) schedulePush();
    });
  }, delay);
}

/** Recharge la version du compte (sauf si des modifications locales attendent d'être envoyées). */
async function pull(): Promise<void> {
  const userId = currentUser;
  if (!userId) return;
  const s = readSync();
  if (s?.userId === userId && s.dirty) {
    schedulePush(0);
    return;
  }
  try {
    const res = await fetch("/api/me/data", { cache: "no-store" });
    if (!res.ok || currentUser !== userId) return;
    const remote = (await res.json()) as UserData;
    const sync = readSync();
    if (sync?.userId !== userId) {
      // Première connexion sur cet appareil : fusion unique, puis envoi du résultat.
      applyAll(mergeUserData(readAll(), remote));
      writeSync({ userId, dirty: true });
      await sendNow();
      return;
    }
    if (sync.dirty) return; // une modification est arrivée pendant le chargement : elle sera envoyée
    if (JSON.stringify(remote) !== JSON.stringify(readAll())) applyAll(remote);
    setStatus({ state: "saved", at: new Date().toISOString() });
  } catch {
    /* hors ligne : nouvel essai au prochain déclenchement */
  }
}

/** Envoie immédiatement les modifications en attente (avant une déconnexion). */
export async function flushSync(): Promise<void> {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = null;
  if (readSync()?.dirty) await sendNow();
}

/** À appeler après une déconnexion volontaire ou une suppression de compte : vide la copie locale du compte. */
export function forgetLocalData() {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = null;
  currentUser = null;
  writeSync(null);
  clearAll();
  setStatus({ state: "idle" });
}

export function CloudSync() {
  const { data: session, isPending } = useSession();
  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (isPending) return;
    if (!userId) {
      // Session expirée ou déconnexion depuis un autre onglet : on vide la copie du compte,
      // sauf s'il reste des modifications non envoyées (elles restent alors dans le navigateur).
      currentUser = null;
      const s = readSync();
      if (s && !s.dirty) forgetLocalData();
      else if (s) writeSync(null);
      return;
    }
    currentUser = userId;
    void pull();

    const offChange = onLocalChange(() => {
      if (currentUser !== userId) return;
      writeSync({ userId, dirty: true });
      schedulePush();
    });
    const onVisible = () => document.visibilityState === "visible" && void pull();
    const onFocus = () => void pull();
    const onOnline = () => void pull();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onOnline);
    const interval = setInterval(() => document.visibilityState === "visible" && void pull(), PULL_EVERY_MS);
    // Fermeture de l'onglet : dernier envoi si nécessaire.
    const onHide = () => {
      if (readSync()?.dirty) navigator.sendBeacon?.("/api/me/data", new Blob([JSON.stringify(readAll())], { type: "application/json" }));
    };
    window.addEventListener("pagehide", onHide);

    return () => {
      offChange();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("pagehide", onHide);
      clearInterval(interval);
    };
  }, [userId, isPending]);

  return null;
}
