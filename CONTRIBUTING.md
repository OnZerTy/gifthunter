# Contribuer à GiftHunter

Merci de ton intérêt ! Les corrections, les idées et les nouveaux connecteurs de boutiques sont les bienvenus.

## Signaler un problème

Ouvre une *issue* avec :

- ce que tu as fait, ce que tu attendais et ce qui s'est passé ;
- la page concernée, ton navigateur et ta version de Node ;
- une capture d'écran si le problème est visuel.

Pour une faille de sécurité, ne publie pas les détails : ouvre une *issue* qui demande seulement un moyen de contact privé.

## Lancer le projet

Il faut Node 22.5 ou plus récent.

```bash
git clone https://github.com/OnZerTy/gifthunter.git
cd gifthunter
npm install
cp .env.example .env.local   # facultatif en local
npm run dev                  # http://localhost:3000
```

Au premier lancement, une base de démonstration est créée avec des produits fictifs. Aucune clé d'API n'est nécessaire.

## Proposer une modification

1. Pour un gros changement, ouvre d'abord une *issue* pour en discuter.
2. Fais un *fork*, puis crée une branche : `git checkout -b ma-modification`.
3. Garde une seule idée par *pull request*.
4. Vérifie que tout passe :

   ```bash
   npm run lint
   npm run build
   ```

5. Ouvre la *pull request* en expliquant quoi et pourquoi, avec une capture si l'interface change.

## Ajouter une source de produits

Chaque source implémente `MerchantConnector` et s'enregistre dans `src/lib/connectors/registry.ts`. Pour un flux CSV d'affiliation, `feed.ts` suffit souvent, sans nouveau code.

## Règles du projet

- **Pas de fausses promos.** Une réduction se calcule uniquement avec `src/lib/pricing.ts`. Le prix barré du marchand n'est jamais utilisé.
- **Les données fictives restent marquées « Démo ».**
- **Aucun secret dans le code.** Les clés vont dans `.env.local`, qui n'est pas publié. Une nouvelle variable s'ajoute, vide, dans `.env.example`.
- **Respecte les conditions des marchands** pour les prix, les images et les liens sponsorisés.

## Licence

En contribuant, tu acceptes que ton code soit publié sous la [licence MIT](LICENSE) du projet.
