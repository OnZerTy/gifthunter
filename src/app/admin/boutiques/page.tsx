import { requireAdmin } from "@/lib/admin-auth";
import { getStores } from "@/lib/repo";
import { CONNECTORS } from "@/lib/connectors/registry";
import { getDb } from "@/lib/db";
import { AdminTitle, Btn, Card, inputCls } from "../ui";
import { addStore, deleteStore, saveStore, toggleStore } from "../actions";

export default async function StoresAdmin() {
  await requireAdmin();
  const stores = getStores();
  const counts = new Map((getDb().prepare("SELECT store_id, COUNT(*) n FROM offers GROUP BY store_id").all() as { store_id: string; n: number }[]).map((r) => [r.store_id, r.n]));
  return (
    <>
      <AdminTitle title="Boutiques & liens d'affiliation" subtitle="Le paramètre d'affiliation (ex. tag=monsite-21) est ajouté à chaque lien sortant /go/… de la boutique." />
      <div className="space-y-3">
        {stores.map((s) => (
          <Card key={s.id} className={s.enabled ? "" : "opacity-60"}>
            <form action={saveStore} className="grid items-end gap-3 md:grid-cols-6 xl:grid-cols-12">
              <input type="hidden" name="id" value={s.id} />
              <label className="xl:col-span-2"><span className="text-xs font-semibold">Nom</span><input name="name" defaultValue={s.name} className={`${inputCls} w-full`} /></label>
              <label className="xl:col-span-2"><span className="text-xs font-semibold">Domaine</span><input name="domain" defaultValue={s.domain} className={`${inputCls} w-full`} /></label>
              <label><span className="text-xs font-semibold">Couleur</span><input type="color" name="color" defaultValue={s.color} className="h-9 w-full rounded-lg border border-brand-100" /></label>
              <label className="xl:col-span-2"><span className="text-xs font-semibold">Connecteur</span>
                <select name="connector" defaultValue={s.connector} className={`${inputCls} w-full`}>{CONNECTORS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
              </label>
              <label className="xl:col-span-2"><span className="text-xs font-semibold">Paramètre d&apos;affiliation</span><input name="affiliate_param" defaultValue={s.affiliateParam} placeholder="tag=xxx" className={`${inputCls} w-full font-mono`} /></label>
              <label><span className="text-xs font-semibold">Port (€)</span><input name="default_shipping" defaultValue={s.defaultShipping} className={`${inputCls} w-full`} /></label>
              <label><span className="text-xs font-semibold">Franco (€)</span><input name="free_shipping_from" defaultValue={s.freeShippingFrom ?? ""} className={`${inputCls} w-full`} /></label>
              <label className="xl:col-span-3"><span className="text-xs font-semibold">Programme / réseau</span><input name="affiliate_network" defaultValue={s.affiliateNetwork} className={`${inputCls} w-full`} /></label>
              <label><span className="text-xs font-semibold">Délai (j)</span><input name="delivery_days" defaultValue={s.deliveryDays} className={`${inputCls} w-full`} /></label>
              <div className="flex flex-wrap items-center gap-2 xl:col-span-8">
                <Btn type="submit">Enregistrer</Btn>
                <Btn type="submit" variant="ghost" formAction={toggleStore.bind(null, s.id)}>{s.enabled ? "Désactiver" : "Activer"}</Btn>
                <Btn type="submit" variant="danger" formAction={deleteStore.bind(null, s.id)}>Supprimer</Btn>
                <span className="text-xs text-brand-900/50">{counts.get(s.id) ?? 0} offres{s.notes ? ` · ${s.notes}` : ""}</span>
              </div>
            </form>
          </Card>
        ))}
      </div>
      <Card className="mt-6">
        <h2 className="mb-3 font-bold">Ajouter une boutique</h2>
        <form action={addStore} className="grid items-end gap-3 md:grid-cols-6">
          <label className="md:col-span-2"><span className="text-xs font-semibold">Nom</span><input name="name" required className={`${inputCls} w-full`} /></label>
          <label><span className="text-xs font-semibold">Domaine</span><input name="domain" className={`${inputCls} w-full`} /></label>
          <label><span className="text-xs font-semibold">Connecteur</span><select name="connector" defaultValue="feed" className={`${inputCls} w-full`}>{CONNECTORS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
          <label><span className="text-xs font-semibold">Réseau</span><input name="affiliate_network" className={`${inputCls} w-full`} /></label>
          <Btn type="submit" className="h-9">Ajouter</Btn>
        </form>
      </Card>
    </>
  );
}
