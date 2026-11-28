import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "À propos",
  description: "GiftHunter compare les prix des cadeaux entre boutiques en ligne, livraison comprise, et ne publie que des promotions vérifiées.",
  alternates: { canonical: "/a-propos" },
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-black tracking-tight">À propos de GiftHunter</h1>
      <div className="mt-8 space-y-5 leading-relaxed text-brand-900/80">
        <p>
          <strong>GiftHunter est un comparateur de prix dédié aux cadeaux.</strong> Pour chaque produit, nous réunissons les offres de plusieurs boutiques en ligne sur une seule page, afin que vous voyiez en un coup d&apos;œil où il coûte le moins cher, livraison comprise.
        </p>
        <h2 className="pt-2 text-xl font-bold text-ink">D&apos;où viennent les prix ?</h2>
        <p>
          Les prix proviennent des API officielles des marchands et des flux produits fournis par leurs réseaux d&apos;affiliation. Ils sont relevés chaque jour. Un même produit vendu dans plusieurs boutiques est reconnu grâce à son code EAN.
        </p>
        <h2 className="pt-2 text-xl font-bold text-ink">Comment les offres sont-elles classées ?</h2>
        <p>
          Les offres en stock passent d&apos;abord, puis elles sont triées du prix total le plus bas au plus élevé (prix + frais de port). Aucune boutique ne peut payer pour être mieux placée.
        </p>
        <h2 className="pt-2 text-xl font-bold text-ink">Des promos vérifiées</h2>
        <p>
          Une réduction n&apos;est affichée que si le prix actuel est inférieur au prix le plus bas relevé par GiftHunter pendant les 30 jours précédant la baisse. <Link href="/comment-ca-marche" className="font-semibold text-brand-700 underline">En savoir plus</Link>.
        </p>
        <h2 className="pt-2 text-xl font-bold text-ink">Comment le site est-il financé ?</h2>
        <p>
          Certains liens « Voir l&apos;offre » sont des liens d&apos;affiliation : si vous achetez après avoir cliqué, la boutique peut nous verser une commission. Vous ne payez rien de plus, et cela n&apos;influence pas le classement.
        </p>
        <p className="text-sm text-brand-900/60">Éditeur, contact et mentions légales : à compléter avant la mise en ligne.</p>
      </div>
    </article>
  );
}
