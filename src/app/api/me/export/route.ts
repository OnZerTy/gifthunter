import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { loadUserData } from "@/lib/user-data";

export const dynamic = "force-dynamic";

/** Export RGPD : toutes les données du compte connecté, en JSON téléchargeable. */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const { user } = session;
  const body = {
    exportedAt: new Date().toISOString(),
    account: { id: user.id, name: user.name, email: user.email, emailVerified: user.emailVerified, createdAt: user.createdAt },
    ...(await loadUserData(user.id)),
  };
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="gifthunter-mes-donnees-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
