"use client";
import { toggleFavorite, useLocal } from "@/lib/local-store";

export function FavoriteButton({ id, price, className = "", withLabel = false }: { id: string; price: number; className?: string; withLabel?: boolean }) {
  const favorites = useLocal("favorites");
  const active = favorites.some((f) => f.id === id);
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={active ? "Retirer des coups de cœur" : "Ajouter aux coups de cœur"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(id, price);
      }}
      className={`inline-flex items-center justify-center gap-2 rounded-full transition active:scale-90 ${
        withLabel
          ? `border px-4 py-2.5 text-sm font-semibold ${active ? "border-rose-brand bg-rose-50 text-rose-brand" : "border-brand-200 bg-white text-brand-800 hover:border-brand-400"}`
          : `h-9 w-9 bg-white/90 shadow-sm backdrop-blur hover:bg-white ${active ? "text-rose-brand" : "text-brand-900/60 hover:text-rose-brand"}`
      } ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
        <path d="M12 21s-7.5-4.6-10-9.3C.4 8.4 2.3 4.5 6 4.5c2.1 0 3.4 1.1 4 2.2.6-1.1 1.9-2.2 4-2.2 3.7 0 5.6 3.9 4 7.2C19.5 16.4 12 21 12 21z" strokeLinejoin="round" />
      </svg>
      {withLabel && (active ? "Dans mes coups de cœur" : "Coup de cœur")}
    </button>
  );
}
