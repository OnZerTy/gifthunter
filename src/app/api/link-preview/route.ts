import { NextResponse, type NextRequest } from "next/server";
import { getLinkPreview, LinkPreviewError } from "@/lib/link-preview";

export const dynamic = "force-dynamic";

// Limite simple : 20 aperçus par minute et par adresse IP (le serveur télécharge des pages tierces).
const hits = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 20;
}

/** POST { url, refresh? } → aperçu de l'annonce (titre, photo, prix, disponibilité, boutique…). */
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (rateLimited(ip)) return NextResponse.json({ error: "Trop de demandes. Réessayez dans une minute." }, { status: 429 });

  let body: { url?: unknown; refresh?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
  if (typeof body.url !== "string" || !body.url.trim() || body.url.length > 2048) {
    return NextResponse.json({ error: "Collez le lien d'un produit." }, { status: 400 });
  }
  try {
    const preview = await getLinkPreview(body.url, { refresh: body.refresh === true });
    return NextResponse.json(preview);
  } catch (e) {
    if (e instanceof LinkPreviewError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error("link-preview", e);
    return NextResponse.json({ error: "Impossible de lire cette page pour le moment." }, { status: 500 });
  }
}
