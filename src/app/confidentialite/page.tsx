import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Données personnelles" };

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-black tracking-tight">Vos données personnelles</h1>
      <div className="mt-8 space-y-5 leading-relaxed text-brand-900/80">
        <h2 className="pt-2 text-xl font-bold text-ink">Sans compte</h2>
        <p>
          <strong>Favoris, historique, alertes et listes cadeaux</strong> sont stockés uniquement dans votre navigateur (stockage local). Ils ne sont pas envoyés à nos serveurs et disparaissent si vous
          videz les données du site.
        </p>

        <h2 className="pt-2 text-xl font-bold text-ink">Avec un compte</h2>
        <p>Si vous créez un compte, nous enregistrons :</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>votre adresse e-mail et le prénom ou pseudo choisi ; votre photo de profil si vous vous connectez avec Google ;</li>
          <li>votre mot de passe sous forme chiffrée irréversible (haché) : personne, pas même nous, ne peut le lire ;</li>
          <li>vos listes cadeaux, coups de cœur, alertes prix et les 60 derniers produits consultés ;</li>
          <li>vos sessions de connexion (date, adresse IP et navigateur), pour la sécurité du compte.</li>
        </ul>
        <p>
          <strong>Finalité :</strong> uniquement vous permettre de retrouver ces informations sur tous vos appareils. Elles ne sont ni vendues, ni utilisées pour de la publicité, ni partagées avec les
          boutiques. Base légale : exécution du service que vous demandez en créant un compte.
        </p>
        <p>
          <strong>Conservation :</strong> tant que le compte existe. Depuis <Link href="/compte" className="font-semibold text-brand-700 underline">Mon compte</Link>, vous pouvez à tout moment
          télécharger toutes vos données (fichier JSON) ou <strong>supprimer définitivement votre compte</strong> : toutes les données associées sont alors effacées. Vous pouvez aussi exercer vos droits
          d&apos;accès, de rectification et d&apos;opposition en nous contactant, et saisir la CNIL.
        </p>
        <p>
          <strong>Connexion avec Google :</strong> Google nous transmet seulement votre nom, votre adresse e-mail et votre photo de profil. Nous n&apos;avons accès à rien d&apos;autre dans votre compte
          Google.
        </p>
        <p>Les données des comptes sont hébergées par nos prestataires techniques (hébergeur du site et base de données), avec un accès protégé.</p>

        <h2 className="pt-2 text-xl font-bold text-ink">Cookies</h2>
        <p>
          <strong>Aucun cookie publicitaire</strong> n&apos;est déposé par GiftHunter. Seuls des cookies strictement nécessaires sont utilisés : la session de votre compte si vous êtes connecté, et celle
          de l&apos;espace administrateur. Lorsque vous cliquez sur « Voir l&apos;offre », nous comptons le clic de façon anonyme (offre, boutique, date) pour nos statistiques.
        </p>
        <p>En arrivant sur le site d&apos;une boutique, celle-ci (ou son réseau d&apos;affiliation) peut déposer ses propres cookies : reportez-vous à sa politique de confidentialité.</p>

        <h2 className="pt-2 text-xl font-bold text-ink">Liens collés dans « Mes listes »</h2>
        <p>Quand vous collez le lien d&apos;un produit, notre serveur ouvre cette page pour en lire le titre, la photo et le prix. Le lien n&apos;est conservé que si vous l&apos;ajoutez à une liste.</p>

        <p className="text-sm text-brand-900/60">Responsable de traitement, contact et mentions légales : à compléter avant la mise en ligne.</p>
      </div>
    </article>
  );
}
