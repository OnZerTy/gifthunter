import { redirect } from "next/navigation";
import { isAdmin, adminPassword } from "@/lib/admin-auth";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");
  const devDefault = !process.env.ADMIN_PASSWORD && process.env.NODE_ENV !== "production";
  return (
    <div className="mx-auto max-w-sm px-4 py-20">
      <div className="rounded-3xl bg-white p-8 shadow-card-hover">
        <p className="text-center text-4xl">🔐</p>
        <h1 className="mt-3 text-center text-xl font-black">Espace administrateur</h1>
        {adminPassword() === null ? (
          <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">Définissez la variable d&apos;environnement ADMIN_PASSWORD pour activer l&apos;administration.</p>
        ) : (
          <LoginForm />
        )}
        {devDefault && <p className="mt-4 text-center text-xs text-brand-900/50">Développement : mot de passe par défaut « admin-demo » (définissez ADMIN_PASSWORD en production).</p>}
      </div>
    </div>
  );
}
