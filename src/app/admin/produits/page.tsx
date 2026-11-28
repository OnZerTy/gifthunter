import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";
import { normalize, formatPrice } from "@/lib/format";
import { AdminTitle, Btn, Card, inputCls } from "../ui";
import { deleteProduct, toggleProductFlag } from "../actions";

export default async function ProductsAdmin({ searchParams }: PageProps<"/admin/produits">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const db = getDb();
  const where = q ? "WHERE p.search_text LIKE ?" : "";
  const params = q ? [`%${normalize(q)}%`] : [];
  const total = (db.prepare(`SELECT COUNT(*) n FROM products p ${where}`).get(...params) as { n: number }).n;
  const rows = db
    .prepare(`SELECT p.*, s.name store_name FROM products p LEFT JOIN stores s ON s.id = p.best_store_id ${where} ORDER BY p.featured DESC, p.deal_score DESC LIMIT 50 OFFSET ?`)
    .all(...params, (page - 1) * 50) as Record<string, string & number>[];
  const flag = (on: number, label: string) => <span className={on ? "font-bold text-brand-700" : "text-brand-900/40"}>{on ? "✓ " : ""}{label}</span>;
  return (
    <>
      <AdminTitle title="Produits" subtitle={`${total} produits. Mettez en avant, marquez comme populaires ou masquez.`}>
        <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Rechercher…" className={inputCls} /><Btn>Filtrer</Btn></form>
      </AdminTitle>
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="bg-brand-50/60 text-left text-xs text-brand-900/60"><tr><th className="p-3">Produit</th><th>Meilleur prix</th><th>Réduc.</th><th>Offres</th><th>Vues</th><th className="pr-3 text-right">Actions</th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className={`border-t border-brand-900/5 ${p.hidden ? "opacity-50" : ""}`}>
                <td className="max-w-xs p-3"><Link href={`/produit/${p.id}`} className="font-semibold hover:text-brand-700">{p.emoji} {p.title}</Link><p className="text-xs text-brand-900/50">{p.sub}{p.is_demo ? " · démo" : ""}</p></td>
                <td>{p.best_price != null ? formatPrice(p.best_price) : "—"}<p className="text-xs text-brand-900/50">{p.store_name}</p></td>
                <td>{p.discount_pct > 0 ? <span className="font-bold text-rose-brand">-{p.discount_pct} %</span> : "—"}</td>
                <td>{p.offers_count}</td>
                <td>{p.views}</td>
                <td className="pr-3 text-right">
                  <form className="inline-flex flex-wrap justify-end gap-1">
                    <Btn variant="ghost" formAction={toggleProductFlag.bind(null, p.id, "featured")}>{flag(p.featured, "À la une")}</Btn>
                    <Btn variant="ghost" formAction={toggleProductFlag.bind(null, p.id, "popular")}>{flag(p.popular, "Populaire")}</Btn>
                    <Btn variant="ghost" formAction={toggleProductFlag.bind(null, p.id, "hidden")}>{p.hidden ? "Afficher" : "Masquer"}</Btn>
                    <Btn variant="danger" formAction={deleteProduct.bind(null, p.id)}>Suppr.</Btn>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <div className="mt-4 flex justify-center gap-2 text-sm">
        {page > 1 && <Link className="rounded-full bg-white px-4 py-2 shadow-card" href={`?q=${encodeURIComponent(q)}&page=${page - 1}`}>← Précédent</Link>}
        {page * 50 < total && <Link className="rounded-full bg-white px-4 py-2 shadow-card" href={`?q=${encodeURIComponent(q)}&page=${page + 1}`}>Suivant →</Link>}
      </div>
    </>
  );
}
