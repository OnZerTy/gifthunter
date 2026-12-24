# GiftHunter – Le cadeau parfait, au meilleur prix

Site de recherche de cadeaux, comparateur de prix et agrégateur de promotions **vérifiées**.
Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · SQLite (`node:sqlite`, sans dépendance native).

## Démarrer

```bash
npm install
cp .env.example .env.local   # facultatif en local
npm run dev                  # http://localhost:3000
```

Node 22.5+ requis. Au premier lancement, la base `data/gifthunter.db` est créée et remplie avec le **catalogue de démonstration** (154 produits fictifs, 17 boutiques, historiques simulés, codes promo fictifs). Tout ce qui est fictif est marqué « Démo » dans l'interface et un bandeau le signale.

Admin : `/admin` — mot de passe `admin-demo` en développement, `ADMIN_PASSWORD` obligatoire en production.

## Ce qui est en place

| Zone | Contenu |
| --- | --- |
| Accueil | Bandeau + recherche intelligente, meilleures promos (bloc le plus visible), idées populaires, pépites < 10 €, < 20 €, tendances, promos exceptionnelles (≥ 35 %), nouveautés, boutiques |
| `/promos` | Toutes les promos, tri : meilleure offre, plus grosse réduction, prix ↑/↓, plus récentes, nouveautés ; filtres boutique, catégorie, budget, réduction minimale |
| `/recherche` | Langage naturel (« un cadeau pour ma copine avec un budget de 30 € » → femme + romantique + ≤ 30 €), filtres, sans rechargement, scroll infini |
| `/idees`, `/categories`, `/categorie/[slug]` | 16 catégories (personnes, occasions, styles) + 13 sous-catégories |
| `/produit/[id]` | Prix, prix de référence vérifié, comparatif multi-boutiques (prix total livré, délai, meilleur prix / plus rapide), historique des prix, favoris, alerte prix, partage |
| `/comparateur` | Produits disponibles dans plusieurs boutiques, comparés au prix livré |
| `/coups-de-coeur`, `/historique`, `/alertes` | Favoris, produits consultés, alertes de baisse de prix (stockés dans le navigateur uniquement) |
| `/selection-du-jour`, `/codes-promo` | Sélection quotidienne, codes promo datés (seuls les codes vérifiés sont publiés) |
| `/admin` | Statistiques (clics, vues), produits (à la une / populaire / masquer / supprimer), vérification des promos (valider / rejeter), boutiques & paramètres d'affiliation, catégories, codes promo, connecteurs & synchro, purge de la démo |
| SEO | Métadonnées par page, sitemap, robots, JSON-LD Product (hors démo), fiches démo en `noindex` |

## Règle anti-fausses promos

`src/lib/pricing.ts` : une réduction n'est affichée que si le prix actuel est inférieur au **prix le plus bas relevé par GiftHunter pendant les 30 jours précédant la baisse** (règle française des annonces de réduction), avec au moins 14 jours d'historique. Le « prix barré » du marchand n'est jamais utilisé. Une hausse artificielle suivie d'un retour au prix normal n'est pas une promo (le catalogue démo contient volontairement ce cas). L'admin peut en plus valider ou rejeter chaque réduction.

## Architecture des sources (`src/lib/connectors/`)

Chaque source implémente `MerchantConnector` (`fetchProducts(store)`) et s'enregistre dans `registry.ts`. Chaque boutique est reliée à un connecteur depuis l'admin.

- `demo.ts` : catalogue fictif (actif tant que `DEMO_MODE` ≠ `false`).
- `feed.ts` : **flux CSV des réseaux d'affiliation** (Awin, Effiliation, Rakuten Advertising, TradeTracker…). Mapping de colonnes Awin par défaut, configurable. C'est la voie la plus rapide pour la majorité des boutiques.
- `ebay.ts` : **API Browse eBay** + liens eBay Partner Network, implémenté.
- `official-apis.ts` : squelettes Amazon PA-API, AliExpress, Etsy, Temu, Shein ; ils refusent de tourner sans identifiants.

Synchronisation : bouton dans l'admin ou `POST /api/cron/sync` (en-tête `Authorization: Bearer $CRON_SECRET`) à planifier une fois par jour. Les offres sont rapprochées entre boutiques par EAN/GTIN, un point d'historique est enregistré par offre et par jour, puis réductions et agrégats sont recalculés.

**Ajouter une boutique** : admin → Boutiques → Ajouter, choisir le connecteur `feed`, puis définir `FEED_URL_<ID>` avec l'URL du flux fournie par le réseau.

## Programmes à rejoindre (inscriptions à faire par le propriétaire du site)

Les réseaux indiqués sont des pistes : chaque marchand choisit son réseau, à confirmer lors de l'inscription.

| Boutique | Programme / source | Remarques |
| --- | --- | --- |
| Amazon | Amazon Partenaires + Product Advertising API | API accessible après des ventes qualifiées |
| eBay | eBay Partner Network + developer.ebay.com | Connecteur prêt |
| AliExpress | AliExpress Portals (Affiliate API) | |
| Temu, Shein | Programmes d'affiliation propres | |
| Etsy | Programme d'affiliation Etsy + Open API v3 | |
| Fnac, Darty | Awin (flux produits) | |
| Cdiscount, Boulanger, Zalando, La Redoute, Carrefour | Réseau d'affiliation du marchand (Awin, Effiliation, Kwanko…) | Récupérer l'URL du flux CSV |
| Rakuten | Rakuten Advertising | |
| Veepee | Programme partenaires Veepee | Offres limitées dans le temps |
| Coolblue, MediaMarkt | Programmes partenaires | Vérifier la livraison et la disponibilité pour la France |

Lisez les conditions de chaque programme (affichage des prix, fraîcheur des données, usage des images, mentions « lien sponsorisé »).

## Mise en production

1. Brancher les sources réelles, puis `DEMO_MODE=false` et admin → Connecteurs → Purger les données démo.
2. Définir `ADMIN_PASSWORD`, `ADMIN_SECRET`, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`.
3. Hébergement avec disque persistant pour SQLite (VPS, Railway, Fly.io…). Pour des centaines de milliers d'offres ou plusieurs instances, migrer vers PostgreSQL : le schéma (`src/lib/db.ts`) est portable et les requêtes sont isolées dans `src/lib/repo.ts`.
4. Compléter les mentions légales et la page données personnelles.

## Contribuer et licence

Les contributions sont les bienvenues : voir [CONTRIBUTING.md](CONTRIBUTING.md).

Le code est publié sous [licence MIT](LICENSE). Les photos du catalogue de démonstration viennent d'Openverse et gardent leur propre licence, indiquée dans `src/lib/connectors/demo-images.json`. Les noms et marques des boutiques appartiennent à leurs propriétaires.
