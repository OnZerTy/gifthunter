"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signIn, signUp } from "@/lib/auth-client";

const ERRORS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-mail ou mot de passe incorrect.",
  USER_ALREADY_EXISTS: "Un compte existe déjà avec cet e-mail. Connectez-vous.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Un compte existe déjà avec cet e-mail. Connectez-vous.",
  PASSWORD_TOO_SHORT: "Le mot de passe doit contenir au moins 8 caractères.",
  PASSWORD_TOO_LONG: "Le mot de passe est trop long.",
  INVALID_EMAIL: "Adresse e-mail invalide.",
};

function message(err: { code?: string; message?: string; status?: number } | null): string {
  if (!err) return "Une erreur est survenue.";
  if (err.status === 429) return "Trop de tentatives. Patientez une minute avant de réessayer.";
  return (err.code && ERRORS[err.code]) || err.message || "Une erreur est survenue.";
}

export function AuthForm({ googleEnabled, next, initialMode }: { googleEnabled: boolean; next: string; initialMode: "signin" | "signup" }) {
  const router = useRouter();
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res =
      mode === "signup"
        ? await signUp.email({ name: name.trim() || email.split("@")[0], email: email.trim(), password })
        : await signIn.email({ email: email.trim(), password });
    setBusy(false);
    if (res.error) return setError(message(res.error));
    router.push(next);
    router.refresh();
  };

  return (
    <div className="mt-8 rounded-3xl bg-white p-6 shadow-card ring-1 ring-brand-900/5">
      <div className="grid grid-cols-2 gap-1 rounded-full bg-brand-50 p-1 text-sm font-semibold" role="tablist">
        {(["signin", "signup"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m);
              setError(null);
            }}
            className={`rounded-full py-2 transition ${mode === m ? "bg-white text-brand-800 shadow-sm" : "text-brand-900/60"}`}
          >
            {m === "signin" ? "Se connecter" : "Créer un compte"}
          </button>
        ))}
      </div>

      {googleEnabled && (
        <>
          <button
            onClick={async () => {
              setBusy(true);
              const res = await signIn.social({ provider: "google", callbackURL: next, errorCallbackURL: "/connexion" });
              if (res?.error) {
                setBusy(false);
                setError(message(res.error));
              }
            }}
            disabled={busy}
            className="mt-5 flex h-12 w-full items-center justify-center gap-3 rounded-full border border-brand-900/15 bg-white font-semibold transition hover:bg-brand-50 disabled:opacity-60"
          >
            <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
            Continuer avec Google
          </button>
          <div className="my-5 flex items-center gap-3 text-xs text-brand-900/45">
            <span className="h-px flex-1 bg-brand-900/10" /> ou avec votre e-mail <span className="h-px flex-1 bg-brand-900/10" />
          </div>
        </>
      )}

      <form onSubmit={submit} className={`space-y-3 ${googleEnabled ? "" : "mt-5"}`}>
        {mode === "signup" && (
          <label className="block">
            <span className="text-sm font-semibold">Prénom ou pseudo</span>
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" maxLength={60} className="mt-1 h-11 w-full rounded-xl border border-brand-100 px-3 outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100" />
          </label>
        )}
        <label className="block">
          <span className="text-sm font-semibold">Adresse e-mail</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className="mt-1 h-11 w-full rounded-xl border border-brand-100 px-3 outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100" />
        </label>
        <label className="block">
          <span className="text-sm font-semibold">Mot de passe</span>
          <span className="relative mt-1 block">
            <input
              type={show ? "text" : "password"}
              required
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              className="h-11 w-full rounded-xl border border-brand-100 px-3 pr-20 outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
            />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50">
              {show ? "Masquer" : "Afficher"}
            </button>
          </span>
          {mode === "signup" && <span className="mt-1 block text-xs text-brand-900/50">8 caractères minimum. Utilisez un mot de passe que vous n&apos;utilisez nulle part ailleurs.</span>}
        </label>
        {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-900" role="alert">{error}</p>}
        <button disabled={busy} className="h-12 w-full rounded-full bg-gradient-to-r from-brand-600 to-rose-brand font-bold text-white shadow-lg transition hover:brightness-110 disabled:opacity-60">
          {busy ? "Un instant…" : mode === "signup" ? "Créer mon compte" : "Se connecter"}
        </button>
      </form>
      <p className="mt-4 text-center text-xs leading-relaxed text-brand-900/50">
        Vos listes, coups de cœur et alertes déjà enregistrés sur cet appareil seront ajoutés à votre compte. <Link href="/confidentialite" className="underline">Données personnelles</Link>
      </p>
    </div>
  );
}
