import type { Metadata } from "next";
import { AlertsList } from "@/components/LocalLists";

export const metadata: Metadata = { title: "Mes alertes prix", robots: { index: false } };

export default function AlertsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-black tracking-tight">🔔 Mes alertes prix</h1>
      <p className="mb-8 mt-2 text-brand-900/60">
        Nous vérifions vos alertes à chaque visite et vous prévenons (notification du navigateur si vous l&apos;avez autorisée) dès qu&apos;un produit baisse ou passe en promo.
      </p>
      <AlertsList />
    </div>
  );
}
