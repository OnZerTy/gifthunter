import Link from "next/link";
import type { ProductSummary } from "@/lib/types";
import { ProductCard } from "./ProductCard";

export function SectionHeader({ title, subtitle, href, emoji }: { title: string; subtitle?: string; href?: string; emoji?: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
          {emoji && <span className="mr-2">{emoji}</span>}
          {title}
        </h2>
        {subtitle && <p className="mt-1 text-sm text-brand-900/60">{subtitle}</p>}
      </div>
      {href && (
        <Link href={href} className="shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-50">
          Tout voir →
        </Link>
      )}
    </div>
  );
}

export function ProductRail({ items, title, subtitle, href, emoji }: { items: ProductSummary[]; title: string; subtitle?: string; href?: string; emoji?: string }) {
  if (!items.length) return null;
  return (
    <section className="py-8">
      <SectionHeader title={title} subtitle={subtitle} href={href} emoji={emoji} />
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6">
        {items.map((p) => (
          <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[30%] md:w-[23%] lg:w-[18.5%]">
            <ProductCard p={p} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function ProductGrid({ items }: { items: ProductSummary[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {items.map((p, i) => (
        <div key={p.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 10) * 25}ms` }}>
          <ProductCard p={p} />
        </div>
      ))}
    </div>
  );
}
