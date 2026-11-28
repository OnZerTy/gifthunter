import type { Metadata } from "next";
import { MIN_HISTORY_DAYS, REFERENCE_WINDOW_DAYS } from "@/lib/pricing";

export const metadata: Metadata = { title: "Comment nous vérifions les promotions" };

export default function HowPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Comment nous vérifions les promotions</h1>
      <div className="mt-8 space-y-6 leading-relaxed text-brand-900/80">
        <section>
          <h2 className="mb-2 text-xl font-bold text-ink">D&apos;où viennent les produits ?</h2>
          <p>Les produits, prix et images proviennent exclusivement de sources autorisées : API officielles des marchands et flux produits des programmes d&apos;affiliation. Nous ne recopions pas les sites des boutiques.</p>
        </section>
        <section>
          <h2 className="mb-2 text-xl font-bold text-ink">Une réduction, c&apos;est quoi pour nous ?</h2>
          <p>
            Nous relevons le prix de chaque offre tous les jours. Une réduction n&apos;est affichée que si le prix actuel est inférieur au <strong>prix le plus bas relevé pendant les {REFERENCE_WINDOW_DAYS} jours précédant la baisse</strong>, la règle qu&apos;impose la loi française aux annonces de réduction. Le « prix barré » annoncé par le marchand n&apos;est jamais repris tel quel.
          </p>
          <p className="mt-2">Sans au moins {MIN_HISTORY_DAYS} jours d&apos;historique, aucun badge promo n&apos;est affiché. Une hausse artificielle suivie d&apos;une « baisse » ne compte donc pas comme une promotion.</p>
        </section>
        <section>
          <h2 className="mb-2 text-xl font-bold text-ink">Le comparateur</h2>
          <p>Les offres d&apos;un même produit sont rapprochées par code EAN/GTIN. Elles sont classées au prix total (prix + livraison), avec le délai de livraison indiqué.</p>
        </section>
        <section>
          <h2 className="mb-2 text-xl font-bold text-ink">Liens d&apos;affiliation</h2>
          <p>Certains liens « Voir l&apos;offre » sont des liens d&apos;affiliation : la boutique peut nous verser une commission, sans surcoût pour vous. Cela n&apos;influence pas le classement, qui est basé sur le prix.</p>
        </section>
        <section className="rounded-2xl bg-amber-50 p-5 text-amber-900">
          <h2 className="mb-2 text-lg font-bold">Mode démonstration</h2>
          <p>Tant que les flux officiels ne sont pas branchés, le site tourne avec un catalogue fictif : produits génériques, prix et historiques simulés, codes promo inventés. Tout est marqué « Démo ».</p>
        </section>
      </div>
    </article>
  );
}
