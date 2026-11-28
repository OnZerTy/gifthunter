import Link from "next/link";

export function DemoBanner() {
  return (
    <div className="bg-amber-50 text-amber-900">
      <p className="mx-auto max-w-7xl px-4 py-2 text-center text-xs sm:px-6 sm:text-sm">
        <strong>Mode démonstration :</strong> les produits, prix et codes affichés sont fictifs, en attendant le branchement des flux officiels des boutiques.{" "}
        <Link href="/comment-ca-marche" className="font-semibold underline underline-offset-2">
          En savoir plus
        </Link>
      </p>
    </div>
  );
}
