import { formatPrice } from "@/lib/format";

/** Graphique SVG léger (sans dépendance) : meilleur prix relevé par jour, toutes boutiques confondues. */
export function PriceChart({ history }: { history: { date: string; price: number; storeId?: string }[] }) {
  // Chaque boutique garde son dernier prix relevé jusqu'au relevé suivant ; on trace le minimum.
  const sorted = [...history].sort((a, b) => a.date.localeCompare(b.date));
  const last = new Map<string, number>();
  const byDay = new Map<string, number>();
  for (const h of sorted) {
    last.set(h.storeId ?? "_", h.price);
    byDay.set(h.date, Math.min(...last.values()));
  }
  const pts = [...byDay.entries()];
  if (pts.length < 2) return <p className="text-sm text-brand-900/50">Historique en cours de constitution.</p>;

  // Escalier : le prix reste valable jusqu'au relevé suivant.
  const W = 640, H = 180, P = 28;
  const prices = pts.map(([, p]) => p);
  const min = Math.min(...prices), max = Math.max(...prices);
  const range = max - min || 1;
  const t0 = new Date(pts[0][0]).getTime(), t1 = new Date(pts[pts.length - 1][0]).getTime();
  const x = (d: string) => P + ((new Date(d).getTime() - t0) / (t1 - t0 || 1)) * (W - 2 * P);
  const y = (p: number) => P + (1 - (p - min) / range) * (H - 2 * P);
  let d = `M ${x(pts[0][0])} ${y(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) d += ` H ${x(pts[i][0])} V ${y(pts[i][1])}`;
  const area = `${d} V ${H - P} H ${x(pts[0][0])} Z`;
  const lastPt = pts[pts.length - 1];
  const fmt = (s: string) => new Date(s).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Évolution du meilleur prix, de ${formatPrice(max)} à ${formatPrice(min)}`}>
        <defs>
          <linearGradient id="pc" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#8b47ff" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#8b47ff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1={P} x2={W - P} y1={y(max)} y2={y(max)} stroke="#ede5ff" strokeDasharray="4 4" />
        <line x1={P} x2={W - P} y1={y(min)} y2={y(min)} stroke="#ede5ff" strokeDasharray="4 4" />
        <path d={area} fill="url(#pc)" />
        <path d={d} fill="none" stroke="#7a25f5" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx={x(lastPt[0])} cy={y(lastPt[1])} r="5" fill="#ff3d9a" stroke="white" strokeWidth="2" />
        <text x={P} y={y(max) - 6} fontSize="11" fill="#6b5b8a">{formatPrice(max)}</text>
        <text x={W - P} y={y(min) - 6} fontSize="11" fill="#6b5b8a" textAnchor="end">{formatPrice(min)}</text>
        <text x={P} y={H - 6} fontSize="11" fill="#6b5b8a">{fmt(pts[0][0])}</text>
        <text x={W - P} y={H - 6} fontSize="11" fill="#6b5b8a" textAnchor="end">{fmt(lastPt[0])}</text>
      </svg>
      <figcaption className="mt-1 text-xs text-brand-900/50">Meilleur prix relevé chaque jour, toutes boutiques confondues ({pts.length} relevés).</figcaption>
    </figure>
  );
}
