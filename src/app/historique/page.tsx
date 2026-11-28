import type { Metadata } from "next";
import { HistoryList } from "@/components/LocalLists";

export const metadata: Metadata = { title: "Produits consultés", robots: { index: false } };

export default function HistoryPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-black tracking-tight">🕘 Produits consultés</h1>
      <p className="mb-8 mt-2 text-brand-900/60">Votre historique reste sur cet appareil. Vous pouvez l&apos;effacer à tout moment.</p>
      <HistoryList />
    </div>
  );
}
