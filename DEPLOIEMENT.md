# Mettre GiftHunter en ligne gratuitement (Render)

Durée : 15 à 20 minutes. Tout se fait à la souris, sans ligne de commande.

## Ce qu'il faut savoir sur l'offre gratuite de Render

- Le site **s'endort après ~15 minutes sans visite**. La visite suivante met 30 à 60 secondes à charger, ensuite tout est rapide.
- Le disque **n'est pas conservé** : à chaque redémarrage ou nouveau déploiement, la base démo est recréée automatiquement.
  Le site marche toujours, mais les changements faits dans l'admin et les statistiques de clics repartent de zéro.
  Les listes cadeaux, coups de cœur et alertes des visiteurs ne sont pas touchés (ils sont dans leur navigateur).
- Adresse gratuite du type `https://gifthunter.onrender.com`.

## Étape 1 – Mettre le code sur GitHub

1. Créez un compte sur <https://github.com> (gratuit).
2. Installez **GitHub Desktop** : <https://desktop.github.com>, puis connectez-vous avec votre compte GitHub.
3. Dans GitHub Desktop : **File → Add local repository…** → choisissez le dossier `C:\Users\PC\GiftHunter`.
   Il propose « create a repository » : cliquez dessus, puis **Create repository**.
4. Vérifiez la liste des fichiers à gauche : `node_modules`, `.next`, `data` et `data-backup-…` ne doivent **pas** y figurer
   (ils sont exclus par `.gitignore`). Aucun fichier `.env` non plus.
5. En bas à gauche, écrivez un résumé (ex. « Première version ») puis **Commit to main**.
6. Cliquez sur **Publish repository**. Vous pouvez cocher « Keep this code private » : Render sait lire les dépôts privés.

## Étape 2 – Créer le site sur Render

1. Créez un compte sur <https://render.com> en choisissant **« Sign in with GitHub »**.
2. Tableau de bord → **New + → Blueprint**.
3. Autorisez Render à accéder à votre dépôt `gifthunter`, puis sélectionnez-le.
   Render lit le fichier `render.yaml` et prépare tout seul le service « gifthunter » (offre Free).
4. Render demande les valeurs à saisir :
   - **ADMIN_PASSWORD** : le mot de passe de votre espace `/admin` (choisissez-en un solide, ne le partagez pas).
   - **NEXT_PUBLIC_SITE_URL** : mettez `https://gifthunter.onrender.com` (si Render vous attribue une autre adresse, corrigez-la ensuite dans **Environment**).
   - `ADMIN_SECRET` est généré automatiquement, `DEMO_MODE` vaut `true`.
5. Cliquez sur **Apply**. Le premier déploiement prend 3 à 5 minutes (onglet **Logs** pour suivre).
6. Ouvrez l'adresse affichée en haut de la page du service : le site est en ligne.

## Mettre à jour le site

Après chaque modification : GitHub Desktop → **Commit to main** → **Push origin**. Render redéploie automatiquement.

## En cas de problème

- **Build failed** : ouvrez **Logs**. Vérifiez que la version de Node affichée est 22 ou plus (elle est fixée par `.node-version`).
- **L'admin refuse de se connecter** : vérifiez `ADMIN_PASSWORD` dans **Environment**, puis **Manual Deploy → Deploy latest commit**.
- **Le site est lent au premier chargement** : c'est la mise en veille de l'offre gratuite, c'est normal.

## Avant d'annoncer le site publiquement

- Laissez le bandeau « Mode démonstration » tant que les prix sont fictifs.
- Complétez les mentions légales et la page **Données personnelles** (`src/app/confidentialite/page.tsx`) et **À propos** (`src/app/a-propos/page.tsx`) :
  nom ou raison sociale de l'éditeur, contact, hébergeur (Render Services, Inc.). C'est obligatoire en France.
- Avec de vraies boutiques et des liens d'affiliation, le site devient une activité commerciale : vérifiez que l'offre
  de votre hébergeur l'autorise, et pour garder les données de façon durable, passez à une offre avec disque persistant
  (ou une base de données hébergée).
