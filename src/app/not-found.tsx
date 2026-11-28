import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-6xl">🎁</p>
      <h1 className="mt-4 text-2xl font-black">Ce cadeau s&apos;est envolé</h1>
      <p className="mt-2 text-brand-900/60">La page demandée n&apos;existe pas ou plus.</p>
      <Link href="/" className="mt-6 inline-block rounded-full bg-brand-600 px-6 py-3 text-sm font-bold text-white">Retour à l&apos;accueil</Link>
    </div>
  );
}
