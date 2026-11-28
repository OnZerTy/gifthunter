import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountPanel } from "@/components/AccountPanel";
import { auth, getSession } from "@/lib/auth";
import { headers } from "next/headers";

export const metadata: Metadata = { title: "Mon compte", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const session = await getSession();
  if (!session) redirect("/connexion?next=/compte");
  const accounts = await auth.api.listUserAccounts({ headers: await headers() });
  const providers = accounts.map((a) => a.providerId);
  const { user } = session;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-black tracking-tight">Mon compte</h1>
      <AccountPanel
        user={{ name: user.name, email: user.email, image: user.image ?? null, createdAt: new Date(user.createdAt).toISOString() }}
        hasPassword={providers.includes("credential")}
        hasGoogle={providers.includes("google")}
      />
    </div>
  );
}
