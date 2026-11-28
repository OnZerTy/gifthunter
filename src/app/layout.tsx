import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AlertWatcher } from "@/components/AlertWatcher";
import { CloudSync } from "@/components/CloudSync";
import { DemoBanner } from "@/components/DemoBanner";
import { countCatalog } from "@/lib/repo";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "GiftHunter – Le cadeau parfait, au meilleur prix", template: "%s · GiftHunter" },
  description: "Idées cadeaux, comparateur de prix et meilleures promotions vérifiées de dizaines de boutiques en ligne, réunis au même endroit.",
  openGraph: { type: "website", locale: "fr_FR", siteName: "GiftHunter" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#36107a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  const { demo } = countCatalog();
  return (
    <html lang="fr" className={`${geistSans.variable} h-full`}>
      <body className="flex min-h-full flex-col font-sans">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2">
          Aller au contenu
        </a>
        {demo && <DemoBanner />}
        <Header />
        <AlertWatcher />
        <CloudSync />
        <main id="contenu" className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
