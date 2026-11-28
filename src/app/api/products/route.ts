import { NextResponse, type NextRequest } from "next/server";
import { searchProducts } from "@/lib/repo";
import { parseFilters } from "@/lib/filters";

export const dynamic = "force-dynamic";

export function GET(req: NextRequest) {
  const filters = parseFilters(req.nextUrl.searchParams);
  const result = searchProducts(filters);
  return NextResponse.json(result, { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=120" } });
}
