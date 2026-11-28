"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOut, useSession } from "@/lib/auth-client";
import { flushSync, forgetLocalData } from "./CloudSync";

/** Bouton « Se connecter » ou avatar + menu du compte, dans l'en-tête. */
export function UserMenu() {
  const { data: session, isPending } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  if (isPending) return <span className="h-9 w-9 rounded-full bg-brand-50" aria-hidden="true" />;
  if (!session) {
    const next = pathname && pathname !== "/connexion" ? `?next=${encodeURIComponent(pathname)}` : "";
    return (
      <Link href={`/connexion${next}`} className="whitespace-nowrap rounded-full bg-brand-600 px-3.5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700">
        Se connecter
      </Link>
    );
  }
  const { user } = session;
  const initial = (user.name || user.email)[0]?.toUpperCase() ?? "?";

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Mon compte" className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-brand-600 to-rose-brand text-sm font-black text-white ring-2 ring-white">
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
        ) : (
          initial
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-60 animate-fade-up rounded-2xl bg-white p-2 shadow-card-hover ring-1 ring-brand-900/10">
          <div className="border-b border-brand-900/5 px-3 pb-2 pt-1">
            <p className="truncate text-sm font-bold">{user.name}</p>
            <p className="truncate text-xs text-brand-900/55">{user.email}</p>
          </div>
          {[
            ["/compte", "Mon compte"],
            ["/listes", "💝 Mes listes"],
            ["/coups-de-coeur", "Coups de cœur"],
            ["/alertes", "Alertes prix"],
          ].map(([href, label]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2 text-sm hover:bg-brand-50">
              {label}
            </Link>
          ))}
          <button
            onClick={async () => {
              setOpen(false);
              await flushSync();
              await signOut();
              forgetLocalData();
              router.push("/");
              router.refresh();
            }}
            className="mt-1 block w-full rounded-xl border-t border-brand-900/5 px-3 py-2 text-left text-sm font-semibold text-rose-brand hover:bg-rose-50"
          >
            Se déconnecter
          </button>
        </div>
      )}
    </div>
  );
}
