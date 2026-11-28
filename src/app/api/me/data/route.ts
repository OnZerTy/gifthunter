import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { loadUserData, sanitizeUserData, saveUserData } from "@/lib/user-data";

export const dynamic = "force-dynamic";

const MAX_BYTES = 1024 * 1024;
const noStore = { "Cache-Control": "private, no-store" };

/** GET : données du compte connecté. */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non connecté." }, { status: 401, headers: noStore });
  return NextResponse.json(await loadUserData(session.user.id), { headers: noStore });
}

/** PUT : remplace les données du compte connecté (listes, favoris, historique, alertes). */
export async function PUT(req: NextRequest) {
  // Protection CSRF : la requête doit venir du site lui-même.
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin) return NextResponse.json({ error: "Origine refusée." }, { status: 403 });
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non connecté." }, { status: 401, headers: noStore });

  const text = await req.text();
  if (text.length > MAX_BYTES) return NextResponse.json({ error: "Données trop volumineuses." }, { status: 413 });
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Données invalides." }, { status: 400 });
  }
  const data = sanitizeUserData(raw);
  await saveUserData(session.user.id, data);
  return NextResponse.json({ ok: true, savedAt: new Date().toISOString() }, { headers: noStore });
}
