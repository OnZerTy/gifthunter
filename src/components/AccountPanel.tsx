"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient, signOut } from "@/lib/auth-client";
import { useLocal } from "@/lib/local-store";
import { flushSync, forgetLocalData, useSyncStatus } from "./CloudSync";

export function AccountPanel({ user, hasPassword, hasGoogle }: { user: { name: string; email: string; image: string | null; createdAt: string }; hasPassword: boolean; hasGoogle: boolean }) {
  const router = useRouter();
  const lists = useLocal("lists");
  const favorites = useLocal("favorites");
  const alerts = useLocal("alerts");
  const history = useLocal("history");
  const sync = useSyncStatus();
  const [busy, setBusy] = useState(false);

  const logout = async () => {
    setBusy(true);
    await flushSync();
    await signOut();
    forgetLocalData();
    router.push("/");
    router.refresh();
  };

  const items = lists.reduce((n, l) => n + l.items.length, 0);
  const stats: [string, string, string][] = [
    ["/listes", `${lists.length} liste${lists.length > 1 ? "s" : ""}`, `${items} idée${items > 1 ? "s" : ""} cadeau`],
    ["/coups-de-coeur", String(favorites.length), "coups de cœur"],
    ["/alertes", String(alerts.length), "alertes prix"],
    ["/historique", String(history.length), "produits consultés"],
  ];

  return (
    <div className="mt-6 space-y-6">
      <section className="flex flex-wrap items-center gap-4 rounded-3xl bg-white p-5 shadow-card ring-1 ring-brand-900/5 sm:p-6">
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt="" referrerPolicy="no-referrer" className="h-14 w-14 rounded-full object-cover" />
        ) : (
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-rose-brand text-xl font-black text-white">{(user.name || user.email)[0]?.toUpperCase()}</span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold">{user.name}</p>
          <p className="truncate text-sm text-brand-900/60">{user.email}</p>
          <p className="mt-1 text-xs text-brand-900/45">
            Membre depuis le {new Date(user.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })} · connexion{" "}
            {[hasPassword && "par e-mail", hasGoogle && "avec Google"].filter(Boolean).join(" et ")}
          </p>
        </div>
        <button onClick={logout} disabled={busy} className="rounded-full border border-brand-200 px-4 py-2 text-sm font-semibold text-brand-800 hover:border-brand-400 disabled:opacity-60">
          Se déconnecter
        </button>
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-brand-900/5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold">Mes données sauvegardées</h2>
          <p className="text-xs text-brand-900/55">
            {sync.state === "saving" && "Sauvegarde en cours…"}
            {sync.state === "saved" && `✓ Synchronisé${sync.at ? ` à ${new Date(sync.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}` : ""}`}
            {sync.state === "error" && <span className="text-rose-brand">Sauvegarde impossible pour le moment, nouvel essai à la prochaine modification.</span>}
          </p>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map(([href, n, label]) => (
            <Link key={href} href={href} className="rounded-2xl bg-brand-50/70 p-4 transition hover:bg-brand-50">
              <p className="text-2xl font-black">{n}</p>
              <p className="text-xs text-brand-900/60">{label}</p>
            </Link>
          ))}
        </div>
        <p className="mt-4 text-sm text-brand-900/60">Tout ce que vous ajoutez sur le site est sauvegardé automatiquement dans votre compte et retrouvé sur vos autres appareils.</p>
        <a href="/api/me/export" className="mt-4 inline-block rounded-full bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-800 hover:bg-brand-100">
          Télécharger mes données (JSON)
        </a>
      </section>

      <DeleteAccount hasPassword={hasPassword} />
    </div>
  );
}

function DeleteAccount({ hasPassword }: { hasPassword: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const remove = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await authClient.deleteUser(hasPassword ? { password } : {});
    setBusy(false);
    if (res.error) {
      setError(
        res.error.code === "INVALID_PASSWORD"
          ? "Mot de passe incorrect."
          : res.error.code === "SESSION_EXPIRED"
            ? "Par sécurité, reconnectez-vous puis recommencez."
            : (res.error.message ?? "Suppression impossible."),
      );
      return;
    }
    forgetLocalData();
    router.push("/?compte=supprime");
    router.refresh();
  };

  return (
    <section className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-rose-200 sm:p-6">
      <h2 className="text-lg font-bold">Supprimer mon compte</h2>
      <p className="mt-1 text-sm text-brand-900/60">Votre compte et toutes les données associées (listes, coups de cœur, alertes, historique) sont effacés définitivement de nos serveurs.</p>
      {!open ? (
        <button onClick={() => setOpen(true)} className="mt-4 rounded-full px-4 py-2 text-sm font-semibold text-rose-brand ring-1 ring-rose-200 hover:bg-rose-50">
          Supprimer mon compte…
        </button>
      ) : (
        <form onSubmit={remove} className="mt-4 space-y-3">
          {hasPassword && (
            <label className="block">
              <span className="text-sm font-semibold">Votre mot de passe</span>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className="mt-1 h-11 w-full rounded-xl border border-brand-100 px-3 outline-none focus:border-rose-400" />
            </label>
          )}
          <label className="block">
            <span className="text-sm font-semibold">
              Tapez <strong>SUPPRIMER</strong> pour confirmer
            </span>
            <input value={confirm} onChange={(e) => setConfirm(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-brand-100 px-3 outline-none focus:border-rose-400" />
          </label>
          {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-900" role="alert">{error}</p>}
          <div className="flex gap-2">
            <button disabled={busy || confirm !== "SUPPRIMER"} className="rounded-full bg-rose-brand px-5 py-2.5 text-sm font-bold text-white disabled:opacity-40">
              {busy ? "Suppression…" : "Supprimer définitivement"}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-full px-4 py-2.5 text-sm font-semibold text-brand-800">
              Annuler
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
