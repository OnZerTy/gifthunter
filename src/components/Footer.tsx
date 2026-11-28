import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-brand-900/5 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-1">
          <p className="text-lg font-extrabold text-brand-950">
            Gift<span className="text-brand-600">Hunter</span>
          </p>
          <p className="mt-2 text-sm text-brand-900/60">Le cadeau parfait, au meilleur prix. Réductions calculées à partir des prix réellement relevés, jamais à partir de prix barrés invérifiables.</p>
        </div>
        <FooterCol title="Bons plans" links={[["/promos", "Les meilleures promos"], ["/selection-du-jour", "Sélection du jour"], ["/codes-promo", "Codes promo vérifiés"], ["/comparateur", "Comparateur de prix"]]} />
        <FooterCol title="Idées cadeaux" links={[["/categorie/femme", "Pour elle"], ["/categorie/homme", "Pour lui"], ["/categorie/enfants", "Pour les enfants"], ["/categorie/noel", "Cadeaux de Noël"]]} />
        <FooterCol title="GiftHunter" links={[["/a-propos", "À propos"], ["/#faq", "Questions fréquentes"], ["/comment-ca-marche", "Comment sont vérifiées les promos"], ["/confidentialite", "Données personnelles"], ["/coups-de-coeur", "Mes coups de cœur"]]} />
      </div>
      <div className="border-t border-brand-900/5 px-4 py-5 text-center text-xs leading-relaxed text-brand-900/50">
        <p>
          <strong>Liens d&apos;affiliation :</strong> certains liens « Voir l&apos;offre » rapportent une commission à GiftHunter si vous achetez, sans surcoût pour vous. Cela n&apos;influence jamais le classement des offres.
        </p>
        <p className="mt-1">Prix et disponibilités relevés chaque jour, susceptibles d&apos;évoluer chez le marchand. © {new Date().getFullYear()} GiftHunter</p>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="text-sm font-bold text-ink">{title}</p>
      <ul className="mt-3 space-y-2">
        {links.map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="text-sm text-brand-900/60 transition hover:text-brand-700">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
