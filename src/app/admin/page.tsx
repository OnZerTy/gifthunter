import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";
import { addDays, todayISO } from "@/lib/pricing";
import { AdminTitle, Btn, Card } from "./ui";
import { syncNow } from "./actions";

export default async function AdminHome() {
  await requireAdmin();
  const db = getDb();
  const one = (sql: string, ...p: (string | number)[]) => (db.prepare(sql).get(...p) as { n: number }).n;
  const since7 = addDays(todayISO(), -7);
  const since30 = addDays(todayISO(), -30);
  const kpis = [
    ["Produits en ligne", one("SELECT COUNT(*) n FROM products WHERE hidden=0 AND offers_count>0")],
    ["Promos vérifiées", one("SELECT COUNT(*) n FROM products WHERE hidden=0 AND discount_pct>0")],
    ["Offres suivies", one("SELECT COUNT(*) n FROM offers")],
    ["Boutiques actives", one("SELECT COUNT(*) n FROM stores WHERE enabled=1")],
    ["Clics sortants (7 j)", one("SELECT COUNT(*) n FROM clicks WHERE at >= ?", since7)],
    ["Vues produits (total)", one("SELECT COALESCE(SUM(views),0) n FROM products")],
  ] as const;
  const byStore = db
    .prepare("SELECT s.name, s.color, COUNT(c.id) n FROM stores s LEFT JOIN clicks c ON c.store_id = s.id AND c.at >= ? GROUP BY s.id ORDER BY n DESC LIMIT 10")
    .all(since30) as { name: string; color: string; n: number }[];
  const maxStore = Math.max(1, ...byStore.map((s) => s.n));
  const topViewed = db.prepare("SELECT id, title, views, discount_pct FROM products ORDER BY views DESC LIMIT 8").all() as { id: string; title: string; views: number; discount_pct: number }[];
  const topClicked = db
    .prepare("SELECT p.id, p.title, COUNT(*) n FROM clicks c JOIN products p ON p.id = c.product_id WHERE c.at >= ? GROUP BY p.id ORDER BY n DESC LIMIT 8")
    .all(since30) as { id: string; title: string; n: number }[];
  const lastSync = db.prepare("SELECT at FROM sync_runs ORDER BY id DESC LIMIT 1").get() as { at: string } | undefined;
  const suspicious = one("SELECT COUNT(*) n FROM offers WHERE discount_pct >= 50 AND promo_status = 'auto'");

  return (
    <>
      <AdminTitle title="Tableau de bord" subtitle={lastSync ? `Dernière synchronisation : ${new Date(lastSync.at).toLocaleString("fr-FR")}` : "Aucune synchronisation lancée depuis l'admin"}>
        <form action={syncNow}><Btn>↻ Synchroniser les catalogues</Btn></form>
      </AdminTitle>
      {suspicious > 0 && (
        <Link href="/admin/promos?filter=suspect" className="mb-6 block rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          ⚠️ <strong>{suspicious}</strong> réductions de 50 % ou plus attendent une vérification manuelle →
        </Link>
      )}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map(([label, n]) => (
          <Card key={label}>
            <p className="text-xs font-semibold text-brand-900/55">{label}</p>
            <p className="mt-1 text-2xl font-black">{n.toLocaleString("fr-FR")}</p>
          </Card>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card>
          <h2 className="mb-4 font-bold">Clics par boutique (30 j)</h2>
          <div className="space-y-2.5">
            {byStore.map((s) => (
              <div key={s.name} className="text-sm">
                <div className="flex justify-between"><span>{s.name}</span><span className="font-semibold">{s.n}</span></div>
                <div className="mt-1 h-2 rounded-full bg-brand-50"><div className="h-2 rounded-full" style={{ width: `${(s.n / maxStore) * 100}%`, background: s.color }} /></div>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h2 className="mb-4 font-bold">Produits les plus cliqués (30 j)</h2>
          {topClicked.length === 0 ? <p className="text-sm text-brand-900/50">Pas encore de clic enregistré.</p> : (
            <ol className="space-y-2 text-sm">{topClicked.map((p) => <li key={p.id} className="flex justify-between gap-2"><Link href={`/produit/${p.id}`} className="truncate hover:text-brand-700">{p.title}</Link><span className="font-semibold">{p.n}</span></li>)}</ol>
          )}
        </Card>
        <Card>
          <h2 className="mb-4 font-bold">Produits les plus vus</h2>
          <ol className="space-y-2 text-sm">{topViewed.map((p) => <li key={p.id} className="flex justify-between gap-2"><Link href={`/produit/${p.id}`} className="truncate hover:text-brand-700">{p.title}</Link><span className="font-semibold">{p.views}</span></li>)}</ol>
        </Card>
      </div>
    </>
  );
}
