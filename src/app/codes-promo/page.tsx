import type { Metadata } from "next";
import { getPromoCodes } from "@/lib/repo";
import { CopyCode } from "@/components/CopyCode";
import { formatDate, daysAgo } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Codes promo vérifiés", description: "Codes promo testés et datés pour les principales boutiques en ligne." };

export default function PromoCodesPage() {
  const codes = getPromoCodes();
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-black tracking-tight sm:text-4xl">🏷️ Codes promo vérifiés</h1>
      <p className="mt-2 max-w-2xl text-brand-900/60">Seuls les codes vérifiés par notre équipe sont publiés, avec leur date de vérification et d&apos;expiration.</p>
      {codes.length === 0 ? (
        <p className="mt-10 rounded-2xl bg-white p-10 text-center shadow-card">Aucun code vérifié en ce moment.</p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {codes.map((c) => (
            <div key={c.id} className="flex flex-col rounded-2xl bg-white p-5 shadow-card ring-1 ring-brand-900/5">
              <div className="flex items-center justify-between">
                <p className="font-bold">{c.storeName}</p>
                <span className="rounded-full bg-gradient-to-r from-brand-600 to-rose-brand px-3 py-1 text-sm font-black text-white">{c.discountLabel}</span>
              </div>
              <p className="mt-3 flex-1 text-sm text-brand-900/70">{c.description}</p>
              <div className="mt-4"><CopyCode code={c.code} /></div>
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-brand-900/50">
                {c.verifiedAt && <span className="font-semibold text-emerald-700">✓ Vérifié {daysAgo(c.verifiedAt) === 0 ? "aujourd'hui" : `il y a ${daysAgo(c.verifiedAt)} j`}</span>}
                {c.expiresAt && <span>Expire le {formatDate(c.expiresAt)}</span>}
                {c.isDemo && <span className="rounded bg-amber-100 px-1.5 font-semibold text-amber-800">Code fictif (démo)</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
