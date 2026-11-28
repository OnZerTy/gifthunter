import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";
import { formatPrice, formatDate } from "@/lib/format";
import { AdminTitle, Btn, Card } from "../ui";
import { setPromoStatus } from "../actions";

const STATUS: Record<string, [string, string]> = {
  auto: ["Auto", "bg-brand-50 text-brand-800"],
  verified: ["Vérifiée", "bg-emerald-100 text-emerald-800"],
  rejected: ["Rejetée", "bg-rose-100 text-rose-800"],
};

export default async function PromosAdmin({ searchParams }: PageProps<"/admin/promos">) {
  await requireAdmin();
  const filter = (await searchParams).filter;
  const db = getDb();
  const where =
    filter === "suspect" ? "o.discount_pct >= 50 AND o.promo_status = 'auto'" : filter === "rejected" ? "o.promo_status = 'rejected'" : filter === "verified" ? "o.promo_status = 'verified'" : "(o.discount_pct > 0 OR o.promo_status = 'rejected')";
  const rows = db
    .prepare(
      `SELECT o.*, p.title, p.emoji, s.name store_name FROM offers o JOIN products p ON p.id = o.product_id JOIN stores s ON s.id = o.store_id
       WHERE ${where} ORDER BY o.discount_pct DESC LIMIT 200`,
    )
    .all() as Record<string, string & number>[];
  const minPrev = db.prepare("SELECT MIN(price) m, MAX(price) M FROM price_history WHERE offer_id = ? AND date < ?");
  const tabs: [string | undefined, string][] = [[undefined, "Toutes"], ["suspect", "⚠️ À vérifier (≥ 50 %)"], ["verified", "Vérifiées"], ["rejected", "Rejetées"]];
  return (
    <>
      <AdminTitle title="Vérification des promotions" subtitle="Les réductions sont calculées automatiquement sur l'historique relevé (plus bas prix des 30 jours avant la baisse). Vous pouvez confirmer ou rejeter une réduction." />
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map(([f, l]) => (
          <Link key={l} href={f ? `?filter=${f}` : "?"} className={`rounded-full px-4 py-2 text-sm font-semibold ${filter === f ? "bg-brand-600 text-white" : "bg-white shadow-card"}`}>{l}</Link>
        ))}
      </div>
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-brand-50/60 text-left text-xs text-brand-900/60"><tr><th className="p-3">Offre</th><th>Prix actuel</th><th>Prix de référence</th><th>Réduction</th><th>Depuis</th><th>Historique</th><th>Statut</th><th className="pr-3"></th></tr></thead>
          <tbody>
            {rows.map((o) => {
              const range = minPrev.get(o.id, o.price_since) as { m: number | null; M: number | null };
              const [label, cls] = STATUS[o.promo_status] ?? STATUS.auto;
              return (
                <tr key={o.id} className="border-t border-brand-900/5">
                  <td className="max-w-xs p-3"><Link href={`/produit/${o.product_id}`} className="font-semibold hover:text-brand-700">{o.emoji} {o.title}</Link><p className="text-xs text-brand-900/50">{o.store_name}</p></td>
                  <td className="font-bold">{formatPrice(o.price)}</td>
                  <td>{o.ref_price ? formatPrice(o.ref_price) : "—"}{range.M != null && <p className="text-xs text-brand-900/50">min {formatPrice(range.m!)} / max {formatPrice(range.M)}</p>}</td>
                  <td>{o.discount_pct > 0 ? <span className="font-bold text-rose-brand">-{o.discount_pct} %</span> : "—"}</td>
                  <td className="text-xs">{o.price_since ? formatDate(o.price_since) : "—"}</td>
                  <td className="text-xs">{o.history_days} j</td>
                  <td><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`}>{label}</span></td>
                  <td className="pr-3 text-right">
                    <form className="inline-flex gap-1">
                      <Btn variant="ghost" formAction={setPromoStatus.bind(null, o.id, "verified")}>Valider</Btn>
                      <Btn variant="danger" formAction={setPromoStatus.bind(null, o.id, "rejected")}>Rejeter</Btn>
                      {o.promo_status !== "auto" && <Btn variant="ghost" formAction={setPromoStatus.bind(null, o.id, "auto")}>Auto</Btn>}
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </>
  );
}
