import { NextResponse } from "next/server";
import { getOffer, recordClick } from "@/lib/repo";

export const dynamic = "force-dynamic";

/** Redirection sortante : ajoute le paramètre d'affiliation de la boutique et compte le clic (sans donnée personnelle). */
export async function GET(_req: Request, ctx: RouteContext<"/go/[offerId]">) {
  const { offerId } = await ctx.params;
  const offer = getOffer(offerId);
  if (!offer || !offer.enabled) return NextResponse.redirect(new URL("/", _req.url));
  recordClick(offer);
  let target = offer.url;
  if (offer.affiliate_param) {
    try {
      const u = new URL(offer.url);
      for (const [k, v] of new URLSearchParams(offer.affiliate_param)) u.searchParams.set(k, v);
      target = u.toString();
    } catch {
      /* URL invalide : redirection brute */
    }
  }
  return NextResponse.redirect(target, { status: 302, headers: { "X-Robots-Tag": "noindex, nofollow" } });
}
