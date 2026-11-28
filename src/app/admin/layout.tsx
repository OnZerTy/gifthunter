import Link from "next/link";
import type { Metadata } from "next";
import { isAdmin } from "@/lib/admin-auth";
import { logout } from "./actions";

export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const NAV = [
  ["/admin", "📊 Tableau de bord"],
  ["/admin/produits", "📦 Produits"],
  ["/admin/promos", "✅ Vérifier les promos"],
  ["/admin/boutiques", "🛍️ Boutiques & affiliation"],
  ["/admin/categories", "🗂️ Catégories"],
  ["/admin/codes", "🏷️ Codes promo"],
  ["/admin/connecteurs", "🔌 Connecteurs & synchro"],
];

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const authed = await isAdmin();
  if (!authed) return <div className="min-h-[70vh] bg-brand-50/40">{children}</div>;
  return (
    <div className="mx-auto flex max-w-[1400px] gap-6 px-4 py-6 sm:px-6">
      <aside className="hidden w-60 shrink-0 md:block">
        <div className="sticky top-6 rounded-2xl bg-brand-950 p-4 text-white">
          <Link href="/" className="mb-4 block px-2 text-lg font-extrabold">Gift<span className="text-brand-300">Hunter</span> <span className="text-xs font-medium text-white/50">admin</span></Link>
          <nav className="grid gap-1">
            {NAV.map(([href, label]) => (
              <Link key={href} href={href} className="rounded-xl px-3 py-2 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white">{label}</Link>
            ))}
          </nav>
          <form action={logout} className="mt-4 border-t border-white/10 pt-3">
            <button className="w-full rounded-xl px-3 py-2 text-left text-sm text-white/60 hover:bg-white/10">Se déconnecter</button>
          </form>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <nav className="no-scrollbar mb-4 flex gap-2 overflow-x-auto md:hidden">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} className="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-semibold shadow-card">{label}</Link>
          ))}
        </nav>
        {children}
      </div>
    </div>
  );
}
