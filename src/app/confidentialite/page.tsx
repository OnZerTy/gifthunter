import type { Metadata } from "next";

export const metadata: Metadata = { title: "Données personnelles" };

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-black tracking-tight">Vos données personnelles</h1>
      <div className="mt-8 space-y-5 leading-relaxed text-brand-900/80">
        <p><strong>Favoris, historique et alertes</strong> sont stockés uniquement dans votre navigateur (stockage local). Ils ne sont pas envoyés à nos serveurs et disparaissent si vous videz les données du site.</p>
        <p><strong>Aucun cookie publicitaire</strong> n&apos;est déposé par GiftHunter. Lorsque vous cliquez sur « Voir l&apos;offre », nous comptons le clic de façon anonyme (offre, boutique, date) pour nos statistiques.</p>
        <p>En arrivant sur le site d&apos;une boutique, celle-ci (ou son réseau d&apos;affiliation) peut déposer ses propres cookies : reportez-vous à sa politique de confidentialité.</p>
        <p>L&apos;espace administrateur utilise un cookie de session strictement nécessaire, réservé à l&apos;équipe.</p>
        <p className="text-sm text-brand-900/60">Responsable de traitement, contact et mentions légales : à compléter avant la mise en ligne.</p>
      </div>
    </article>
  );
}
