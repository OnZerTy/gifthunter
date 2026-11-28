import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { loadUserData, sanitizeUserData, saveUserData } from "@/lib/user-data";

export const dynamic = "force-dynamic";

const MAX_BYTES = 1024 * 1024;

function isSameSite(origin: string, req: NextRequest): boolean {
  let host: string;
  try {
    host = new URL(origin).host;
  } catch {
    return false;
  }
  const allowed = new Set<string>();
  const fwd = req.headers.get("x-forwarded-host")?.split(",")[0].trim();
  if (fwd) allowed.add(fwd);
  const h = req.headers.get("host");
  if (h) allowed.add(h);
  allowed.add(req.nextUrl.host);
  for (const u of [process.env.RENDER_EXTERNAL_URL, process.env.NEXT_PUBLIC_SITE_URL, process.env.BETTER_AUTH_URL]) {
    try {
      if (u) allowed.add(new URL(u).host);
    } catch {
      /* adresse mal formée ignorée */
    }
  }
  return allowed.has(host);
}
const noStore = { "Cache-Control": "private, no-store" };

/** GET : données du compte connecté. */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non connecté." }, { status: 401, headers: noStore });
  return NextResponse.json(await loadUserData(session.user.id), { headers: noStore });
}

/** POST : même chose que PUT, utilisé par navigator.sendBeacon à la fermeture d'un onglet. */
export async function POST(req: NextRequest) {
  return PUT(req);
}

/** PUT : remplace les données du compte connecté (listes, favoris, historique, alertes). */
export async function PUT(req: NextRequest) {
  // Protection CSRF : la requête doit venir du site lui-même.
  // Derrière le proxy de Render, req.nextUrl est l'adresse interne (localhost:10000) : on compare donc
  // l'origine à l'hôte public transmis par le proxy, et aux adresses déclarées du site.
  const origin = req.headers.get("origin");
  if (origin && !isSameSite(origin, req)) return NextResponse.json({ error: "Origine refusée." }, { status: 403 });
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
