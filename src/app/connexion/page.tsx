import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getSession, googleEnabled } from "@/lib/auth";

export const metadata: Metadata = { title: "Se connecter", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Seules les adresses internes au site sont acceptées comme retour (pas de redirection ouverte). */
function safeNext(v: unknown): string {
  return typeof v === "string" && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : "/compte";
}

export default async function LoginPage({ searchParams }: PageProps<"/connexion">) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (await getSession()) redirect(next);
  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-rose-brand text-2xl text-white shadow-md" aria-hidden="true">🎁</span>
        <h1 className="mt-4 text-3xl font-black tracking-tight">Mon compte GiftHunter</h1>
        <p className="mt-2 text-sm text-brand-900/60">Retrouvez vos listes cadeaux, coups de cœur et alertes sur tous vos appareils.</p>
      </div>
      <AuthForm googleEnabled={googleEnabled} next={next} initialMode={sp.mode === "inscription" ? "signup" : "signin"} />
    </div>
  );
}
