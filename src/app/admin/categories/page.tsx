import { requireAdmin } from "@/lib/admin-auth";
import { getCategories } from "@/lib/repo";
import { AdminTitle, Btn, Card, inputCls } from "../ui";
import { addCategory, deleteCategory, toggleCategory } from "../actions";

const KINDS: Record<string, string> = { audience: "Pour qui", occasion: "Occasion", style: "Style", sub: "Sous-catégorie" };

export default async function CategoriesAdmin() {
  await requireAdmin();
  const cats = getCategories(false);
  return (
    <>
      <AdminTitle title="Catégories" subtitle="Les catégories « Pour qui / Occasion / Style » filtrent sur les étiquettes produit ; les sous-catégories sur l'univers." />
      <Card>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-brand-900/50"><tr><th className="pb-2">Catégorie</th><th>Type</th><th>Identifiant</th><th></th></tr></thead>
          <tbody>
            {cats.map((c) => (
              <tr key={c.id} className={`border-t border-brand-900/5 ${c.enabled ? "" : "opacity-50"}`}>
                <td className="py-2">{c.emoji} {c.name}</td>
                <td>{KINDS[c.kind]}</td>
                <td className="font-mono text-xs">{c.id}</td>
                <td className="text-right">
                  <form className="inline-flex gap-1">
                    <Btn variant="ghost" formAction={toggleCategory.bind(null, c.id)}>{c.enabled ? "Masquer" : "Afficher"}</Btn>
                    <Btn variant="danger" formAction={deleteCategory.bind(null, c.id)}>Supprimer</Btn>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card className="mt-6">
        <h2 className="mb-3 font-bold">Ajouter une catégorie</h2>
        <form action={addCategory} className="flex flex-wrap items-end gap-3">
          <label><span className="text-xs font-semibold">Emoji</span><input name="emoji" defaultValue="🎁" className={`${inputCls} w-16`} /></label>
          <label className="flex-1"><span className="text-xs font-semibold">Nom</span><input name="name" required className={`${inputCls} w-full`} /></label>
          <label><span className="text-xs font-semibold">Type</span><select name="kind" className={inputCls}>{Object.entries(KINDS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label><span className="text-xs font-semibold">Ordre</span><input name="sort" defaultValue="100" className={`${inputCls} w-20`} /></label>
          <Btn type="submit" className="h-9">Ajouter</Btn>
        </form>
      </Card>
    </>
  );
}
