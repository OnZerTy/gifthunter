"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useSession } from "@/lib/auth-client";
import { applyAll, clearAll, onLocalChange, readAll, type UserData } from "@/lib/local-store";
import { mergeUserData } from "@/lib/merge-data";

/**
 * Synchronisation des données personnelles avec le compte connecté.
 * - Première connexion sur cet appareil : fusion navigateur + compte (sans doublons).
 * - Ensuite : chaque modification est envoyée au serveur (après 1,5 s de calme) ;
 *   à l'ouverture du site, la version du compte est chargée, sauf modification locale non envoyée.
 * - Déconnecté : tout reste dans le navigateur, comme avant.
 */

const SYNC_KEY = "gifthunter:sync";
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

// ---------- État affiché (« Sauvegardé à 14:32 ») ----------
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

async function push(data: UserData): Promise<boolean> {
  setStatus({ state: "saving" });
  try {
    const res = await fetch("/api/me/data", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    if (!res.ok) throw new Error(String(res.status));
    setStatus({ state: "saved", at: new Date().toISOString() });
    return true;
  } catch {
    setStatus({ state: "error" });
    return false;
  }
}

/** Envoie immédiatement les modifications en attente (avant une déconnexion). */
export async function flushSync(): Promise<void> {
  const s = readSync();
  if (s?.dirty && (await push(readAll()))) writeSync({ ...s, dirty: false });
}

/** À appeler après une déconnexion volontaire ou une suppression de compte. */
export function forgetLocalData() {
  writeSync(null);
  clearAll();
  setStatus({ state: "idle" });
}

export function CloudSync() {
  const { data: session, isPending } = useSession();
  const userId = session?.user.id ?? null;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Connexion / ouverture du site : chargement et fusion.
  useEffect(() => {
    if (isPending) return;
    if (!userId) {
      // Session expirée ou déconnexion depuis un autre onglet : on garde les données non envoyées.
      const s = readSync();
      if (s && !s.dirty) forgetLocalData();
      else if (s) writeSync(null);
      return;
    }
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/me/data", { cache: "no-store" });
      if (!res.ok || cancelled) return;
      const remote = (await res.json()) as UserData;
      const s = readSync();
      if (s?.userId !== userId) {
        const merged = mergeUserData(readAll(), remote);
        applyAll(merged);
        writeSync({ userId, dirty: true });
        if (await push(merged)) writeSync({ userId, dirty: false });
      } else if (s.dirty) {
        if (await push(readAll())) writeSync({ userId, dirty: false });
      } else {
        applyAll(remote);
        setStatus({ state: "saved", at: new Date().toISOString() });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, isPending]);

  // Modifications locales → envoi différé.
  useEffect(() => {
    if (!userId) return;
    const off = onLocalChange(() => {
      writeSync({ userId, dirty: true });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(async () => {
        if (await push(readAll())) {
          const s = readSync();
          if (s?.userId === userId) writeSync({ userId, dirty: false });
        }
      }, 1500);
    });
    return () => {
      off();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [userId]);

  return null;
}
