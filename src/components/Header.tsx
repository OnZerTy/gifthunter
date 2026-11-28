"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useLocal } from "@/lib/local-store";
import { UserMenu } from "./UserMenu";

const NAV = [
  { href: "/", label: "Accueil" },
  { href: "/promos", label: "Promotions" },
  { href: "/idees", label: "Idées cadeaux" },
  { href: "/categories", label: "Catégories" },
  { href: "/comparateur", label: "Comparateur" },
  { href: "/listes", label: "💝 Mes listes" },
];

/** Un lien collé dans la recherche ouvre son aperçu dans « Mes listes ». */
const searchHref = (q: string) => (/^https?:\/\//i.test(q) ? `/listes?url=${encodeURIComponent(q)}` : `/recherche?q=${encodeURIComponent(q)}`);

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const favorites = useLocal("favorites");
  const alerts = useLocal("alerts");
  const triggered = alerts.filter((a) => a.notifiedPrice !== undefined).length;
  if (pathname.startsWith("/admin")) return null;

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-brand-900/5 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2" onClick={() => setOpen(false)}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-rose-brand text-lg text-white shadow-md">🎁</span>
          <span className="text-lg font-extrabold tracking-tight text-brand-950">
            Gift<span className="text-brand-600">Hunter</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`whitespace-nowrap rounded-full px-3 py-2 text-sm font-semibold transition ${
                isActive(n.href) ? "bg-brand-50 text-brand-700" : "text-brand-950/70 hover:bg-brand-50/60 hover:text-brand-900"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <form
          role="search"
          className="ml-auto hidden max-w-xs flex-1 md:block"
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim()) router.push(searchHref(q.trim()));
          }}
        >
          <label className="relative block">
            <span className="sr-only">Rechercher un cadeau</span>
            <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-900/40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Un cadeau pour…"
              className="h-10 w-full rounded-full border border-brand-100 bg-brand-50/50 pl-9 pr-4 text-sm outline-none transition placeholder:text-brand-900/40 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100"
            />
          </label>
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <Link href="/alertes" className="relative rounded-full p-2 text-brand-950/70 transition hover:bg-brand-50 hover:text-brand-800" aria-label="Mes alertes prix">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
            {triggered > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-brand px-1 text-[10px] font-bold text-white">{triggered}</span>}
          </Link>
          <Link href="/coups-de-coeur" className="relative rounded-full p-2 text-brand-950/70 transition hover:bg-brand-50 hover:text-rose-brand" aria-label="Mes coups de cœur">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 21s-7.5-4.6-10-9.3C.4 8.4 2.3 4.5 6 4.5c2.1 0 3.4 1.1 4 2.2.6-1.1 1.9-2.2 4-2.2 3.7 0 5.6 3.9 4 7.2C19.5 16.4 12 21 12 21z" strokeLinejoin="round" /></svg>
            {favorites.length > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">{favorites.length}</span>}
          </Link>
          <div className="ml-1">
            <UserMenu />
          </div>
          <button className="rounded-full p-2 text-brand-950/80 hover:bg-brand-50 lg:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Menu">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">{open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
          </button>
        </div>
      </div>

      {open && (
        <div className="animate-fade-up border-t border-brand-900/5 bg-white px-4 pb-5 pt-3 lg:hidden">
          <form
            role="search"
            className="mb-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (q.trim()) {
                setOpen(false);
                router.push(searchHref(q.trim()));
              }
            }}
          >
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Un cadeau pour…" className="h-11 w-full rounded-full border border-brand-100 bg-brand-50/50 px-4 text-sm outline-none focus:border-brand-400" />
          </form>
          <nav className="grid gap-1">
            {[...NAV, { href: "/selection-du-jour", label: "Sélection du jour" }, { href: "/codes-promo", label: "Codes promo" }, { href: "/historique", label: "Historique" }].map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${isActive(n.href) ? "bg-brand-50 text-brand-700" : "text-brand-950/80"}`}>
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
