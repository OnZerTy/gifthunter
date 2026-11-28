import type { GiftList, ListItem, UserData } from "./local-store";

/**
 * Fusion des données du navigateur avec celles du compte, à la première connexion sur un appareil.
 * Rien n'est perdu et rien n'est en double :
 * - listes : réunies par identifiant, ou par nom identique (ex. deux « Pour ma copine ») ;
 * - articles : un même produit GiftHunter ou un même lien n'apparaît qu'une fois par liste ;
 * - favoris / alertes : réunis par produit ; historique : la consultation la plus récente gagne.
 */
export function mergeUserData(local: UserData, remote: UserData): UserData {
  const lists: GiftList[] = remote.lists.map((l) => ({ ...l, items: [...l.items] }));
  for (const l of local.lists) {
    const target = lists.find((r) => r.id === l.id) ?? lists.find((r) => r.name.trim().toLowerCase() === l.name.trim().toLowerCase());
    if (!target) {
      lists.push({ ...l, items: [...l.items] });
      continue;
    }
    for (const it of l.items) if (!target.items.some((x) => sameItem(x, it))) target.items.push(it);
    target.items.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
  }

  const byId = <T extends { id: string }>(a: T[], b: T[]) => [...new Map([...b, ...a].map((x) => [x.id, x])).values()];
  const favorites = byId(local.favorites, remote.favorites).sort((a, b) => b.addedAt.localeCompare(a.addedAt));
  const alerts = byId(local.alerts, remote.alerts);
  const hist = new Map<string, string>();
  for (const h of [...remote.history, ...local.history]) if (!hist.has(h.id) || hist.get(h.id)! < h.viewedAt) hist.set(h.id, h.viewedAt);
  const history = [...hist.entries()].map(([id, viewedAt]) => ({ id, viewedAt })).sort((a, b) => b.viewedAt.localeCompare(a.viewedAt)).slice(0, 60);

  return { lists, favorites, history, alerts };
}

function sameItem(a: ListItem, b: ListItem): boolean {
  if (a.id === b.id) return true;
  if (a.productId || b.productId) return a.productId === b.productId;
  return a.url === b.url;
}
