import { requireAdmin } from "@/lib/admin-auth";
import { getPromoCodes, getStores } from "@/lib/repo";
import { formatDate } from "@/lib/format";
import { AdminTitle, Btn, Card, inputCls } from "../ui";
import { addPromoCode, deletePromoCode, verifyPromoCode } from "../actions";

export default async function CodesAdmin() {
  await requireAdmin();
  const codes = getPromoCodes(true);
  const stores = getStores();
  return (
    <>
      <AdminTitle title="Codes promo" subtitle="Seuls les codes avec une date de vérification apparaissent sur le site public. Re-vérifiez-les régulièrement." />
      <Card className="mb-6">
        <h2 className="mb-3 font-bold">Ajouter un code</h2>
        <form action={addPromoCode} className="grid items-end gap-3 md:grid-cols-6">
          <label><span className="text-xs font-semibold">Boutique</span><select name="store_id" className={`${inputCls} w-full`}>{stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          <label><span className="text-xs font-semibold">Code</span><input name="code" required className={`${inputCls} w-full font-mono`} /></label>
          <label><span className="text-xs font-semibold">Avantage</span><input name="discount_label" placeholder="-10 %" required className={`${inputCls} w-full`} /></label>
          <label className="md:col-span-2"><span className="text-xs font-semibold">Conditions</span><input name="description" required className={`${inputCls} w-full`} /></label>
          <label><span className="text-xs font-semibold">Expire le</span><input type="date" name="expires_at" className={`${inputCls} w-full`} /></label>
          <label className="flex items-center gap-2 text-sm md:col-span-5"><input type="checkbox" name="verified" defaultChecked /> J&apos;ai testé ce code aujourd&apos;hui</label>
          <Btn type="submit" className="h-9">Ajouter</Btn>
        </form>
      </Card>
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="bg-brand-50/60 text-left text-xs text-brand-900/60"><tr><th className="p-3">Boutique</th><th>Code</th><th>Avantage</th><th>Vérifié</th><th>Expire</th><th></th></tr></thead>
          <tbody>
            {codes.map((c) => (
              <tr key={c.id} className="border-t border-brand-900/5">
                <td className="p-3">{c.storeName}{c.isDemo && <span className="ml-2 rounded bg-amber-100 px-1 text-[10px] font-bold text-amber-800">DÉMO</span>}</td>
                <td className="font-mono font-bold">{c.code}</td>
                <td>{c.discountLabel}</td>
                <td className="text-xs">{c.verifiedAt ? formatDate(c.verifiedAt) : <span className="text-rose-600">non vérifié</span>}</td>
                <td className="text-xs">{c.expiresAt ? formatDate(c.expiresAt) : "—"}</td>
                <td className="pr-3 text-right"><form className="inline-flex gap-1"><Btn variant="ghost" formAction={verifyPromoCode.bind(null, c.id)}>Vérifié aujourd&apos;hui</Btn><Btn variant="danger" formAction={deletePromoCode.bind(null, c.id)}>Suppr.</Btn></form></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
