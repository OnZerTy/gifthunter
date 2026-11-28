# Comptes utilisateurs : configuration

Les visiteurs peuvent créer un compte (e-mail + mot de passe, ou Google) pour retrouver leurs listes cadeaux,
coups de cœur, alertes et historique sur tous leurs appareils. Sans compte, tout reste dans le navigateur, comme avant.

- Code : `src/lib/auth.ts` (Better Auth), `src/lib/user-db.ts` (base des comptes), `src/lib/user-data.ts`,
  `src/components/CloudSync.tsx` (synchronisation), pages `/connexion` et `/compte`.
- Mots de passe hachés par Better Auth (scrypt), sessions en cookies httpOnly, 30 jours.
- Tentatives limitées : 5 connexions et 3 inscriptions par minute et par adresse IP.
- Export des données (JSON) et suppression du compte depuis `/compte` (RGPD).

## En local : rien à faire

`npm run dev` suffit. Les comptes sont stockés dans `data/users.db` (exclu de Git).
La connexion par e-mail fonctionne tout de suite. Le bouton Google n'apparaît qu'une fois les clés Google ajoutées.

## 1. Base Turso (gratuite) : indispensable en ligne

Sur l'offre gratuite de Render, le disque est effacé à chaque redémarrage : sans base externe, **tous les comptes
seraient perdus**. Turso héberge une base SQLite gratuitement.

1. Créez un compte sur <https://turso.tech> (« Sign up », possible avec GitHub).
2. Tableau de bord → **Databases → Create Database**. Nom : `gifthunter-users`, région : la plus proche (ex. Paris ou Francfort).
3. Ouvrez la base :
   - copiez l'**URL** (elle commence par `libsql://`) → ce sera `TURSO_DATABASE_URL` ;
   - **Create Token** (accès lecture + écriture, sans expiration) → copiez le jeton → ce sera `TURSO_AUTH_TOKEN`.
4. Les tables sont créées automatiquement au premier lancement du site.

## 2. Connexion avec Google (facultatif)

1. Allez sur <https://console.cloud.google.com> et créez un projet (ex. « GiftHunter »).
2. **API et services → Écran de consentement OAuth** (ou « Google Auth Platform ») :
   type **Externe**, nom de l'application « GiftHunter », votre e-mail d'assistance, puis enregistrez.
   Publiez l'application (« Publier ») pour que tout le monde puisse se connecter.
3. **API et services → Identifiants → Créer des identifiants → ID client OAuth** :
   - type d'application : **Application Web** ;
   - **Origines JavaScript autorisées** : `http://localhost:3000` et `https://gifthunter.onrender.com` ;
   - **URI de redirection autorisés** :
     - `http://localhost:3000/api/auth/callback/google`
     - `https://gifthunter.onrender.com/api/auth/callback/google`
   (remplacez `gifthunter.onrender.com` par l'adresse réelle de votre site si elle est différente).
4. Copiez l'**ID client** → `GOOGLE_CLIENT_ID` et le **code secret** → `GOOGLE_CLIENT_SECRET`.
5. En local, pour tester : créez un fichier `.env.local` (jamais envoyé sur GitHub) avec ces deux lignes, puis relancez `npm run dev`.

## 3. Variables à mettre dans Render

Render → service **gifthunter** → **Environment** → **Add Environment Variable** :

| Variable | Valeur |
| --- | --- |
| `BETTER_AUTH_SECRET` | générée automatiquement par le Blueprint ; sinon 32+ caractères aléatoires |
| `BETTER_AUTH_URL` | l'adresse du site, ex. `https://gifthunter.onrender.com` (sans `/` final) |
| `TURSO_DATABASE_URL` | l'URL `libsql://…` de l'étape 1 |
| `TURSO_AUTH_TOKEN` | le jeton de l'étape 1 |
| `GOOGLE_CLIENT_ID` | facultatif, étape 2 |
| `GOOGLE_CLIENT_SECRET` | facultatif, étape 2 |

Enregistrez : Render redéploie le site. Ne mettez jamais ces valeurs dans le code ni sur GitHub.

## Vérifier que tout marche

1. Ouvrez le site → **Se connecter** → **Créer un compte**.
2. Ajoutez un produit à « Pour ma copine », déconnectez-vous, reconnectez-vous (ou ouvrez le site sur votre téléphone) :
   la liste doit être là.
3. Dans les logs Render, le message « TURSO_DATABASE_URL absent » ne doit pas apparaître.
