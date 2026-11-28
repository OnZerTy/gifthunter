import { requireAdmin } from "@/lib/admin-auth";
import { CONNECTORS } from "@/lib/connectors/registry";
import { getDb } from "@/lib/db";
import { AdminTitle, Btn, Card } from "../ui";
import { purgeDemo, reseedDemo, syncNow } from "../actions";

export default async function ConnectorsAdmin() {
  await requireAdmin();
  const runs = getDb().prepare("SELECT * FROM sync_runs ORDER BY id DESC LIMIT 40").all() as { id: number; at: string; store_id: string; connector: string; ok: number; message: string; items: number }[];
  const demoCount = (getDb().prepare("SELECT COUNT(*) n FROM products WHERE is_demo = 1").get() as { n: number }).n;
  return (
    <>
      <AdminTitle title="Connecteurs & synchronisation" subtitle="Chaque boutique est reliée à un connecteur (page Boutiques). Les identifiants se configurent par variables d'environnement, jamais en base.">
        <form action={syncNow}><Btn>↻ Lancer une synchronisation</Btn></form>
      </AdminTitle>
      <div className="grid gap-4 md:grid-cols-2">
        {CONNECTORS.map((c) => {
          const ok = c.isConfigured();
          return (
            <Card key={c.id}>
              <div className="flex items-center justify-between">
                <p className="font-bold">{c.label}</p>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${ok ? "bg-emerald-100 text-emerald-800" : "bg-stone-100 text-stone-600"}`}>{ok ? "Configuré" : "Non configuré"}</span>
              </div>
              <p className="mt-1 font-mono text-xs text-brand-900/50">id : {c.id}</p>
              {c.requiredEnv.length > 0 && <p className="mt-2 text-xs text-brand-900/70">Variables : <span className="font-mono">{c.requiredEnv.join(", ")}</span></p>}
            </Card>
          );
        })}
      </div>
      <Card className="mt-6">
        <h2 className="font-bold">Données de démonstration</h2>
        <p className="mt-1 text-sm text-brand-900/60">{demoCount} produits fictifs en base. Avant la mise en ligne : branchez les flux réels, définissez DEMO_MODE=false, puis purgez la démo.</p>
        <form className="mt-3 flex gap-2">
          <Btn variant="danger" formAction={purgeDemo}>Purger les données démo</Btn>
          <Btn variant="ghost" formAction={reseedDemo}>Régénérer la démo</Btn>
        </form>
      </Card>
      <Card className="mt-6 overflow-x-auto p-0">
        <table className="w-full min-w-[600px] text-sm">
          <thead className="bg-brand-50/60 text-left text-xs text-brand-900/60"><tr><th className="p-3">Date</th><th>Boutique</th><th>Connecteur</th><th>Produits</th><th>Résultat</th></tr></thead>
          <tbody>
            {runs.length === 0 && <tr><td colSpan={5} className="p-4 text-center text-brand-900/50">Aucune synchronisation enregistrée.</td></tr>}
            {runs.map((r) => (
              <tr key={r.id} className="border-t border-brand-900/5">
                <td className="p-3 text-xs">{new Date(r.at).toLocaleString("fr-FR")}</td>
                <td>{r.store_id}</td>
                <td className="font-mono text-xs">{r.connector}</td>
                <td>{r.items}</td>
                <td className={r.ok ? "text-emerald-700" : "text-rose-600"}>{r.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
