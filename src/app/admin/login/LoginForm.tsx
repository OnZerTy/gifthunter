"use client";
import { useActionState } from "react";
import { login } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="mt-6 space-y-3">
      <label className="block">
        <span className="text-sm font-semibold">Mot de passe</span>
        <input type="password" name="password" required autoFocus className="mt-1 h-11 w-full rounded-xl border border-brand-100 px-3 outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100" />
      </label>
      {state?.error && <p className="text-sm text-rose-600">{state.error}</p>}
      <button disabled={pending} className="h-11 w-full rounded-full bg-brand-600 font-bold text-white hover:bg-brand-700 disabled:opacity-60">{pending ? "Connexion…" : "Se connecter"}</button>
    </form>
  );
}
