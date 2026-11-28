import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { runSync } from "@/lib/sync";

export const dynamic = "force-dynamic";

/** Synchronisation planifiée (cron quotidien) : Authorization: Bearer $CRON_SECRET */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  const reports = await runSync(getDb());
  return NextResponse.json({ ok: true, reports });
}
